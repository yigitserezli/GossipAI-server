import { prisma } from "../../lib/prisma";
import { AppError } from "../../shared/errors/app-error";

// Bump when the training disclosure changes: earlier grants then stop counting
// and the user is asked again. Withdrawing never needs the current version.
export const MODEL_TRAINING_POLICY_VERSION = "2026-12-12";

export type ModelTrainingConsentState = {
  status: "granted" | "declined" | "unset";
  requiredPolicyVersion: string;
  grantedAt: string | null;
};

type ConsentEvent = { userId: string; granted: boolean; policyVersion: string; createdAt: Date };

const isActive = (event: ConsentEvent | null | undefined): event is ConsentEvent =>
  Boolean(event?.granted && event.policyVersion === MODEL_TRAINING_POLICY_VERSION);

const latestEvent = (userId: string) =>
  prisma.modelTrainingConsentEvent.findFirst({
    where: { userId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });

const toState = (event: ConsentEvent | null): ModelTrainingConsentState => ({
  status: isActive(event) ? "granted" : event ? "declined" : "unset",
  requiredPolicyVersion: MODEL_TRAINING_POLICY_VERSION,
  grantedAt: isActive(event) ? event.createdAt.toISOString() : null,
});

export const modelTrainingConsentService = {
  async getState(userId: string) {
    return toState(await latestEvent(userId));
  },

  async record(userId: string, allow: boolean, policyVersion: string) {
    if (allow && policyVersion !== MODEL_TRAINING_POLICY_VERSION) {
      throw new AppError(
        "The model training notice has changed. Please review it again.",
        409,
        { requiredPolicyVersion: MODEL_TRAINING_POLICY_VERSION },
        "TRAINING_CONSENT_VERSION_OUTDATED",
        true
      );
    }
    const event = await prisma.modelTrainingConsentEvent.create({
      data: { userId, granted: allow, policyVersion: allow ? policyVersion : MODEL_TRAINING_POLICY_VERSION },
    });
    return toState(event);
  },

  /** When the user's current permission started, or null if there is none. */
  async activeSince(userId: string): Promise<Date | null> {
    const event = await latestEvent(userId);
    return isActive(event) ? event.createdAt : null;
  },

  /** Every user whose latest decision is a grant of the current notice. */
  async listActive(): Promise<Array<{ userId: string; grantedAt: Date }>> {
    const latest = await prisma.modelTrainingConsentEvent.findMany({
      distinct: ["userId"],
      orderBy: [{ userId: "asc" }, { createdAt: "desc" }, { id: "desc" }],
    });
    return latest.filter(isActive).map((event) => ({ userId: event.userId, grantedAt: event.createdAt }));
  },
};
