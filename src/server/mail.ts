import nodemailer from "nodemailer";
import { getEnv } from "@/lib/env";

/** Without SMTP, only development can "send" (to the server log). */
export const mailAvailable = () => Boolean(getEnv().SMTP_URL) || process.env.NODE_ENV !== "production";

export async function sendMail(message: { to: string; subject: string; text: string }) {
  const env = getEnv();
  if (env.SMTP_URL) {
    await nodemailer.createTransport(env.SMTP_URL).sendMail({ from: env.MAIL_FROM ?? "Planty <no-reply@planty.local>", ...message });
    return;
  }
  if (process.env.NODE_ENV === "production") throw new Error("SMTP_URL is not set; email not sent");
  console.log(`[mail not configured] To: ${message.to}\n${message.text}`);
}
