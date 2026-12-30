/* Sends due reminders every 15 minutes. Run beside the web server: pnpm worker. */
import "dotenv/config";
import { runReminders } from "@/server/notify";

const EVERY_MS = 15 * 60_000;

async function tick() {
  try { await runReminders(); } catch (error) { console.error("Reminder run failed", error); }
  if (process.argv.includes("--once")) process.exit(0);
  setTimeout(tick, EVERY_MS);
}
void tick();
