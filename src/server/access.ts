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
