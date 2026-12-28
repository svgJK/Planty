import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { seedSpecies } from "../src/db/seed-species";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

const pool = new Pool({ connectionString: url });
try {
  const db = drizzle(pool);
  await migrate(db, { migrationsFolder: "drizzle" });
  console.log("Migrations applied.");
  console.log(`Plant catalogue: ${await seedSpecies(db)} species.`);
} finally {
  await pool.end();
}
