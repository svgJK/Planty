"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { parseForm, rejected, type FormState } from "@/lib/forms";
import { getEnv } from "@/lib/env";
import { mailAvailable, sendMail } from "@/server/mail";
import { requireUser } from "@/server/session";
import { acceptInvitation, assignTask, invite, leave, removeMember, revokeInvitation, setRole } from "@/server/sharing";

const role = z.enum(["viewer", "caretaker", "editor"], { error: "Choose a role" });
const inviteSchema = z.object({
  email: z.email("Enter an email address").max(200),
  role,
  collectionId: z.union([z.literal("all"), z.uuid()], { error: "Choose what to share" }),
});

const PROBLEMS = {
  not_found: { collectionId: "Choose what to share" },
  self: { email: "That is your own address" },
  already_member: { email: "They already have access. Change their role below." },
  limit: { form: "You have sent 20 invitations in the last day. Try again tomorrow." },
};

export async function inviteAction(state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data: input, errors } = parseForm(inviteSchema, data);
  if (!input) return rejected(state, data, errors);
  const result = await invite(user.id, input);
  if (result.status !== "ok") return rejected(state, data, PROBLEMS[result.status]);

  const url = `${getEnv().BETTER_AUTH_URL}/share/accept?token=${result.token}`;
  let sent = false;
  if (mailAvailable() && getEnv().SMTP_URL) {
    sent = await sendMail({
      to: input.email,
      subject: `${user.name} invited you to help with their plants`,
      text: `${user.name} invited you to "${result.collectionName}" on Planty as ${input.role}.\n\nSign in or register with this address, then open:\n${url}\n\nThe link works for 7 days.`,
    }).then(() => true, (error) => { console.error("Invitation email failed", error); return false; });
  }
  revalidatePath("/share");
  return {
    attempt: state.attempt + 1,
    message: `${sent ? "Invitation emailed. You can also send this link yourself" : "Send this link to them yourself"} (shown once, works for 7 days): ${url}`,
  };
}

export async function revokeAction(invitationId: string) {
  await revokeInvitation((await requireUser()).id, invitationId);
  revalidatePath("/share");
}

export async function roleAction(collectionId: string, memberId: string, data: FormData) {
  const user = await requireUser();
  const chosen = role.safeParse(data.get("role"));
  if (chosen.success) await setRole(user.id, collectionId, memberId, chosen.data);
  revalidatePath("/share");
}

export async function removeMemberAction(collectionId: string, memberId: string) {
  await removeMember((await requireUser()).id, collectionId, memberId);
  revalidatePath("/share");
}

export async function leaveAction(collectionId: string) {
  await leave((await requireUser()).id, collectionId);
  revalidatePath("/", "layout");
}

export async function acceptAction(token: string) {
  const user = await requireUser();
  const result = await acceptInvitation(user.id, user.email, token);
  redirect(result === "ok" ? "/share?joined=1" : `/share/accept?token=${encodeURIComponent(token)}`);
}

export async function assignAction(plantId: string, taskId: string, data: FormData) {
  await assignTask((await requireUser()).id, taskId, String(data.get("assignee") ?? "") || null);
  revalidatePath(`/plants/${plantId}`);
}
