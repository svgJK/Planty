import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { getDb } from "@/db";
import { account, session, user, verification } from "@/db/schema";
import { getEnv } from "@/lib/env";
import { sendMail } from "./mail";

function createAuth() {
  const env = getEnv();
  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    // The same Codespaces forwarding quirk as in next.config.ts.
    trustedOrigins: process.env.CODESPACE_NAME ? ["http://localhost:3000", "https://localhost:3000"] : [],
    database: drizzleAdapter(getDb(), { provider: "pg", schema: { user, session, account, verification } }),
    emailAndPassword: {
      enabled: true,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user: to, url }) => {
        // Not awaited, so response time does not reveal whether the address exists.
        void sendMail({
          to: to.email,
          subject: "Reset your Planty password",
          text: `Use this link within an hour to choose a new password:\n\n${url}\n\nIf you did not ask for this, ignore this email.`,
        }).catch((error) => console.error("Password reset email failed", error));
      },
    },
  });
}

let instance: ReturnType<typeof createAuth> | undefined;
export const getAuth = () => (instance ??= createAuth());
