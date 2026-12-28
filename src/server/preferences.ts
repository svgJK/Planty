import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { profiles, user, userPreferences } from "@/db/schema";
import type { AccountInput, PreferencesInput } from "@/lib/validation";

export async function getPreferences(userId: string) {
  const [row] = await getDb().select().from(userPreferences).where(eq(userPreferences.userId, userId));
  return row ?? {
    userId, units: "metric" as const, timezone: "UTC", locationLabel: null, latitude: null, longitude: null,
    experience: "beginner" as const, reminderHour: 9, mutedTaskTypes: [], pushEnabled: false, onboardedAt: null,
  };
}

type TaskType = (typeof userPreferences.$inferSelect)["mutedTaskTypes"][number];

export async function savePreferences(userId: string, input: PreferencesInput, mutedTaskTypes: TaskType[]) {
  const values = { ...input, mutedTaskTypes, onboardedAt: new Date() };
  await getDb().insert(userPreferences).values({ userId, ...values })
    .onConflictDoUpdate({ target: userPreferences.userId, set: { ...values, updatedAt: new Date() } });
}

export async function getProfile(userId: string) {
  const [row] = await getDb().select().from(profiles).where(eq(profiles.userId, userId));
  return row ?? null;
}

export async function saveAccount(userId: string, input: AccountInput): Promise<"ok" | "handle_taken"> {
  try {
    await getDb().transaction(async (tx) => {
      await tx.update(user).set({ name: input.name }).where(eq(user.id, userId));
      if (!input.handle) await tx.delete(profiles).where(eq(profiles.userId, userId));
      else await tx.insert(profiles).values({ userId, handle: input.handle, bio: input.bio })
        .onConflictDoUpdate({ target: profiles.userId, set: { handle: input.handle, bio: input.bio } });
    });
    return "ok";
  } catch (error) {
    if (String((error as { cause?: { constraint?: string } }).cause?.constraint).includes("handle")) return "handle_taken";
    throw error;
  }
}
