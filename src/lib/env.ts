import { z } from "zod";

/** Treat `KEY=` in a .env file as "not set". */
const optional = z.preprocess((v) => (v === "" ? undefined : v), z.string().optional());

export const envSchema = z.object({
  DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, "must be a postgres:// URL"),
  BETTER_AUTH_SECRET: z.string().min(32, "must be at least 32 characters"),
  BETTER_AUTH_URL: z.url(),
  UPLOAD_DIR: optional,
  MAIL_FROM: optional,
  PLANTNET_API_KEY: optional,
  PLANTNET_API_URL: optional,
  GEMINI_API_KEY: optional,
  GEMINI_API_URL: optional,
  GEMINI_MODEL: optional,
  VAPID_PUBLIC_KEY: optional,
  VAPID_PRIVATE_KEY: optional,
  VAPID_SUBJECT: optional,
  WEATHER_ENABLED: optional,
  ANTHROPIC_API_KEY: optional,
  ANTHROPIC_MODEL: optional,
  SMTP_URL: optional,
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const fields = result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
    // Names and reasons only: never echo a value, it may be a secret.
    throw new Error(`Invalid environment. ${fields.join("; ")}`);
  }
  return result.data;
}

export const getEnv = () => parseEnv(process.env);
