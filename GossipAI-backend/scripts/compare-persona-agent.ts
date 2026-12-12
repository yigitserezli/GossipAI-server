/**
 * Runs a persona insight request twice: through the saved platform agent, and
 * through the Responses API with the same model and docs/PERSONA_AGENT_INSTRUCTIONS.md
 * (the platform ignores per-session instruction overrides). Nothing is saved on
 * the platform or in the database.
 *
 *   DATABASE_URL=<local db> npx tsx --env-file=.env scripts/compare-persona-agent.ts <personaId|synthetic> <language> [outFile]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { env } from "../src/config/env";
import { prisma } from "../src/lib/prisma";
import { z } from "zod";
import { buildPersonaInsightAgentPayload, personaInsightOutputSchema } from "../src/features/persona/persona-insight.contract";
import { runPersonaAgent } from "../src/features/persona/persona-agent.client";

const [personaId, language = "tr", outFile = "persona-agent-compare.md"] = process.argv.slice(2);
if (!personaId || !env.OPENAI_PERSONA_AGENT_ID) throw new Error("personaId and OPENAI_PERSONA_AGENT_ID are required");
const database = new URL(env.DATABASE_URL);
if (!["localhost", "127.0.0.1"].includes(database.hostname)) throw new Error("Refusing to read a non-local database");

const doc = readFileSync(new URL("../docs/PERSONA_AGENT_INSTRUCTIONS.md", import.meta.url), "utf8");
const v5 = doc.slice(doc.indexOf("```text\n") + 8, doc.lastIndexOf("\n```"));

const PLATFORM_MODEL = process.env.PERSONA_AGENT_MODEL ?? "gpt-6-luna";

/** Same model and reasoning as the saved agent, with the v5 instructions. */
const runV5 = async (payload: unknown) => {
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: PLATFORM_MODEL, instructions: v5, input: JSON.stringify(payload), store: false,
      reasoning: { effort: "medium" },
      text: { verbosity: "medium", format: { type: "json_schema", name: "persona_insight", strict: false, schema: z.toJSONSchema(personaInsightOutputSchema) } },
    }),
  });
  const data = await response.json() as { output?: Array<{ type: string; content?: Array<{ type: string; text?: string }> }>; error?: unknown };
  if (!response.ok) throw new Error(`Responses API ${response.status}: ${JSON.stringify(data.error)}`);
  const text = data.output?.flatMap((item) => item.type === "message" ? item.content ?? [] : []).find((part) => part.type === "output_text")?.text ?? "";
  return personaInsightOutputSchema.parse(JSON.parse(text));
};

/** A synthetic case with real messages, so patterns and next steps can show. */
const syntheticPayload = (language: string) => buildPersonaInsightAgentPayload({
  language, isInitialAssessment: false,
  persona: { name: "Mert", relationshipType: "crush", whoIsThis: "Bir uygulamada tanıştık, 5 haftadır konuşuyoruz", thoughtsFeelings: "Çok hoşlanıyorum ama kafam karışık", goals: "Ciddi bir şey olup olmayacağını anlamak", currentSituation: "İlk iki hafta her gün yazdı, sonra arada kayboluyor", communicationStyle: null },
  characterAnalysis: { status: "complete", primaryTypeId: "hot_and_cold", secondaryTraitsJson: [{ id: "makes_the_first_move", strength: 0.8 }] },
  whatsappSummaries: [], optedInConversationMemory: [],
  selectedConversation: { id: "synthetic-1", messages: [
    { role: "user", content: "Mert 4 gün sonra 'naber güzellik, özledim seni' yazdı" },
    { role: "user", content: "Ben 'iyiyim, sen nerelerdesin' dedim, 'yoğunluk işte' dedi" },
    { role: "user", content: "Cumartesi buluşalım dedim, 'bakarız, haber veririm' dedi ve yine yazmadı" },
    { role: "user", content: "Bu üçüncü kez oluyor. Ama yazınca çok tatlı, kalbim eriyor" },
  ] },
});

const loadPayload = async (id: string, language: string) => {
  if (id === "synthetic") return { name: "Mert (synthetic)", payload: syntheticPayload(language) };
  const persona = await prisma.persona.findUniqueOrThrow({ where: { id } });
  const character = await prisma.personaCharacterAnalysis.findUnique({ where: { personaId: id }, select: { status: true, primaryTypeId: true, secondaryTraitsJson: true } });
  const conversation = await prisma.conversation.findFirst({
    where: { personaId: id, personaInsightsEnabled: true, status: { not: "deleted" } }, orderBy: { updatedAt: "desc" },
    select: { id: true, messages: { orderBy: { createdAt: "desc" }, take: 12, select: { role: true, content: true } } },
  });
  return { name: persona.name, payload: buildPersonaInsightAgentPayload({
    language, isInitialAssessment: false, persona,
    characterAnalysis: character?.status === "complete" ? character : null,
    whatsappSummaries: [], optedInConversationMemory: [],
    selectedConversation: conversation ? { id: conversation.id, messages: [...conversation.messages].reverse() } : null,
  }) };
};

const main = async () => {
  const { name, payload } = await loadPayload(personaId, language);
  const config = { apiKey: env.OPENAI_API_KEY, agentId: env.OPENAI_PERSONA_AGENT_ID! };
  const [saved, next] = await Promise.all([
    runPersonaAgent(payload, config),
    runV5(payload),
  ]);
  const render = (title: string, output: typeof saved) => [
    `## ${title}`, "", `**summary:** ${output.summary}`, "", `**confidence:** ${output.confidence}`, "",
    `**communicationStyle:** ${output.communicationStyle ?? "null"}`, "",
    `**greenFlags:** ${output.greenFlags.join(" | ") || "[]"}`, "", `**redFlags:** ${output.redFlags.join(" | ") || "[]"}`, "",
    `**relationshipNarrative:** ${output.relationshipNarrative}`, "",
  ];
  writeFileSync(outFile, [`# Persona agent: saved vs v5 (${name}, ${language})`, "", ...render("Saved platform agent", saved), ...render(`v5 via Responses API (${PLATFORM_MODEL})`, next)].join("\n"));
  console.log(`Wrote ${outFile}`);
  await prisma.$disconnect();
};

main().catch(async (error) => { console.error(error); await prisma.$disconnect(); process.exit(1); });
