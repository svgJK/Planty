/* Reminders: in-app notifications from due tasks and open Dr. Planty cases, plus
   optional browser push. */
import { and, count, desc, eq, inArray, isNull } from "drizzle-orm";
import webpush from "web-push";
import { getDb } from "@/db";
import { diagnoses, diagnosisCheckins, diagnosisFindings, notifications, pushSubscriptions, treatmentPlans, user } from "@/db/schema";
import { daysBetween, todayIn } from "@/lib/care";
import { isPushEndpoint } from "@/lib/push";
import { getAgenda } from "./care";
import { getPreferences } from "./preferences";

export type Sender = (subscription: { endpoint: string; keys: { p256dh: string; auth: string } }, payload: string) => Promise<unknown>;

export const pushKey = () => (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY ? process.env.VAPID_PUBLIC_KEY : null);

const realSender: Sender = (subscription, payload) => webpush.sendNotification(subscription, payload, {
  vapidDetails: {
    subject: process.env.VAPID_SUBJECT || process.env.BETTER_AUTH_URL!,
    publicKey: process.env.VAPID_PUBLIC_KEY!, privateKey: process.env.VAPID_PRIVATE_KEY!,
  },
  TTL: 86_400, timeout: 10_000,
});

const hourIn = (timeZone: string, now: Date) =>
  Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone }).format(now));

async function followUps(userId: string, timeZone: string, today: string) {
  const db = getDb();
  const open = await db.select({ id: diagnoses.id, opened: diagnoses.createdAt, every: treatmentPlans.followUpEveryDays, condition: diagnosisFindings.condition, status: diagnoses.status })
    .from(diagnoses)
    .innerJoin(treatmentPlans, eq(treatmentPlans.diagnosisId, diagnoses.id))
    .innerJoin(diagnosisFindings, and(eq(diagnosisFindings.diagnosisId, diagnoses.id), eq(diagnosisFindings.rank, 1)))
    .where(eq(diagnoses.userId, userId));
  const due = [];
  for (const c of open) {
    if (c.status === "resolved" || !c.every) continue;
    const [latest] = await db.select({ at: diagnosisCheckins.createdAt }).from(diagnosisCheckins)
      .where(eq(diagnosisCheckins.diagnosisId, c.id)).orderBy(desc(diagnosisCheckins.createdAt)).limit(1);
    const since = todayIn(timeZone, latest?.at ?? c.opened);
    if (daysBetween(since, today) >= c.every) {
      due.push({ title: "Follow up with Dr. Planty", body: `How does it look now? ${c.condition}`, dedupeKey: `case:${c.id}:${since}`, taskId: null });
    }
  }
  return due;
}

/** Writes today's reminders for one person, once. Pushes them if a sender is given. */
export async function remind(userId: string, now = new Date(), send: Sender | null = null) {
  const preferences = await getPreferences(userId);
  if (hourIn(preferences.timezone, now) < preferences.reminderHour) return 0;
  const { today, tasks } = await getAgenda(userId, now);
  const muted: string[] = preferences.mutedTaskTypes;
  const wanted = [
    ...tasks.filter((t) => t.due <= today && t.canDo && (t.assigneeId ?? userId) === userId && !muted.includes(t.type)).map((t) => ({
      title: `${t.title ?? "Care task"}: ${t.nickname}`, body: t.daysLate ? `${t.daysLate} day(s) late.` : "Due today.",
      dedupeKey: `task:${t.id}:${t.due}`, taskId: t.id,
    })),
    ...await followUps(userId, preferences.timezone, today),
  ];
  const db = getDb();
  const added = wanted.length
    ? await db.insert(notifications).values(wanted.map((n) => ({ ...n, userId }))).onConflictDoNothing().returning({ id: notifications.id })
    : [];
  if (send) await push(userId, now, send);
  return added.length;
}

async function push(userId: string, now: Date, send: Sender) {
  const db = getDb();
  const waiting = await db.select({ id: notifications.id, title: notifications.title }).from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.pushedAt), isNull(notifications.readAt)));
  const devices = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId));
  if (!waiting.length || !devices.length) return;
  const body = waiting.length === 1 ? waiting[0].title : `${waiting.length} things need care, starting with ${waiting[0].title}`;
  let delivered = false;
  for (const device of devices) {
    try {
      await send({ endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } }, JSON.stringify({ title: "Planty", body, url: "/notifications" }));
      delivered = true;
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      // The browser has dropped this subscription; stop trying.
      if (status === 404 || status === 410) await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, device.id));
      else console.error(`Push failed with status ${status ?? "none"}`);
    }
  }
  if (delivered) await db.update(notifications).set({ pushedAt: now }).where(inArray(notifications.id, waiting.map((n) => n.id)));
}

/** For the scheduled worker: everyone. One person's failure must not stop the rest. */
export async function runReminders(now = new Date()) {
  const send = pushKey() ? realSender : null;
  for (const { id } of await getDb().select({ id: user.id }).from(user)) {
    try { await remind(id, now, send); } catch (error) { console.error("Reminders failed for one account", error); }
  }
}

export const listNotifications = (userId: string) =>
  getDb().select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(50);

export async function unreadCount(userId: string) {
  const [row] = await getDb().select({ n: count() }).from(notifications).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return row.n;
}

export async function markAllRead(userId: string, now = new Date()) {
  await getDb().update(notifications).set({ readAt: now }).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
}

export async function subscribe(userId: string, input: { endpoint: string; p256dh: string; auth: string }) {
  if (!isPushEndpoint(input.endpoint) || !input.p256dh || !input.auth) return false;
  await getDb().insert(pushSubscriptions).values({ ...input, userId })
    .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: { userId, p256dh: input.p256dh, auth: input.auth } });
  return true;
}

export async function unsubscribe(userId: string, endpoint: string) {
  await getDb().delete(pushSubscriptions).where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.endpoint, endpoint)));
}
