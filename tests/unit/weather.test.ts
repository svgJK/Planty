import { describe, expect, it, vi } from "vitest";
import { getWeather } from "@/server/weather";

const reply = { current: { temperature_2m: 27.4, relative_humidity_2m: 81 }, daily: { precipitation_sum: [6.5, 2] } };
const ok = () => vi.fn(async () => new Response(JSON.stringify(reply)));

describe("weather", () => {
  it("reads temperature, humidity and two days of rain, and asks once per hour", async () => {
    const fetcher = ok();
    expect(await getWeather(-6.21, 106.85, fetcher)).toEqual({ temperatureC: 27.4, humidity: 81, rainMm: 8.5 });
    await getWeather(-6.21, 106.85, fetcher);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("answers nothing, rather than guessing, when there is no location or the service fails", async () => {
    const fetcher = ok();
    expect(await getWeather(null, null, fetcher)).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
    expect(await getWeather(1, 1, vi.fn(async () => new Response("no", { status: 500 })))).toBeNull();
    expect(await getWeather(2, 2, vi.fn(async () => { throw new Error("offline"); }))).toBeNull();
    expect(await getWeather(3, 3, vi.fn(async () => new Response("{}")))).toBeNull();
  });
});
