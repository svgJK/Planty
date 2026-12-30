"use server";

import { revalidatePath } from "next/cache";
import { markAllRead, subscribe, unsubscribe } from "@/server/notify";
import { requireUser } from "@/server/session";

export async function markReadAction() {
  await markAllRead((await requireUser()).id);
  revalidatePath("/", "layout");
}

export async function subscribeAction(input: { endpoint: string; p256dh: string; auth: string }) {
  return subscribe((await requireUser()).id, { endpoint: String(input.endpoint), p256dh: String(input.p256dh), auth: String(input.auth) });
}

export async function unsubscribeAction(endpoint: string) {
  await unsubscribe((await requireUser()).id, String(endpoint));
}
