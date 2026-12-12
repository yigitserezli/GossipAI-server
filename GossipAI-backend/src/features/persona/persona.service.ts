import { SubscriptionPlan, type Persona, type PersonaCharacterAnalysis, type PersonaInsight, type Prisma } from "@prisma/client";
import { AppError } from "../../shared/errors/app-error";
import { prisma } from "../../lib/prisma";
import type { CreatePersonaInput, UpdatePersonaInput } from "./persona.schema";
import { r2AvatarService } from "./r2-avatar.service";
import { r2PrivateObjectService } from "./r2-avatar.service";

const MAX_PERSONAS_PER_USER = 5;
const FREE_PERSONA_LIMIT = 1;

export type PersonaContextSnapshot = {
  id: string;
  name: string;
  relationshipType: string;
  whoIsThis: string | null;
  thoughtsFeelings: string | null;
  goals: string | null;
  currentSituation: string | null;
  communicationStyle: string | null;
};

type PersonaWithInsight = Persona & { insight: PersonaInsight | null; characterAnalysis: PersonaCharacterAnalysis | null; whatsappImports?: { id: string; status: string; createdAt: Date; updatedAt: Date }[]; _count?: { conversations: number } };

const asJson = (value: unknown): Prisma.InputJsonValue => value as Prisma.InputJsonValue;

const toInsight = (insight: PersonaInsight | null) =>
  insight
    ? {
        personaMemory: insight.personaMemoryJson,
        summary: insight.summary,
        confidence: insight.confidence,
        communicationStyle: insight.communicationStyle,
        greenFlags: Array.isArray(insight.greenFlagsJson) ? insight.greenFlagsJson : [],
        redFlags: Array.isArray(insight.redFlagsJson) ? insight.redFlagsJson : [],
        lastMessageExcerpt: insight.lastMessageExcerpt,
        lastAnalyzedConversationId: insight.lastAnalyzedConversationId,
        relationshipNarrative: insight.relationshipNarrative,
        narrativeLanguage: insight.narrativeLanguage,
        narrativeUpdatedAt: insight.narrativeUpdatedAt?.toISOString() ?? null,
        updatedAt: insight.updatedAt.toISOString(),
      }
    : null;

const toCharacterAnalysis = (analysis: PersonaCharacterAnalysis | null) =>
  analysis
    ? {
        status: analysis.status,
        scoringVersion: analysis.scoringVersion,
        answeredQuestionCount: analysis.answeredQuestionCount,
        completedQuestionCount: analysis.completedQuestionCount,
        primaryTypeId: analysis.primaryTypeId,
        primaryTypeScore: analysis.primaryTypeScore,
        primaryTypeCoverage: analysis.primaryTypeCoverage,
        secondaryTraits: analysis.secondaryTraitsJson ?? [],
        lastCalculatedAt: analysis.lastCalculatedAt.toISOString(),
      }
    : null;

const toResponse = async (persona: PersonaWithInsight) => ({
  id: persona.id,
  name: persona.name,
  relationshipType: persona.relationshipType,
  avatarEmoji: persona.avatarEmoji,
  avatarUrl: persona.avatarObjectKey ? await r2AvatarService.createReadUrl(persona.avatarObjectKey) : null,
  avatarPreset: persona.avatarPreset,
  themeKey: persona.themeKey,
  whoIsThis: persona.whoIsThis,
  thoughtsFeelings: persona.thoughtsFeelings,
  goals: persona.goals,
  currentSituation: persona.currentSituation,
  communicationStyle: persona.communicationStyle,
  insight: toInsight(persona.insight),
  characterAnalysis: toCharacterAnalysis(persona.characterAnalysis),
  whatsappImport: persona.whatsappImports?.[0]
    ? { id: persona.whatsappImports[0].id, status: persona.whatsappImports[0].status, createdAt: persona.whatsappImports[0].createdAt.toISOString(), updatedAt: persona.whatsappImports[0].updatedAt.toISOString() }
    : null,
  conversationCount: persona._count?.conversations ?? 0,
  createdAt: persona.createdAt.toISOString(),
  updatedAt: persona.updatedAt.toISOString(),
});

const findOwned = async (userId: string, personaId: string) => {
  const persona = await prisma.persona.findFirst({
    where: { id: personaId, userId },
    include: { insight: true, characterAnalysis: true, whatsappImports: { orderBy: { createdAt: "desc" }, take: 1, select: { id: true, status: true, createdAt: true, updatedAt: true } }, _count: { select: { conversations: true } } },
  });
  if (!persona) throw new AppError("Persona not found.", 404, undefined, "PERSONA_NOT_FOUND", true);
  return persona;
};

const inputFields = (input: CreatePersonaInput | UpdatePersonaInput) => ({
  ...(input.name !== undefined ? { name: input.name } : {}),
  ...(input.relationshipType !== undefined ? { relationshipType: input.relationshipType } : {}),
  ...(input.themeKey !== undefined ? { themeKey: input.themeKey } : {}),
  ...(input.whoIsThis !== undefined ? { whoIsThis: input.whoIsThis } : {}),
  ...(input.thoughtsFeelings !== undefined ? { thoughtsFeelings: input.thoughtsFeelings } : {}),
  ...(input.goals !== undefined ? { goals: input.goals } : {}),
  ...(input.currentSituation !== undefined ? { currentSituation: input.currentSituation } : {}),
  ...(input.communicationStyle !== undefined ? { communicationStyle: input.communicationStyle } : {}),
});

const validateAvatarInput = (userId: string, input: CreatePersonaInput | UpdatePersonaInput) => {
  if (input.avatarObjectKey && !r2AvatarService.isOwnedObject(userId, input.avatarObjectKey)) {
    throw new AppError("Avatar does not belong to this user.", 403, undefined, "INVALID_AVATAR", true);
  }
};

const premiumAvatarError = () =>
  new AppError("Premium membership is required for character avatars.", 403, undefined, "PREMIUM_MODE_REQUIRED", true);

/** Character avatars everyone can pick; every other character needs premium. Mirrors the app's avatar catalog. */
export const FREE_AVATAR_PRESETS: ReadonlySet<string> = new Set(["felix", "vera", "cleo", "dante", "grim"]);

const assertCanUseAvatarPreset = async (userId: string, input: CreatePersonaInput | UpdatePersonaInput) => {
  if (!input.avatarPreset || FREE_AVATAR_PRESETS.has(input.avatarPreset)) return;
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { plan: true } });
  if (user?.plan !== SubscriptionPlan.premium) throw premiumAvatarError();
};

// One avatar is shown at a time: a new photo replaces the character, a new character replaces the photo.
const avatarData = (input: CreatePersonaInput | UpdatePersonaInput) => {
  const hasNewPhoto = Boolean(input.avatarUrl || input.avatarObjectKey);
  return {
    ...(input.avatarEmoji !== undefined ? { avatarEmoji: input.avatarEmoji } : {}),
    ...(hasNewPhoto ? { avatarUrl: input.avatarUrl, avatarObjectKey: input.avatarObjectKey, avatarPreset: null } : {}),
    ...(input.removeAvatar ? { avatarUrl: null, avatarObjectKey: null } : {}),
    ...(input.avatarPreset !== undefined && !hasNewPhoto ? { avatarPreset: input.avatarPreset } : {}),
    ...(input.avatarPreset && !hasNewPhoto ? { avatarUrl: null, avatarObjectKey: null } : {}),
  };
};

export const personaService = {
  maxPerUser: MAX_PERSONAS_PER_USER,

  toSnapshot(persona: Persona): PersonaContextSnapshot {
    return {
      id: persona.id,
      name: persona.name,
      relationshipType: persona.relationshipType,
      whoIsThis: persona.whoIsThis,
      thoughtsFeelings: persona.thoughtsFeelings,
      goals: persona.goals,
      currentSituation: persona.currentSituation,
      communicationStyle: persona.communicationStyle,
    };
  },

  async list(userId: string) {
    const personas = await prisma.persona.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      include: { insight: true, characterAnalysis: true, whatsappImports: { orderBy: { createdAt: "desc" }, take: 1, select: { id: true, status: true, createdAt: true, updatedAt: true } }, _count: { select: { conversations: true } } },
    });
    return Promise.all(personas.map(toResponse));
  },

  async get(userId: string, personaId: string) {
    return toResponse(await findOwned(userId, personaId));
  },

  async getContext(userId: string, personaId: string) {
    const persona = await findOwned(userId, personaId);
    return this.toSnapshot(persona);
  },

  async create(userId: string, input: CreatePersonaInput) {
    validateAvatarInput(userId, input);
    await assertCanUseAvatarPreset(userId, input);
    const persona = await prisma.$transaction(async (tx) => {
      // Serialize persona creation per owner. Locking the already-owned user
      // row is portable across our PostgreSQL connection setup and keeps the
      // following count/create sequence atomically capped at five.
      await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${userId} FOR UPDATE`;
      const user = await tx.user.findUnique({ where: { id: userId }, select: { plan: true } });
      if (!user) throw new AppError("User not found.", 404, undefined, "USER_NOT_FOUND", true);
      const count = await tx.persona.count({ where: { userId } });
      if (user.plan !== SubscriptionPlan.premium && count >= FREE_PERSONA_LIMIT) {
        throw new AppError(
          "Premium membership is required to create more than one persona.",
          403,
          { max: FREE_PERSONA_LIMIT },
          "PREMIUM_MODE_REQUIRED",
          true,
        );
      }
      if (count >= MAX_PERSONAS_PER_USER) {
        throw new AppError("You can create up to 5 personas.", 409, { max: MAX_PERSONAS_PER_USER }, "PERSONA_LIMIT_REACHED", true);
      }
      return tx.persona.create({
        data: {
          userId,
          name: input.name,
          relationshipType: input.relationshipType,
          themeKey: input.themeKey,
          ...avatarData(input),
          ...inputFields(input),
        },
        include: { insight: true, characterAnalysis: true, whatsappImports: { orderBy: { createdAt: "desc" }, take: 1, select: { id: true, status: true, createdAt: true, updatedAt: true } }, _count: { select: { conversations: true } } },
      });
    });

    return toResponse(persona);
  },

  async update(userId: string, personaId: string, input: UpdatePersonaInput) {
    const existing = await findOwned(userId, personaId);
    if (!Object.values(input).some((value) => value !== undefined)) return toResponse(existing);
    const hasNewAvatar = Boolean(input.avatarUrl || input.avatarObjectKey);
    validateAvatarInput(userId, input);
    await assertCanUseAvatarPreset(userId, input);
    const clearsPhoto = input.removeAvatar || hasNewAvatar || Boolean(input.avatarPreset);

    const updated = await prisma.persona.update({
      where: { id: personaId },
      data: {
        ...inputFields(input),
        ...avatarData(input),
      },
      include: { insight: true, characterAnalysis: true, whatsappImports: { orderBy: { createdAt: "desc" }, take: 1, select: { id: true, status: true, createdAt: true, updatedAt: true } }, _count: { select: { conversations: true } } },
    });
    if (clearsPhoto && existing.avatarObjectKey && existing.avatarObjectKey !== input.avatarObjectKey) {
      await r2AvatarService.delete(existing.avatarObjectKey).catch(() => undefined);
    }
    return toResponse(updated);
  },

  async remove(userId: string, personaId: string) {
    const persona = await findOwned(userId, personaId);
    const importKeys = await prisma.personaWhatsAppImport.findMany({ where: { personaId: persona.id }, select: { storageObjectKey: true } });
    await prisma.persona.delete({ where: { id: persona.id } });
    await r2AvatarService.delete(persona.avatarObjectKey).catch(() => undefined);
    await Promise.all(importKeys.map((item) => r2PrivateObjectService.delete(item.storageObjectKey).catch(() => undefined)));
  },

  asJson(snapshot: PersonaContextSnapshot) {
    return asJson(snapshot);
  },
};
