import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { askPlantNet } from "@/server/identify";
import { getWeather } from "@/server/weather";

/** Shows up on the CI run page. Never pass a key or a request URL here. */
const note = (title: string, message: string) => process.stdout.write(`\n::notice title=${title}::${message}\n`);
const agent = { "User-Agent": "Planty-CI/1.0 (https://github.com/svgJK/Planty)" };

describe("real services", () => {
  it("Open-Meteo answers in the shape we read", async () => {
    const weather = await getWeather(-6.21, 106.85);
    expect(weather).not.toBeNull();
    note("Open-Meteo", `ok: ${weather!.temperatureC} C, ${weather!.humidity}% humidity, ${weather!.rainMm} mm`);
  });

  it.skipIf(!process.env.PLANTNET_API_KEY)("Pl@ntNet recognises a Monstera photo from Wikipedia", async () => {
    const summary = await fetch("https://en.wikipedia.org/api/rest_v1/page/summary/Monstera_deliciosa", { headers: agent });
    expect(summary.status, "Wikipedia page summary").toBe(200);
    const source = ((await summary.json()) as { thumbnail: { source: string } }).thumbnail.source;
    const photo = await fetch(source, { headers: agent });
    expect(photo.status, "Wikimedia photo").toBe(200);
    const answer = await askPlantNet(await sharp(Buffer.from(await photo.arrayBuffer())).jpeg().toBuffer());
    expect(answer.status, `Pl@ntNet HTTP ${"httpStatus" in answer ? answer.httpStatus : "none"}`).toBe("ok");
    if (answer.status !== "ok") return;
    const top = answer.results[0];
    note("Plantnet", `ok: ${top.scientificName} ${Math.round(top.score * 100)}% for ${source.split("/").pop()}`);
    expect(answer.results.some((r) => r.scientificName.startsWith("Monstera"))).toBe(true);
  });

  it("says whether the Pl@ntNet key reached this run", () => {
    note("Plantnet key", process.env.PLANTNET_API_KEY ? "present" : "MISSING: add the PLANTNET_API_KEY repository secret");
  });
});
