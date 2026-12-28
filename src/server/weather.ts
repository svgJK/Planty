import { z } from "zod";

/* Weather by Open-Meteo.com. No key; free for non-commercial use only,
   so a commercial deployment sets WEATHER_ENABLED=off or buys their plan. */

export type Weather = { temperatureC: number; humidity: number; /** Yesterday and today. */ rainMm: number };

const reply = z.object({
  current: z.object({ temperature_2m: z.number(), relative_humidity_2m: z.number() }),
  daily: z.object({ precipitation_sum: z.array(z.number().nullable()) }),
});
const cache = new Map<string, { at: number; value: Weather }>();

/** Null when there is no location or the service is off or failing; care then works without weather. */
export async function getWeather(latitude: number | null, longitude: number | null, fetcher: typeof fetch = fetch): Promise<Weather | null> {
  if (latitude === null || longitude === null || process.env.WEATHER_ENABLED === "off") return null;
  const key = `${latitude.toFixed(2)},${longitude.toFixed(2)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 3_600_000) return hit.value;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude.toFixed(2)}&longitude=${longitude.toFixed(2)}`
    + "&current=temperature_2m,relative_humidity_2m&daily=precipitation_sum&past_days=1&forecast_days=1&timezone=auto";
  try {
    const response = await fetcher(url, { signal: AbortSignal.timeout(4000) });
    if (!response.ok) return null;
    const data = reply.parse(await response.json());
    const value = {
      temperatureC: data.current.temperature_2m,
      humidity: data.current.relative_humidity_2m,
      rainMm: data.daily.precipitation_sum.reduce<number>((total, mm) => total + (mm ?? 0), 0),
    };
    cache.set(key, { at: Date.now(), value });
    return value;
  } catch {
    return null;
  }
}
