import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db";
import { pushSubscriptions, user, userPreferences } from "@/db/schema";
import { isPushEndpoint } from "@/lib/push";
import { plantSchema } from "@/lib/validation";
import { listNotifications, markAllRead, remind, subscribe, unreadCount } from "@/server/notify";
import { createPlant } from "@/server/plants";

const ana = randomUUID(), ben = randomUUID();
const morning = new Date("2026-12-30T07:00:00Z"), noon = new Date("2026-12-30T12:00:00Z");
const endpoint = `https://fcm.googleapis.com/fcm/send/${ana}`;

beforeAll(async () => {
  process.env.WEATHER_ENABLED = "off";
  await getDb().insert(user).values([ana, ben].map((id) => ({ id, name: "N", email: `${id}@test.local` })));
  await getDb().insert(userPreferences).values({ userId: ana, timezone: "UTC", reminderHour: 9 });
  await createPlant(ana, plantSchema.parse({ nickname: "Fern" }), "metric");
});
afterAll(async () => { await getDb().delete(user).where(inArray(user.id, [ana, ben])); });

describe("reminders", () => {
  it("waits for the chosen hour, then reminds once", async () => {
    expect(await remind(ana, morning)).toBe(0);
    expect(await remind(ana, noon)).toBe(1);
    expect(await remind(ana, noon)).toBe(0);
    expect((await listNotifications(ana))[0].title).toContain("Fern");
    expect(await listNotifications(ben)).toEqual([]);
  });

  it("accepts only real push services", async () => {
    for (const bad of ["http://fcm.googleapis.com/x", "https://localhost/x", "https://169.254.169.254/x", "https://fcm.googleapis.com.evil.test/x", "https://fcm.googleapis.com:8443/x"]) {
      expect(isPushEndpoint(bad), bad).toBe(false);
    }
    expect(await subscribe(ana, { endpoint: "https://evil.test/x", p256dh: "k", auth: "a" })).toBe(false);
    expect(await subscribe(ana, { endpoint, p256dh: "k", auth: "a" })).toBe(true);
  });

  it("pushes what is waiting once, and forgets a dead device", async () => {
    const send = vi.fn(async () => {});
    await remind(ana, noon, send);
    await remind(ana, noon, send);
    expect(send).toHaveBeenCalledTimes(1);
    await markAllRead(ana);
    expect(await unreadCount(ana)).toBe(0);

    await createPlant(ana, plantSchema.parse({ nickname: "Aloe" }), "metric");
    await remind(ana, noon, async () => { throw Object.assign(new Error("gone"), { statusCode: 410 }); });
    expect(await getDb().select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, ana))).toEqual([]);
  });
});
