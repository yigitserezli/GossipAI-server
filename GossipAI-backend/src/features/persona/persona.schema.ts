import { z } from "zod";

export const personaRelationshipSchema = z.enum([
  "crush",
  "ex",
  "partner",
  "friend",
  "coworker",
  "other",
]);

export const personaThemeSchema = z.enum(["violet", "rose", "ocean", "emerald", "amber"]);

const optionalText = (max: number) => z.string().trim().max(max).optional();
// Released mobile clients send null for context fields the user left empty.
const createText = (max: number) =>
  z.string().trim().max(max).nullish().transform((value) => value ?? undefined);

const avatarFields = {
  avatarEmoji: z.string().trim().min(1).max(16).optional(),
  // Avatar URLs are generated server-side from the owned R2 object key.
  avatarUrl: z.string().url().max(2_000).optional(),
  avatarObjectKey: z.string().trim().min(1).max(1_024).optional(),
  removeAvatar: z.boolean().optional(),
  // A premium character illustration bundled with the app, by its catalog key.
  // null clears it. The app maps the key to its image, so new keys need no deploy.
  avatarPreset: z.string().trim().regex(/^[a-z0-9-]{1,32}$/).nullable().optional(),
};

export const createPersonaSchema = z.object({
  name: z.string().trim().min(1).max(80),
  relationshipType: personaRelationshipSchema,
  themeKey: personaThemeSchema.default("violet"),
  whoIsThis: createText(2_000),
  thoughtsFeelings: createText(2_000),
  goals: createText(2_000),
  currentSituation: createText(2_000),
  communicationStyle: createText(1_000),
  ...avatarFields,
});

export const updatePersonaSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    relationshipType: personaRelationshipSchema.optional(),
    themeKey: personaThemeSchema.optional(),
    whoIsThis: optionalText(2_000).nullable(),
    thoughtsFeelings: optionalText(2_000).nullable(),
    goals: optionalText(2_000).nullable(),
    currentSituation: optionalText(2_000).nullable(),
    communicationStyle: optionalText(1_000).nullable(),
    ...avatarFields,
  });
// An empty update is allowed and changes nothing: released apps send one when the
// user taps Save without editing.

export const refreshPersonaInsightsSchema = z.object({
  conversationId: z.string().uuid().optional(),
  language: z.enum(["tr", "en", "de", "fr", "it", "es", "ru", "zh", "ja", "ko", "uk", "pt", "es-419"]).default("en"),
});

export const createPersonaAvatarUploadUrlSchema = z.object({
  contentType: z.enum(["image/jpeg", "image/png"]),
});

export const createWhatsAppImportUploadUrlSchema = z.object({
  filename: z.string().trim().min(5).max(255),
  contentType: z.enum(["text/plain", "application/zip", "application/x-zip-compressed"]),
  byteSize: z.number().int().positive().max(12 * 1024 * 1024),
});

export const createWhatsAppImportSchema = createWhatsAppImportUploadUrlSchema.extend({
  importId: z.string().uuid(),
  objectKey: z.string().trim().min(1).max(1_024),
  language: refreshPersonaInsightsSchema.shape.language,
});

export const relationshipAnalysisSchema = z.object({
  language: refreshPersonaInsightsSchema.shape.language,
});

export const characterAnalysisAnswerSchema = z.object({
  score: z.union([z.literal(0), z.literal(25), z.literal(50), z.literal(75), z.literal(100), z.null()]),
});

export type CreatePersonaInput = z.infer<typeof createPersonaSchema>;
export type UpdatePersonaInput = z.infer<typeof updatePersonaSchema>;
export type RefreshPersonaInsightsInput = z.infer<typeof refreshPersonaInsightsSchema>;
export type CharacterAnalysisAnswerInput = z.infer<typeof characterAnalysisAnswerSchema>;

export const confirmWhatsAppParticipantsSchema = z.object({
  userParticipant: z.string().trim().min(1).max(200),
  personaParticipant: z.string().trim().min(1).max(200),
}).refine((input) => input.userParticipant !== input.personaParticipant, "Participants must be different.");
