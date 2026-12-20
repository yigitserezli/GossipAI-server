import { z } from "zod";

const optionalTrimmedString = z.preprocess(
  (value) => {
    if (typeof value !== "string") {
      return value;
    }

    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  },
  z.string().optional()
);

const booleanFromEnv = z.preprocess((value) => {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value !== "string") {
    return value;
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === "") return undefined;
  if (normalized === "true" || normalized === "1") return true;
  if (normalized === "false" || normalized === "0") return false;
  return value;
}, z.boolean());

const schedulerEnabledByDefault = process.env.NODE_ENV === "production";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4321),
  DATABASE_URL: z.string().url(),
  OPENAI_API_KEY: z.string().min(1),
  OPENAI_MODEL: z.string().min(1).default("gpt-4o-mini"),
  // The chat agent is tuned for a reasoning model; never fall back to a small one.
  OPENAI_AGENT_MODEL: z.preprocess((value) => (typeof value === "string" && value.trim() ? value.trim() : undefined), z.string().default("gpt-5.2")),
  OPENAI_PERSONA_AGENT_ID: optionalTrimmedString,
  OPENAI_ASSISTANT_ID: optionalTrimmedString,
  OPENAI_WORKFLOW_ID: optionalTrimmedString,
  OPENAI_WORKFLOW_VERSION: optionalTrimmedString,
  OPENAI_WORKFLOW_NAME: optionalTrimmedString,
  ADMIN_PASSCODE: z.string().regex(/^\d{6}$/).default("180704"),
  DEVELOPER_EMAILS: optionalTrimmedString,
  FIREBASE_PROJECT_ID: optionalTrimmedString,
  FIREBASE_CLIENT_EMAIL: optionalTrimmedString,
  FIREBASE_PRIVATE_KEY: optionalTrimmedString,
  R2_ACCOUNT_ID: optionalTrimmedString,
  R2_ACCESS_KEY_ID: optionalTrimmedString,
  R2_SECRET_ACCESS_KEY: optionalTrimmedString,
  R2_BUCKET: optionalTrimmedString,
  R2_PUBLIC_BASE_URL: optionalTrimmedString,
  // Workers AI translates training chats in the admin panel. The account id falls back to R2's.
  CLOUDFLARE_ACCOUNT_ID: optionalTrimmedString,
  CLOUDFLARE_AI_API_TOKEN: optionalTrimmedString,
  CLOUDFLARE_TRANSLATION_MODEL: z.string().min(1).default("@cf/meta/m2m100-1.2b"),
  NOTIFICATION_SCHEDULER_ENABLED: booleanFromEnv.default(schedulerEnabledByDefault),
  NOTIFICATION_SCHEDULER_CRON: z.string().default("0 9,21 * * *"),
  NOTIFICATION_SCHEDULER_TIMEZONE: z.string().default("UTC"),
  DAILY_INSIGHT_SCHEDULER_ENABLED: booleanFromEnv.default(schedulerEnabledByDefault),
  DAILY_INSIGHT_SCHEDULER_CRON: z.string().default("5 0 * * *"),
  DAILY_INSIGHT_SCHEDULER_TIMEZONE: z.string().default("UTC"),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(8).max(14).default(10),
  RESEND_API_KEY: z.string().min(1),
  RESEND_FROM_EMAIL: z.string().email(),
  REVENUECAT_WEBHOOK_SECRET: optionalTrimmedString,
  REVENUECAT_API_KEY: optionalTrimmedString,
  // Secret key is server-only and is required to erase a RevenueCat customer.
  REVENUECAT_SECRET_API_KEY: optionalTrimmedString,
  EXTERNAL_DELETION_SCHEDULER_ENABLED: booleanFromEnv.default(schedulerEnabledByDefault),
  EXTERNAL_DELETION_SCHEDULER_CRON: z.string().default("17 * * * *"),
  EXTERNAL_DELETION_SCHEDULER_TIMEZONE: z.string().default("UTC"),
  GOOGLE_CLIENT_ID: optionalTrimmedString,
  GOOGLE_CLIENT_SECRET: optionalTrimmedString,
  GOOGLE_CREDENTIALS_FILE: optionalTrimmedString,
  GOOGLE_CALLBACK_URL: z.string().url().default("https://gossip-ai.site/api/auth/google/callback"),
  GOOGLE_MOBILE_REDIRECT_SCHEME: z.string().regex(/^[a-z][a-z0-9+.-]*$/i).default("gossipai"),
  APPLE_CLIENT_ID: z.string().min(1).default("com.alperovic.GossipAI"),
});

export const env = envSchema.parse(process.env);
