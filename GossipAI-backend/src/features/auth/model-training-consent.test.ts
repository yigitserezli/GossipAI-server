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

const load = async () => {
  const { prisma } = await import("../../lib/prisma");
  const { modelTrainingConsentService, MODEL_TRAINING_POLICY_VERSION } = await import("./model-training-consent.service");
  const { adminService } = await import("../admin/admin.service");
  const { createAdminPasscodeUser } = await import("../../shared/auth/admin-access");
  return { prisma, modelTrainingConsentService, MODEL_TRAINING_POLICY_VERSION, adminService, admin: createAdminPasscodeUser() };
};

const event = (granted: boolean, policyVersion: string, createdAt = new Date("2026-12-12T10:00:00Z")) =>
  ({ id: "e", userId: "u1", granted, policyVersion, createdAt });

test("training consent is unset, granted, declined, or stale after a notice change", async (t) => {
  const { prisma, modelTrainingConsentService, MODEL_TRAINING_POLICY_VERSION } = await load();
  let latest: unknown = null;
  stub(t, prisma.modelTrainingConsentEvent, "findFirst", async () => latest);

  assert.equal((await modelTrainingConsentService.getState("u1")).status, "unset");
  latest = event(true, MODEL_TRAINING_POLICY_VERSION);
  assert.equal((await modelTrainingConsentService.getState("u1")).status, "granted");
  latest = event(false, MODEL_TRAINING_POLICY_VERSION);
  assert.equal((await modelTrainingConsentService.getState("u1")).status, "declined");
  latest = event(true, "2000-01-01");
  assert.equal((await modelTrainingConsentService.getState("u1")).status, "declined");
  assert.equal(await modelTrainingConsentService.activeSince("u1"), null);
});

test("granting needs the current notice, withdrawing never does", async (t) => {
  const { prisma, modelTrainingConsentService, MODEL_TRAINING_POLICY_VERSION } = await load();
  const create = stub(t, prisma.modelTrainingConsentEvent, "create", async ({ data }: any) => ({ id: "e", createdAt: new Date(), ...data }));

  await assert.rejects(modelTrainingConsentService.record("u1", true, "old"), { code: "TRAINING_CONSENT_VERSION_OUTDATED" });
  assert.equal(create.mock.callCount(), 0);

  assert.equal((await modelTrainingConsentService.record("u1", false, "old")).status, "declined");
  assert.equal((await modelTrainingConsentService.record("u1", true, MODEL_TRAINING_POLICY_VERSION)).status, "granted");
});

test("admins cannot read the conversations of a user without permission", async (t) => {
  const { prisma, adminService, admin } = await load();
  stub(t, prisma.modelTrainingConsentEvent, "findFirst", async () => event(false, "x"));
  const findMany = stub(t, prisma.conversation, "findMany", async () => []);

  await assert.rejects(adminService.getTrainingConversations(admin, "u1"), { code: "TRAINING_CONSENT_REQUIRED" });
  assert.equal(findMany.mock.callCount(), 0);
});

test("admins only see messages written since the permission was given", async (t) => {
  const { prisma, adminService, admin, MODEL_TRAINING_POLICY_VERSION } = await load();
  const grantedAt = new Date("2026-12-12T10:00:00Z");
  stub(t, prisma.modelTrainingConsentEvent, "findFirst", async () => event(true, MODEL_TRAINING_POLICY_VERSION, grantedAt));
  stub(t, console, "info", () => undefined);
  const findMany = stub(t, prisma.conversation, "findMany", async () => [{
    id: "c1", title: null, mode: "HELP_ME_REPLY", relation: null, createdAt: grantedAt, updatedAt: grantedAt,
    messages: [{ id: "m1", role: "user", content: "raw", contentRedacted: "hi", imageFileId: null, createdAt: grantedAt }],
  }]);

  const result = await adminService.getTrainingConversations(admin, "u1");
  const query = findMany.mock.calls[0].arguments[0] as any;
  assert.deepEqual(query.where, { userId: "u1", messages: { some: { createdAt: { gte: grantedAt } } } });
  assert.deepEqual(query.select.messages.where, { createdAt: { gte: grantedAt } });
  assert.equal(result.conversations[0].messages[0].content, "hi");
});

test("non-admin users cannot list consenting users", async () => {
  const { adminService } = await load();
  await assert.rejects(adminService.listTrainingUsers({ id: "u2", email: "someone@example.test", tokenVersion: 0 }), { code: "FORBIDDEN" });
});
