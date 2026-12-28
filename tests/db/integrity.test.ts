import { Pool, type PoolClient } from "pg";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
let db: PoolClient;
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
const plant = async (owner = "ana") =>
  (await one(`insert into plants(owner_id,nickname) values ($1,'Fern') returning id`, [owner])).id as string;
const schedule = async (plantId: string) =>
  (await one(`insert into care_schedules(plant_id,type,next_due_on) values ($1,'water','2027-01-04') returning id`, [plantId])).id as string;
const task = async (scheduleId: string, plantId: string, due = "2027-01-04", status = "pending") =>
  (await one(`insert into care_tasks(schedule_id,plant_id,type,title,due_on,status) values ($1,$2,'water','Water',$3,$4) returning id`,
    [scheduleId, plantId, due, status])).id as string;

describe("care records cannot cross plants", () => {
  it("refuses a task that points at another plant's schedule", async () => {
    const hers = await plant("ana"), his = await plant("ben");
    await expect(task(await schedule(his), hers)).rejects.toThrow(/foreign key/);
  });
  it("refuses a completion that points at another plant's task", async () => {
    const hers = await plant("ana"), his = await plant("ben");
    const hisTask = await task(await schedule(his), his);
    await expect(db.query(`insert into task_completions(task_id,plant_id,type) values ($1,$2,'water')`, [hisTask, hers]))
      .rejects.toThrow(/foreign key/);
  });
});

describe("recurring tasks", () => {
  it("keeps at most one pending task per schedule", async () => {
    const p = await plant();
    const s = await schedule(p);
    await task(s, p, "2027-01-04");
    await expect(task(s, p, "2027-01-07")).rejects.toThrow(/one_pending_task_per_schedule/);
  });
  it("can schedule the next task on the old due date after an early completion", async () => {
    // Due 4 Jan, watered early on 1 Jan, 3-day interval: the next one is 4 Jan again.
    const p = await plant();
    const s = await schedule(p);
    await task(s, p, "2027-01-04", "done");
    await expect(task(s, p, "2027-01-04")).resolves.toBeTruthy();
  });
});

describe("indexes", () => {
  it("every foreign key has an index that starts with its columns", async () => {
    const { rows } = await db.query(`
      select c.conrelid::regclass::text || ' (' || c.conname || ')' as fk
      from pg_constraint c
      where c.contype = 'f' and c.connamespace = 'public'::regnamespace
        and not exists (
          select 1 from pg_index i
          where i.indrelid = c.conrelid and i.indpred is null
            and (i.indkey::int2[])[0:cardinality(c.conkey)-1] @> c.conkey
        )
      order by 1`);
    expect(rows.map((r) => r.fk)).toEqual([]);
  });
});

const image = async (by: string) =>
  (await one(`insert into images(uploaded_by,storage_key,mime,bytes) values ($1,gen_random_uuid()::text,'image/webp',10) returning id`, [by])).id as string;
const photo = async (plantId: string, by = "ana") =>
  (await one(`insert into plant_photos(plant_id,image_id) values ($1,$2) returning id`, [plantId, await image(by)])).id as string;
const post = async (author: string) =>
  (await one(`insert into posts(author_id,body) values ($1,'Hello') returning id`, [author])).id as string;

describe("pictures cannot be borrowed", () => {
  // These rules are normally checked at commit; check them per statement here.
  beforeEach(async () => { await db.query("set constraints all immediate"); });

  it("refuses a journal entry showing another plant's photo", async () => {
    const hers = await plant("ana"), his = await plant("ben");
    await expect(db.query(`insert into journal_entries(plant_id,kind,photo_id,occurred_on) values ($1,'note',$2,'2027-01-01')`,
      [hers, await photo(his, "ben")])).rejects.toThrow(/journal_photo_same_plant_fk/);
  });
  it("refuses publishing someone else's image in a post", async () => {
    await expect(db.query(`insert into post_photos(post_id,image_id,author_id) values ($1,$2,'ana')`, [await post("ana"), await image("ben")]))
      .rejects.toThrow(/post_photos_own_image_fk/);
  });
  it("refuses identifying from someone else's image", async () => {
    await expect(db.query(`insert into identifications(user_id,image_id,provider,results) values ('ana',$1,'plantnet','[]')`, [await image("ben")]))
      .rejects.toThrow(/identifications_own_image_fk/);
  });
});

describe("sharing safety", () => {
  it("never makes a share-everything collection public", async () => {
    await expect(db.query(`insert into collections(owner_id,name,includes_all_plants,is_public) values ('ana','All',true,true)`))
      .rejects.toThrow(/public_is_hand_picked/);
  });
  it("allows one open invitation per address, whatever the capitals", async () => {
    const { id } = await one(`insert into collections(owner_id,name) values ('ana','Home') returning id`);
    const invite = (email: string, token: string) => db.query(
      `insert into invitations(collection_id,email,role,token_hash,expires_at) values ($1,$2,'viewer',$3,now() + interval '1 day')`, [id, email, token]);
    await invite("ben@test.local", "a");
    await expect(invite("BEN@test.local", "b")).rejects.toThrow(/one_open_invitation/);
  });
});

describe("deleting things", () => {
  it("keeps care history when a task is removed", async () => {
    const p = await plant();
    const s = await schedule(p);
    const t = await task(s, p, "2027-01-04", "done");
    await db.query(`insert into task_completions(task_id,plant_id,type) values ($1,$2,'water')`, [t, p]);
    await db.query(`delete from care_schedules where id=$1`, [s]);
    expect(await one(`select task_id, plant_id from task_completions where plant_id=$1`, [p])).toEqual({ task_id: null, plant_id: p });
  });
  it("removes a whole account without touching anyone else's records", async () => {
    // Ana has a bit of everything, and Ben has helped with her plant.
    const hers = await plant("ana"), his = await plant("ben");
    const s = await schedule(hers);
    const t = await task(s, hers);
    await db.query(`insert into task_completions(task_id,plant_id,type,completed_by) values ($1,$2,'water','ben')`, [t, hers]);
    const herPhoto = await photo(hers, "ana");
    await photo(hers, "ben");
    await photo(his, "ana"); // Ana helped with Ben's plant.
    await db.query(`insert into journal_entries(plant_id,author_id,kind,photo_id,occurred_on) values ($1,'ben','note',$2,'2027-01-01')`, [hers, herPhoto]);
    await db.query(`insert into post_photos(post_id,image_id,author_id) values ($1,$2,'ana')`, [await post("ana"), await image("ana")]);
    await db.query(`insert into identifications(user_id,image_id,provider,results) values ('ana',$1,'plantnet','[]')`, [await image("ana")]);
    const d = (await one(`insert into diagnoses(user_id,plant_id,symptoms,provider) values ('ana',$1,'yellow','rules') returning id`, [hers])).id;
    await db.query(`insert into diagnosis_images(diagnosis_id,image_id,user_id) values ($1,$2,'ana')`, [d, await image("ana")]);
    const c = (await one(`insert into collections(owner_id,name) values ('ana','Home') returning id`)).id;
    await db.query(`insert into collection_plants(collection_id,plant_id,owner_id) values ($1,$2,'ana')`, [c, hers]);
    await db.query(`insert into collection_members(collection_id,user_id,role) values ($1,'ben','editor')`, [c]);

    await db.query(`delete from "user" where id='ana'`);
    await db.query("set constraints all immediate");

    expect(await one(`select count(*)::int as n from plants where owner_id in ('ana','ben')`)).toEqual({ n: 1 });
    expect(await one(`select count(*)::int as n from plant_photos where plant_id=$1`, [his])).toEqual({ n: 1 });
    expect(await one(`select count(*)::int as n from posts where author_id in ('ana','ben')`)).toEqual({ n: 0 });
    expect(await one(`select count(*)::int as n from "user" where id='ben'`)).toEqual({ n: 1 });
  });
});
