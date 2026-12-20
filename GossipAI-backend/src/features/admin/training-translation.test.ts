import assert from "node:assert/strict";
import test, { mock, type TestContext } from "node:test";
import { ensureTestEnv } from "../../test/test-env";
ensureTestEnv();
// The guard test below expects a server without a Workers AI token.
delete process.env.CLOUDFLARE_AI_API_TOKEN;

const stub = (t: TestContext, target: any, key: string, implementation: (...args: any[]) => any) => {
  const original = target[key];
  const fn = mock.fn(implementation);
  target[key] = fn;
  t.after(() => { target[key] = original; });
  return fn;
};

const load = () => import("./training-translation");

const config = { accountId: "acc", apiToken: "token", model: "@cf/meta/m2m100-1.2b" };

type Call = { url: string; body: { text: string; source_lang: string; target_lang: string } };

/** A Workers AI stand-in that "translates" by tagging the text, and records every call. */
const fakeWorkersAi = (respond?: (call: Call) => Response | Promise<Response>) => {
  const calls: Call[] = [];
  let active = 0;
  let peak = 0;
  const fetch = async (url: string, init: RequestInit) => {
    const call = { url, body: JSON.parse(String(init.body)) };
    calls.push(call);
    active += 1;
    peak = Math.max(peak, active);
    await new Promise((resolve) => setTimeout(resolve, 5));
    active -= 1;
    return respond
      ? respond(call)
      : Response.json({ success: true, result: { translated_text: `[${call.body.target_lang}] ${call.body.text}` } });
  };
  return { fetch, calls, peak: () => peak };
};

test("app language codes are reduced to ISO 639-1", async () => {
  const { toTranslationLanguage } = await load();
  assert.equal(toTranslationLanguage("es-419"), "es");
  assert.equal(toTranslationLanguage("pt_BR"), "pt");
  assert.equal(toTranslationLanguage("TR"), "tr");
  assert.equal(toTranslationLanguage(""), "en");
});

test("long lines are cut at sentence ends and never exceed the chunk limit", async () => {
  const { chunkLine } = await load();
  const sentence = "This is a fairly ordinary sentence about a date. ";
  const chunks = chunkLine(sentence.repeat(30).trim());
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every((chunk) => chunk.length <= 500 && chunk.endsWith(".")));
  assert.equal(chunks.join(" "), sentence.repeat(30).trim());
  assert.ok(chunkLine("x".repeat(1200)).every((chunk) => chunk.length <= 500));
});

test("each line is translated on its own and list markers and blank lines are kept", async () => {
  const { translateTexts } = await load();
  const ai = fakeWorkersAi();
  const [result] = await translateTexts(
    ["Hola\n\n- primero\n2. segundo"],
    { sourceLang: "es-419", targetLang: "tr" },
    { config, fetch: ai.fetch }
  );
  assert.equal(result, "[tr] Hola\n\n- [tr] primero\n2. [tr] segundo");
  assert.deepEqual(ai.calls.map((call) => call.body.source_lang), ["es", "es", "es"]);
  assert.match(ai.calls[0].url, /\/accounts\/acc\/ai\/run\/@cf\/meta\/m2m100-1\.2b$/);
});

test("same-language text is returned without calling Workers AI", async () => {
  const { translateTexts } = await load();
  const ai = fakeWorkersAi();
  assert.deepEqual(await translateTexts(["Merhaba"], { sourceLang: "tr", targetLang: "tr" }, { config, fetch: ai.fetch }), ["Merhaba"]);
  assert.equal(ai.calls.length, 0);
});

test("no more than four requests run at once", async () => {
  const { translateTexts } = await load();
  const ai = fakeWorkersAi();
  await translateTexts(Array.from({ length: 12 }, (_, index) => `line ${index}`), { sourceLang: "en", targetLang: "tr" }, { config, fetch: ai.fetch });
  assert.equal(ai.calls.length, 12);
  assert.ok(ai.peak() <= 4);
});

test("Workers AI failures become readable errors", async () => {
  const { translateTexts } = await load();
  const options = { sourceLang: "en", targetLang: "tr" };

  const quota = fakeWorkersAi(() => new Response("{}", { status: 429 }));
  await assert.rejects(translateTexts(["Hi"], options, { config, fetch: quota.fetch }), { code: "TRANSLATION_RATE_LIMITED", statusCode: 429 });

  const refused = fakeWorkersAi(() => Response.json({ success: false, errors: [{ message: "bad" }] }, { status: 400 }));
  await assert.rejects(translateTexts(["Hi"], options, { config, fetch: refused.fetch }), { code: "TRANSLATION_FAILED", statusCode: 502 });

  const unexpected = fakeWorkersAi(() => Response.json({ success: true, result: { response: "?" } }));
  await assert.rejects(translateTexts(["Hi"], options, { config, fetch: unexpected.fetch }), { code: "TRANSLATION_FAILED" });
});

test("nothing is translated for a user whose permission is gone, or without a Cloudflare token", async (t) => {
  const { prisma } = await import("../../lib/prisma");
  const { modelTrainingConsentService } = await import("../auth/model-training-consent.service");
  const { adminService } = await import("./admin.service");
  const { createAdminPasscodeUser } = await import("../../shared/auth/admin-access");
  const admin = createAdminPasscodeUser();
  const findMany = stub(t, prisma.message, "findMany", async () => []);

  let grantedAt: Date | null = null;
  stub(t, modelTrainingConsentService, "activeSince", async () => grantedAt);
  await assert.rejects(adminService.translateTrainingMessages(admin, "u1", ["m1"], "tr"), { code: "TRAINING_CONSENT_REQUIRED" });

  grantedAt = new Date("2026-12-12T10:00:00Z");
  await assert.rejects(adminService.translateTrainingMessages(admin, "u1", ["m1"], "tr"), { code: "TRANSLATION_NOT_CONFIGURED", statusCode: 503 });
  assert.equal(findMany.mock.callCount(), 0);
});
