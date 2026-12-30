/* Care Share: a collection's owner invites people by email; roles are enforced by access.ts. */
import { createHash, randomBytes } from "node:crypto";
import { and, asc, count, desc, eq, gt, inArray, isNull, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { careTasks, collectionMembers, collections, invitations, user } from "@/db/schema";
import { isUuid } from "@/lib/ids";
import { can, dropStaleAssignments, getPlantRole } from "./access";
import { ownCollection } from "./collections";

export { sharedPlants } from "./access";

export type ShareRole = "viewer" | "caretaker" | "editor";
const VALID_DAYS = 7;
const PER_DAY = 20;
const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const open = (now: Date) => and(isNull(invitations.acceptedAt), isNull(invitations.revokedAt), gt(invitations.expiresAt, now));

async function everything(ownerId: string) {
  const db = getDb();
  const [found] = await db.select().from(collections)
    .where(and(eq(collections.ownerId, ownerId), eq(collections.includesAllPlants, true))).limit(1);
  if (found) return found;
  const [made] = await db.insert(collections).values({ ownerId, name: "All my plants", includesAllPlants: true }).returning();
  return made;
}

/** The token is returned once and only its hash is kept. */
export async function invite(
  ownerId: string, input: { email: string; role: ShareRole; collectionId: string }, now = new Date(),
) {
  const db = getDb();
  const email = input.email.trim().toLowerCase();
  const collection = input.collectionId === "all" ? await everything(ownerId) : await ownCollection(ownerId, input.collectionId);
  if (!collection) return { status: "not_found" as const };
  const [person] = await db.select({ id: user.id }).from(user).where(sql`lower(${user.email}) = ${email}`);
  if (person?.id === ownerId) return { status: "self" as const };
  if (person) {
    const [member] = await db.select().from(collectionMembers)
      .where(and(eq(collectionMembers.collectionId, collection.id), eq(collectionMembers.userId, person.id)));
    if (member) return { status: "already_member" as const };
  }
  // Invitations send mail to addresses the sender chooses, so they are rationed.
  const [{ today }] = await db.select({ today: count() }).from(invitations)
    .where(and(eq(invitations.invitedBy, ownerId), gt(invitations.createdAt, new Date(now.getTime() - 86_400_000))));
  if (today >= PER_DAY) return { status: "limit" as const };

  const token = randomBytes(32).toString("base64url");
  await db.transaction(async (tx) => {
    // Inviting again replaces the earlier link.
    await tx.update(invitations).set({ revokedAt: now }).where(and(
      eq(invitations.collectionId, collection.id), sql`lower(${invitations.email}) = ${email}`,
      isNull(invitations.acceptedAt), isNull(invitations.revokedAt)));
    await tx.insert(invitations).values({
      collectionId: collection.id, email, role: input.role, tokenHash: hash(token), invitedBy: ownerId,
      expiresAt: new Date(now.getTime() + VALID_DAYS * 86_400_000),
    });
  });
  return { status: "ok" as const, token, collectionName: collection.name };
}

export async function findInvitation(token: string, now = new Date()) {
  const [row] = await getDb().select({
    id: invitations.id, email: invitations.email, role: invitations.role, collectionId: collections.id,
    collectionName: collections.name, ownerId: collections.ownerId, ownerName: user.name,
  }).from(invitations)
    .innerJoin(collections, eq(collections.id, invitations.collectionId))
    .innerJoin(user, eq(user.id, collections.ownerId))
    .where(and(eq(invitations.tokenHash, hash(token)), open(now)));
  return row ?? null;
}

/** The link alone is not enough: the signed-in address must be the invited one. */
export async function acceptInvitation(userId: string, email: string, token: string, now = new Date()) {
  const found = await findInvitation(token, now);
  if (!found || found.ownerId === userId) return "invalid";
  if (found.email !== email.trim().toLowerCase()) return "wrong_email";
  return getDb().transaction(async (tx) => {
    const claimed = await tx.update(invitations).set({ acceptedAt: now })
      .where(and(eq(invitations.id, found.id), open(now))).returning({ id: invitations.id });
    if (!claimed.length) return "invalid";
    await tx.insert(collectionMembers).values({ collectionId: found.collectionId, userId, role: found.role })
      .onConflictDoUpdate({ target: [collectionMembers.collectionId, collectionMembers.userId], set: { role: found.role } });
    return "ok";
  });
}

const ownedBy = (ownerId: string) => getDb().select({ id: collections.id }).from(collections).where(eq(collections.ownerId, ownerId));

export async function revokeInvitation(ownerId: string, invitationId: string) {
  if (!isUuid(invitationId)) return false;
  const rows = await getDb().update(invitations).set({ revokedAt: new Date() })
    .where(and(eq(invitations.id, invitationId), inArray(invitations.collectionId, ownedBy(ownerId)))).returning({ id: invitations.id });
  return rows.length > 0;
}

/** Who this user has let in, what they are still waiting on, and who has let them in. */
export async function listSharing(userId: string) {
  const db = getDb();
  const columns = { collectionId: collections.id, collectionName: collections.name, role: collectionMembers.role };
  const members = await db.select({ ...columns, userId: user.id, name: user.name, email: user.email }).from(collectionMembers)
    .innerJoin(collections, eq(collections.id, collectionMembers.collectionId))
    .innerJoin(user, eq(user.id, collectionMembers.userId))
    .where(eq(collections.ownerId, userId)).orderBy(asc(collections.name), asc(user.name));
  const joined = await db.select({ ...columns, ownerName: user.name }).from(collectionMembers)
    .innerJoin(collections, eq(collections.id, collectionMembers.collectionId))
    .innerJoin(user, eq(user.id, collections.ownerId))
    .where(eq(collectionMembers.userId, userId)).orderBy(asc(collections.name));
  const waiting = await db.select({ id: invitations.id, email: invitations.email, role: invitations.role, collectionName: collections.name, expiresAt: invitations.expiresAt })
    .from(invitations).innerJoin(collections, eq(collections.id, invitations.collectionId))
    .where(and(eq(collections.ownerId, userId), open(new Date()))).orderBy(desc(invitations.createdAt));
  return { members, joined, invitations: waiting };
}

const membership = (collectionId: string, memberId: string) =>
  and(eq(collectionMembers.collectionId, collectionId), eq(collectionMembers.userId, memberId));

export async function setRole(ownerId: string, collectionId: string, memberId: string, role: ShareRole) {
  if (!(await ownCollection(ownerId, collectionId))) return false;
  const rows = await getDb().update(collectionMembers).set({ role }).where(membership(collectionId, memberId)).returning({ id: collectionMembers.userId });
  await dropStaleAssignments(ownerId);
  return rows.length > 0;
}

async function endMembership(ownerId: string, collectionId: string, memberId: string) {
  const rows = await getDb().delete(collectionMembers).where(membership(collectionId, memberId)).returning({ id: collectionMembers.userId });
  await dropStaleAssignments(ownerId);
  return rows.length > 0;
}

export async function removeMember(ownerId: string, collectionId: string, memberId: string) {
  if (!(await ownCollection(ownerId, collectionId))) return false;
  return endMembership(ownerId, collectionId, memberId);
}

export async function leave(userId: string, collectionId: string) {
  if (!isUuid(collectionId)) return false;
  const [collection] = await getDb().select({ ownerId: collections.ownerId }).from(collections).where(eq(collections.id, collectionId));
  return collection ? endMembership(collection.ownerId, collectionId, userId) : false;
}

/** The people who may look after a plant: its owner and members with a caring role. */
export async function carers(plantId: string) {
  if (!isUuid(plantId)) return [];
  const { rows } = await getDb().execute<{ id: string; name: string }>(sql`
    select u.id, u.name from plants p join "user" u on u.id = p.owner_id where p.id = ${plantId}
    union
    select u.id, u.name from plants p
    join collections c on c.owner_id = p.owner_id
      and (c.includes_all_plants or exists (select 1 from collection_plants cp where cp.collection_id = c.id and cp.plant_id = p.id))
    join collection_members m on m.collection_id = c.id and m.role <> 'viewer'
    join "user" u on u.id = m.user_id
    where p.id = ${plantId}
    order by name`);
  return rows;
}

export async function assignTask(userId: string, taskId: string, assigneeId: string | null) {
  if (!isUuid(taskId)) return false;
  const db = getDb();
  const [task] = await db.select({ plantId: careTasks.plantId }).from(careTasks)
    .where(and(eq(careTasks.id, taskId), eq(careTasks.status, "pending")));
  if (!task || !can(await getPlantRole(userId, task.plantId), "edit")) return false;
  if (assigneeId && !can(await getPlantRole(assigneeId, task.plantId), "care")) return false;
  await db.update(careTasks).set({ assigneeId }).where(eq(careTasks.id, taskId));
  return true;
}
