"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { rejected, type FormState } from "@/lib/forms";
import { recordReading } from "@/server/light";
import { requireUser } from "@/server/session";

const level = z.enum(["low", "medium", "bright_indirect", "direct"], { error: "Choose a light level" });
const reading = z.discriminatedUnion("source", [
  z.object({ source: z.literal("sensor"), lux: z.number() }),
  z.object({ source: z.literal("camera_estimate"), level }),
]);

export async function measuredAction(roomId: string, input: z.input<typeof reading>) {
  const user = await requireUser();
  const parsed = reading.safeParse(input);
  const saved = parsed.success && (await recordReading(user.id, String(roomId), parsed.data));
  if (saved) revalidatePath("/light");
  return saved;
}

export async function manualLightAction(roomId: string, state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const chosen = level.safeParse(data.get("level"));
  if (!chosen.success || !(await recordReading(user.id, roomId, { source: "manual", level: chosen.data }))) {
    return rejected(state, data, { level: "Choose a light level" });
  }
  revalidatePath("/light");
  return { attempt: state.attempt + 1, message: "Saved." };
}
