import { z } from "zod";

const supportedLanguages = [
  "tr",
  "en",
  "de",
  "fr",
  "it",
  "es",
  "ru",
  "zh",
  "ja",
  "ko",
  "uk",
  "pt",
  "es-419"
] as const;

export const registerSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email(),
  password: z.string().min(8),
  gender: z.enum(['male', 'female', 'other']).optional()
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8)
});

export const googleExchangeSchema = z.object({
  grant: z.string().min(32),
});

export const appleSignInSchema = z.object({
  idToken: z.string().min(1),
  name: z.string().trim().min(1).max(200).optional(),
});

export const completeGoogleRegistrationSchema = z.object({
  grant: z.string().min(32),
  name: z.string().trim().min(2),
  gender: z.enum(['male', 'female', 'other']).optional(),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1)
});

export const logoutSchema = z.object({
  refreshToken: z.string().min(1),
  deviceToken: z.string().min(20).optional()
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1)
});

export const updateLanguageSchema = z.object({
  language: z.enum(supportedLanguages)
});

export const aiConsentSchema = z.object({
  action: z.enum(["grant", "revoke"]),
  policyVersion: z.string().trim().min(1).max(64)
});

export const modelTrainingConsentSchema = z.object({
  allow: z.boolean(),
  policyVersion: z.string().trim().min(1).max(64)
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email()
});

export const resetPasswordSchema = z.object({
  token: z.string().length(6).regex(/^\d{6}$/, 'Token must be a 6-digit code'),
  password: z.string().min(8)
});

export const adminVerifyPasscodeSchema = z.object({
  passcode: z.string().length(6).regex(/^\d{6}$/, 'Passcode must be a 6-digit code')
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type GoogleExchangeInput = z.infer<typeof googleExchangeSchema>;
export type AppleSignInInput = z.infer<typeof appleSignInSchema>;
export type CompleteGoogleRegistrationInput = z.infer<typeof completeGoogleRegistrationSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;
export type LogoutInput = z.infer<typeof logoutSchema>;
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;
export type UpdateLanguageInput = z.infer<typeof updateLanguageSchema>;
export type AiConsentInput = z.infer<typeof aiConsentSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type AdminVerifyPasscodeInput = z.infer<typeof adminVerifyPasscodeSchema>;
