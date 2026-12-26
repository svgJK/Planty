import { getAuthTables } from "better-auth/db";
import { getTableColumns } from "drizzle-orm";
import { Pool, type PoolClient } from "pg";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
let db: PoolClient;

/* Every test runs in a transaction that is rolled back. */
beforeEach(async () => {
  db = await pool.connect();
  await db.query("begin");
  await db.query(`insert into "user"(id,name,email) values ('ana','Ana','ana@test.local'),('ben','Ben','ben@test.local')`);
});
afterEach(async () => {
  await db.query("rollback");
  db.release();
});
afterAll(() => pool.end());

const one = async (sql: string, params: unknown[] = []) => (await db.query(sql, params)).rows[0];
const addPlant = async (owner = "ana") =>
  (await one(`insert into plants(owner_id,nickname) values ($1,'Fern') returning id`, [owner])).id as string;
const addRoom = async (owner = "ana") =>
  (await one(`insert into locations(user_id,name) values ($1,'Kitchen') returning id`, [owner])).id as string;

describe("ownership rules", () => {
  it("refuses a plant placed in someone else's room", async () => {
    const room = await addRoom("ben");
    await expect(db.query(`insert into plants(owner_id,nickname,location_id) values ('ana','Fern',$1)`, [room]))
      .rejects.toThrow(/plants_location_same_owner_fk/);
  });
  it("keeps the plant when its room is deleted", async () => {
    const room = await addRoom();
    const plant = await addPlant();
    await db.query(`update plants set location_id=$1 where id=$2`, [room, plant]);
    await db.query(`delete from locations where id=$1`, [room]);
    expect(await one(`select owner_id, location_id from plants where id=$1`, [plant])).toEqual({ owner_id: "ana", location_id: null });
  });
  it("refuses sharing a plant through someone else's collection", async () => {
    const plant = await addPlant("ana");
    const { id } = await one(`insert into collections(owner_id,name) values ('ben','Mine') returning id`);
    await expect(db.query(`insert into collection_plants(collection_id,plant_id,owner_id) values ($1,$2,'ben')`, [id, plant]))
      .rejects.toThrow(/foreign key/);
  });
  it("removes a plant's schedules and tasks with the plant", async () => {
    const plant = await addPlant();
    const { id } = await one(`insert into care_schedules(plant_id,type,next_due_on) values ($1,'water','2027-01-01') returning id`, [plant]);
    await db.query(`insert into care_tasks(schedule_id,plant_id,type,title,due_on) values ($1,$2,'water','Water','2027-01-01')`, [id, plant]);
    await db.query(`delete from plants where id=$1`, [plant]);
    expect((await one(`select count(*)::int as n from care_tasks`)).n).toBe(0);
  });
});

describe("data rules", () => {
  it("stores lux only for real sensor readings", async () => {
    const room = await addRoom();
    await expect(db.query(`insert into light_readings(location_id,user_id,source,lux,level) values ($1,'ana','camera_estimate',800,'medium')`, [room]))
      .rejects.toThrow(/lux_only_from_sensor/);
  });
  it("cannot generate the same task twice", async () => {
    const plant = await addPlant();
    const { id } = await one(`insert into care_schedules(plant_id,type,next_due_on) values ($1,'water','2027-01-01') returning id`, [plant]);
    const insert = () => db.query(`insert into care_tasks(schedule_id,plant_id,type,title,due_on) values ($1,$2,'water','Water','2027-01-01')`, [id, plant]);
    await insert();
    await expect(insert()).rejects.toThrow(/task_once_per_due_date/);
  });
  it("refuses following yourself", async () => {
    await expect(db.query(`insert into follows(follower_id,followee_id) values ('ana','ana')`)).rejects.toThrow(/no_self_follow/);
  });
});

describe("auth tables", () => {
  it("have every field Better Auth expects", () => {
    const tables = { user: schema.user, session: schema.session, account: schema.account, verification: schema.verification };
    const expected = getAuthTables({ emailAndPassword: { enabled: true } });
    for (const [name, table] of Object.entries(tables)) {
      const fields = Object.entries(expected[name].fields).map(([key, f]) => f.fieldName ?? key);
      expect(Object.keys(getTableColumns(table)), name).toEqual(expect.arrayContaining(fields));
    }
  });
});
