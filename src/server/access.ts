import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { isUuid } from "@/lib/ids";

export type Role = "owner" | "editor" | "caretaker" | "viewer";
export type Action = "read" | "care" | "edit" | "manage";

const ALLOWED: Record<Role, readonly Action[]> = {
  owner: ["read", "care", "edit", "manage"],
  editor: ["read", "care", "edit"],
  caretaker: ["read", "care"],
  viewer: ["read"],
};

export const can = (role: Role | null, action: Action) => role !== null && ALLOWED[role].includes(action);

/** The one place that answers "what may this user do with this plant?". */
export async function getPlantRole(userId: string, plantId: string): Promise<Role | null> {
  if (!isUuid(plantId)) return null;
  const { rows } = await getDb().execute<{ role: Role | null }>(sql`
    select case when p.owner_id = ${userId} then 'owner' else (
      select max(m.role)::text
      from collection_members m
      join collections c on c.id = m.collection_id
      where m.user_id = ${userId} and c.owner_id = p.owner_id
        and (c.includes_all_plants or exists (
          select 1 from collection_plants cp where cp.collection_id = c.id and cp.plant_id = p.id))
    ) end as role
    from plants p where p.id = ${plantId}`);
  return rows[0]?.role ?? null;
}

/** Other people's plants this user has been let into, with their role on each. */
export async function sharedPlants(userId: string) {
  const { rows } = await getDb().execute<{ id: string; nickname: string; owner_id: string; owner_name: string; role: Role }>(sql`
    select p.id, p.nickname, p.owner_id, u.name as owner_name, max(m.role)::text as role
    from collection_members m
    join collections c on c.id = m.collection_id
    join plants p on p.owner_id = c.owner_id
      and (c.includes_all_plants or exists (select 1 from collection_plants cp where cp.collection_id = c.id and cp.plant_id = p.id))
    join "user" u on u.id = p.owner_id
    where m.user_id = ${userId}
    group by p.id, u.name
    order by p.nickname`);
  return rows.map((r) => ({ id: r.id, nickname: r.nickname, ownerId: r.owner_id, ownerName: r.owner_name, role: r.role }));
}

/** Call after any change to sharing: a task goes back to being anyone's if its assignee can no longer do it. */
export async function dropStaleAssignments(ownerId: string) {
  await getDb().execute(sql`
    update care_tasks t set assignee_id = null from plants p
    where p.id = t.plant_id and p.owner_id = ${ownerId} and t.assignee_id <> ${ownerId} and not exists (
      select 1 from collection_members m join collections c on c.id = m.collection_id
      where m.user_id = t.assignee_id and m.role <> 'viewer' and c.owner_id = p.owner_id
        and (c.includes_all_plants or exists (
          select 1 from collection_plants cp where cp.collection_id = c.id and cp.plant_id = p.id)))`);
}
