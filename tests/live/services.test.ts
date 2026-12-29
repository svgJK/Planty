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

  it.skipIf(!process.env.PLANTNET_API_KEY)("Pl@ntNet recognises a Monstera photo from Wikimedia Commons", async () => {
    const search = await fetch("https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=1"
      + "&gsrsearch=Monstera%20deliciosa%20leaf%20filetype%3Abitmap&prop=imageinfo&iiprop=url&iiurlwidth=800", { headers: agent });
    const pages = Object.values((await search.json()).query.pages) as { title: string; imageinfo: { thumburl: string }[] }[];
    const photo = await fetch(pages[0].imageinfo[0].thumburl, { headers: agent });
    const answer = await askPlantNet(await sharp(Buffer.from(await photo.arrayBuffer())).jpeg().toBuffer());
    expect(answer.status).toBe("ok");
    if (answer.status !== "ok") return;
    const top = answer.results[0];
    note("Plantnet", `ok: ${top.scientificName} ${Math.round(top.score * 100)}% for ${pages[0].title}`);
    expect(answer.results.some((r) => r.scientificName.startsWith("Monstera"))).toBe(true);
  });

  it("says whether the Pl@ntNet key reached this run", () => {
    note("Plantnet key", process.env.PLANTNET_API_KEY ? "present" : "MISSING: add the PLANTNET_API_KEY repository secret");
  });
});
