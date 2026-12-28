"use client";
/* Signing in or out reloads the page on purpose, so no cached private screen survives. */
/* eslint-disable @next/next/no-location-assign-relative-destination */

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { button } from "@/components/ui/styles";
import { Field, type FieldSpec } from "./Field";

const email: FieldSpec = { name: "email", label: "Email", type: "email", required: true, autoComplete: "email" };
const newPassword: FieldSpec = { name: "password", label: "New password", type: "password", required: true, autoComplete: "new-password", minLength: 8, hint: "At least 8 characters." };

const MODES = {
  login: { submit: "Log in", fields: [email, { name: "password", label: "Password", type: "password", required: true, autoComplete: "current-password" }] },
  register: { submit: "Create account", fields: [{ name: "name", label: "Your name", required: true, autoComplete: "name", maxLength: 80 }, email, { ...newPassword, label: "Password" }] },
  forgot: { submit: "Send reset link", fields: [email] },
  reset: { submit: "Save new password", fields: [newPassword] },
  change: { submit: "Change password", fields: [{ name: "currentPassword", label: "Current password", type: "password", required: true, autoComplete: "current-password" }, newPassword] },
} satisfies Record<string, { submit: string; fields: FieldSpec[] }>;

export function AuthForm({ mode, token }: { mode: keyof typeof MODES; token?: string }) {
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const v = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setPending(true);
    setError("");
    setDone("");
    try {
      const result =
        mode === "login" ? await authClient.signIn.email({ email: v.email, password: v.password })
        : mode === "register" ? await authClient.signUp.email({ name: v.name.trim(), email: v.email, password: v.password })
        : mode === "forgot" ? await authClient.requestPasswordReset({ email: v.email, redirectTo: "/reset-password" })
        : mode === "reset" ? await authClient.resetPassword({ newPassword: v.password, token: token! })
        : await authClient.changePassword({ currentPassword: v.currentPassword, newPassword: v.password, revokeOtherSessions: true });
      if (result.error) {
        setError(result.error.status === 429 ? "Too many attempts. Wait a minute and try again." : (result.error.message ?? "That did not work. Check the fields and try again."));
        return;
      }
      // Full navigations, so every server component sees the new session.
      if (mode === "login") return window.location.assign("/");
      if (mode === "register") return window.location.assign("/onboarding");
      if (mode === "reset") return window.location.assign("/login?reset=done");
      form.reset();
      setDone(mode === "forgot" ? "If that address has an account, a reset link is on its way." : "Password changed.");
    } catch {
      setError("Planty could not be reached. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} method="post" className="space-y-4">
      {done ? <p role="status" className="rounded-control bg-sprout px-3 py-2 font-medium">{done}</p> : null}
      {error ? <p role="alert" className="font-medium text-danger">{error}</p> : null}
      {MODES[mode].fields.map((spec) => <Field key={spec.name} spec={spec} />)}
      <button type="submit" disabled={pending} className={button.primary}>{pending ? "Working…" : MODES[mode].submit}</button>
    </form>
  );
}
