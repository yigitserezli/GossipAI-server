import assert from "node:assert/strict";
import test, { mock, type TestContext } from "node:test";
import { ensureTestEnv } from "../../test/test-env";
ensureTestEnv();

const stub = (t: TestContext, target: any, key: string, implementation: (...args: any[]) => any) => {
  const original = target[key];
  const fn = mock.fn(implementation);
  target[key] = fn;
  t.after(() => { target[key] = original; });
  return fn;
};

const persona = (overrides: Record<string, unknown> = {}) => ({
  id: "persona", userId: "owner", name: "Deniz", relationshipType: "crush", themeKey: "rose", avatarEmoji: null, avatarUrl: null,
  avatarObjectKey: null, avatarPreset: null, whoIsThis: null, thoughtsFeelings: null, goals: null, currentSituation: null,
  communicationStyle: null, createdAt: new Date(), updatedAt: new Date(), insight: null, characterAnalysis: null, whatsappImports: [],
  _count: { conversations: 0 }, ...overrides,
});

const setup = async (t: TestContext, plan: "basic" | "premium", existing = persona()) => {
  const { prisma } = await import("../../lib/prisma");
  const { personaService } = await import("./persona.service");
  const { r2AvatarService } = await import("./r2-avatar.service");
  const { updatePersonaSchema, createPersonaSchema } = await import("./persona.schema");
  t.after(() => mock.restoreAll());
  stub(t, prisma.user, "findUnique", async () => ({ plan }));
  stub(t, prisma.persona, "findFirst", async () => existing);
  stub(t, r2AvatarService, "createReadUrl", async (key: string) => `https://avatars.test/${key}`);
  stub(t, r2AvatarService, "isOwnedObject", () => true);
  const removed = stub(t, r2AvatarService, "delete", async () => undefined);
  const update = stub(t, prisma.persona, "update", async ({ data }: any) => ({ ...existing, ...data }));
  return { personaService, updatePersonaSchema, createPersonaSchema, update, removed };
};

test("the avatar preset key is validated", async () => {
  const { updatePersonaSchema } = await import("./persona.schema");
  assert.equal(updatePersonaSchema.safeParse({ avatarPreset: "avatar-01" }).success, true);
  assert.equal(updatePersonaSchema.safeParse({ avatarPreset: null }).success, true);
  assert.equal(updatePersonaSchema.safeParse({ avatarPreset: "../etc" }).success, false);
  assert.equal(updatePersonaSchema.safeParse({ avatarPreset: "x".repeat(33) }).success, false);
});

test("a basic member cannot pick a premium character avatar", async (t) => {
  const { personaService, updatePersonaSchema, update } = await setup(t, "basic");
  await assert.rejects(
    personaService.update("owner", "persona", updatePersonaSchema.parse({ avatarPreset: "lilith" })),
    (error: any) => error.code === "PREMIUM_MODE_REQUIRED" && error.statusCode === 403,
  );
  assert.equal(update.mock.calls.length, 0);
  // Clearing it, or other edits, stay open to everyone.
  await personaService.update("owner", "persona", updatePersonaSchema.parse({ avatarPreset: null }));
  assert.equal(update.mock.calls.length, 1);
});

test("a basic member can pick a free character avatar", async (t) => {
  const { personaService, updatePersonaSchema, update } = await setup(t, "basic");
  for (const key of ["felix", "vera", "cleo", "dante", "grim"]) {
    const picked = await personaService.update("owner", "persona", updatePersonaSchema.parse({ avatarPreset: key }));
    assert.equal(picked.avatarPreset, key);
  }
  assert.equal(update.mock.calls.length, 5);
});

test("a character replaces the photo, and a new photo replaces the character", async (t) => {
  const { personaService, updatePersonaSchema, update, removed } = await setup(t, "premium", persona({ avatarObjectKey: "owner/old.jpg" }));
  const picked = await personaService.update("owner", "persona", updatePersonaSchema.parse({ avatarPreset: "ruby" }));
  assert.equal(picked.avatarPreset, "ruby");
  assert.equal(picked.avatarUrl, null);
  assert.deepEqual(update.mock.calls[0].arguments[0].data, { avatarPreset: "ruby", avatarUrl: null, avatarObjectKey: null });
  assert.deepEqual(removed.mock.calls[0].arguments, ["owner/old.jpg"]);

  const photo = await personaService.update("owner", "persona", updatePersonaSchema.parse({ avatarObjectKey: "owner/new.jpg", avatarPreset: "ruby" }));
  assert.equal(photo.avatarPreset, null);
  assert.equal(photo.avatarUrl, "https://avatars.test/owner/new.jpg");
});
