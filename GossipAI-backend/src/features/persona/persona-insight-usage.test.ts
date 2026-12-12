import assert from "node:assert/strict";
import test, { mock, type TestContext } from "node:test";
import { ensureTestEnv } from "../../test/test-env";
ensureTestEnv();
process.env.OPENAI_PERSONA_AGENT_ID = "agent_test";

const stub = (t: TestContext, target: any, key: string, implementation: (...args: any[]) => any) => {
  const original = target[key];
  const fn = mock.fn(implementation);
  target[key] = fn;
  t.after(() => { target[key] = original; });
  return fn;
};

const output = { summary: "Özet", confidence: 20, communicationStyle: null, greenFlags: [], redFlags: [], relationshipNarrative: "Anlatı." };

/** Stubs everything a refresh reads and writes; returns the inference and usage mocks. */
const setup = async (t: TestContext) => {
  const { prisma } = await import("../../lib/prisma");
  const { aiConsentService } = await import("../auth/ai-consent.service");
  const { personaInsightService, personaInsightInference, resetBackgroundRefreshSlots } = await import("./persona-insight.service");
  const { personaMemoryService } = await import("./persona-memory.service");
  const { personaInsightRepository } = await import("./persona-insight.repository");
  const { subscriptionService } = await import("../subscription/subscription.service");
  resetBackgroundRefreshSlots();
  t.after(() => { mock.restoreAll(); resetBackgroundRefreshSlots(); });
  stub(t, prisma.persona, "findFirst", async () => ({ name: "Deniz", relationshipType: "crush", whoIsThis: null, thoughtsFeelings: null, goals: null, currentSituation: null, communicationStyle: null, insight: null }));
  stub(t, aiConsentService, "requireActive", async () => undefined);
  stub(t, prisma.personaWhatsAppImport, "findMany", async () => []);
  stub(t, prisma.personaCharacterAnalysis, "findUnique", async () => null);
  stub(t, personaMemoryService, "list", async () => []);
  stub(t, personaInsightRepository, "save", async (args: any) => ({ ...args.output, greenFlagsJson: [], redFlagsJson: [],
    narrativeLanguage: args.language, narrativeUpdatedAt: new Date(), updatedAt: new Date(), lastMessageExcerpt: null, lastAnalyzedConversationId: null }));
  const inference = stub(t, personaInsightInference, "run", async () => output);
  const date = new Date("2026-12-11T00:00:00.000Z");
  const reserve = stub(t, subscriptionService, "reserveDailyUsage", async () => ({ date }));
  const release = stub(t, subscriptionService, "releaseDailyUsage", async () => undefined);
  const remaining = stub(t, subscriptionService, "assertDailyQuotaRemaining", async () => undefined);
  return { personaInsightService, inference, reserve, release, remaining, date };
};

test("relationship analysis takes one prompt and gives it back when the AI call fails", async (t) => {
  const { personaInsightService, inference, reserve, release, date } = await setup(t);
  await personaInsightService.refresh("owner", "persona", undefined, "tr", undefined, "reserve");
  assert.equal(reserve.mock.calls.length, 1);
  assert.equal(release.mock.calls.length, 0);

  inference.mock.mockImplementation(async () => { throw new Error("agent down"); });
  await assert.rejects(personaInsightService.refresh("owner", "persona", undefined, "tr", undefined, "reserve"), /agent down/);
  assert.equal(reserve.mock.calls.length, 2);
  assert.deepEqual(release.mock.calls[0].arguments, ["owner", date]);
});

test("relationship analysis makes no AI call once the daily limit is reached", async (t) => {
  const { personaInsightService, inference, reserve } = await setup(t);
  const { AppError } = await import("../../shared/errors/app-error");
  reserve.mock.mockImplementation(async () => { throw new AppError("limit", 429, undefined, "DAILY_LIMIT_EXCEEDED", true); });
  await assert.rejects(personaInsightService.refresh("owner", "persona", undefined, "tr", undefined, "reserve"), (error: any) => error.code === "DAILY_LIMIT_EXCEEDED");
  assert.equal(inference.mock.calls.length, 0);
});

test("background refresh uses no prompt, stops at the daily limit and is capped per hour", async (t) => {
  const { personaInsightService, inference, reserve, remaining } = await setup(t);
  const { BACKGROUND_REFRESHES_PER_HOUR } = await import("./persona-insight.service");
  for (let index = 0; index < BACKGROUND_REFRESHES_PER_HOUR; index += 1) {
    await personaInsightService.refresh("owner", "persona", undefined, "tr", undefined, "require");
  }
  assert.equal(reserve.mock.calls.length, 0);
  assert.equal(remaining.mock.calls.length, BACKGROUND_REFRESHES_PER_HOUR);
  await assert.rejects(personaInsightService.refresh("owner", "persona", undefined, "tr", undefined, "require"), (error: any) => error.code === "RATE_LIMITED");
  assert.equal(inference.mock.calls.length, BACKGROUND_REFRESHES_PER_HOUR);
  // Another user has their own allowance.
  await personaInsightService.refresh("other", "persona", undefined, "tr", undefined, "require");

  const { AppError } = await import("../../shared/errors/app-error");
  remaining.mock.mockImplementation(async () => { throw new AppError("limit", 429, undefined, "DAILY_LIMIT_EXCEEDED", true); });
  await assert.rejects(personaInsightService.refresh("third", "persona", undefined, "tr", undefined, "require"), (error: any) => error.code === "DAILY_LIMIT_EXCEEDED");
});

test("server-started refreshes do not touch the user's quota", async (t) => {
  const { personaInsightService, reserve, remaining } = await setup(t);
  await personaInsightService.refresh("owner", "persona", "chat", "tr").catch(() => undefined);
  await personaInsightService.refresh("owner", "persona", undefined, "tr");
  assert.equal(reserve.mock.calls.length + remaining.mock.calls.length, 0);
});

test("relationship analysis rejects an unsupported language", async () => {
  const { relationshipAnalysisSchema } = await import("./persona.schema");
  assert.equal(relationshipAnalysisSchema.safeParse({ language: "xx" }).success, false);
  assert.equal(relationshipAnalysisSchema.parse({}).language, "en");
  assert.equal(relationshipAnalysisSchema.parse({ language: "tr" }).language, "tr");
});

test("insight payload asks for one direct voice and no assumed gender", async () => {
  const { buildPersonaInsightAgentPayload } = await import("./persona-insight.contract");
  const payload = buildPersonaInsightAgentPayload({ language: "tr", persona: { name: "Deniz", relationshipType: "crush", whoIsThis: null, thoughtsFeelings: null, goals: null, currentSituation: null, communicationStyle: null },
    characterAnalysis: null, whatsappSummaries: [], optedInConversationMemory: [], selectedConversation: null });
  assert.match(payload.responseContract.voice, /second person/);
  assert.match(payload.responseContract.voice, /never Turkish 'siz'/);
  assert.match(payload.responseContract.pronouns, /Never assume the persona's gender/);
});

test("every chat agent gets the scope and pronoun rules", async () => {
  const { SHARED_AGENT_RULES } = await import("../chatkit/chatkit.service");
  assert.match(SHARED_AGENT_RULES, /^SCOPE:/);
  assert.match(SHARED_AGENT_RULES, /Safety and crisis responses always come before this rule/);
  assert.match(SHARED_AGENT_RULES, /Never assume anyone's gender/);
});

test("a new character analysis starts on the current scoring version", async (t) => {
  const { prisma } = await import("../../lib/prisma");
  const { personaCharacterAnalysisService } = await import("./persona-character-analysis.service");
  const { PERSONA_CHARACTER_SCORING_VERSION } = await import("./persona-character-scoring");
  t.after(() => mock.restoreAll());
  const row = (scoringVersion: string) => ({ personaId: "persona", status: "in_progress", scoringVersion, answeredQuestionCount: 0, completedQuestionCount: 0,
    dimensionScoresJson: {}, dimensionConfidencesJson: {}, primaryTypeId: null, primaryTypeScore: null, primaryTypeCoverage: null, secondaryTraitsJson: [], lastCalculatedAt: new Date(), answers: [] });
  stub(t, prisma.persona, "findFirst", async () => ({ id: "persona" }));
  const upsert = stub(t, prisma.personaCharacterAnalysis, "upsert", async (args: any) => row(args.create.scoringVersion));
  const update = stub(t, prisma.personaCharacterAnalysis, "update", async (args: any) => row(args.data.scoringVersion));
  const started = await personaCharacterAnalysisService.start("owner", "persona");
  assert.equal(upsert.mock.calls[0].arguments[0].create.scoringVersion, PERSONA_CHARACTER_SCORING_VERSION);
  assert.equal(started.scoringVersion, PERSONA_CHARACTER_SCORING_VERSION);
  assert.equal(update.mock.calls.length, 0);

  // An empty analysis left on an old version is moved to the current one.
  upsert.mock.mockImplementation(async () => row("persona-character-v1"));
  const restarted = await personaCharacterAnalysisService.start("owner", "persona");
  assert.equal(restarted.scoringVersion, PERSONA_CHARACTER_SCORING_VERSION);
  assert.equal(update.mock.calls.length, 1);
});

test("saving a persona without changes returns it untouched", async (t) => {
  const { prisma } = await import("../../lib/prisma");
  const { personaService } = await import("./persona.service");
  const { updatePersonaSchema } = await import("./persona.schema");
  t.after(() => mock.restoreAll());
  assert.equal(updatePersonaSchema.safeParse({}).success, true);
  const existing = { id: "persona", userId: "owner", name: "Deniz", relationshipType: "crush", themeKey: "rose", avatarEmoji: null, avatarUrl: null, avatarObjectKey: null,
    whoIsThis: "İş yerinden", thoughtsFeelings: null, goals: null, currentSituation: null, communicationStyle: null, createdAt: new Date(), updatedAt: new Date(),
    insight: null, characterAnalysis: null, whatsappImports: [], _count: { conversations: 0 } };
  stub(t, prisma.persona, "findFirst", async () => existing);
  const update = stub(t, prisma.persona, "update", async () => { throw new Error("must not write"); });
  const result = await personaService.update("owner", "persona", updatePersonaSchema.parse({}));
  assert.equal(result.name, "Deniz");
  assert.equal(result.whoIsThis, "İş yerinden");
  assert.equal(update.mock.calls.length, 0);
});
