import { z } from "zod";

/** Treat `KEY=` in a .env file as "not set". */
const optional = z.preprocess((v) => (v === "" ? undefined : v), z.string().optional());

const schema = z.object({
  DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, "must be a postgres:// URL"),
  PLANTNET_API_KEY: optional,
  ANTHROPIC_API_KEY: optional,
  VAPID_PUBLIC_KEY: optional,
  VAPID_PRIVATE_KEY: optional,
  SMTP_URL: optional,
});

export type Env = z.infer<typeof schema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = schema.safeParse(source);
  if (!result.success) {
    const fields = result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
    // Names and reasons only: never echo a value, it may be a secret.
    throw new Error(`Invalid environment. ${fields.join("; ")}`);
  }
  return result.data;
}

export const getEnv = () => parseEnv(process.env);
