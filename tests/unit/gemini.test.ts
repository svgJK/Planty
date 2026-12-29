import { describe, expect, it, vi } from "vitest";
import { askGemini } from "@/server/gemini";

const request = { system: "You help with plants.", text: "Yellow leaves", images: [Buffer.from("jpeg")], schema: { type: "object" } };
const reply = (text: string, status = 200) =>
  vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status }));

describe("askGemini", () => {
  it("says it is unavailable, and sends nothing, without a key", async () => {
    const fetcher = reply("{}");
    expect(await askGemini(request, fetcher, {})).toEqual({ status: "unavailable" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("sends the key in a header, never in the address, with the photo and schema", async () => {
    const fetcher = reply('{"ok":true}');
    expect(await askGemini(request, fetcher, { GEMINI_API_KEY: "k-secret" })).toEqual({ status: "ok", data: { ok: true } });
    const [url, init] = fetcher.mock.calls[0];
    expect(String(url)).not.toContain("k-secret");
    expect(new Headers(init!.headers).get("x-goog-api-key")).toBe("k-secret");
    const body = JSON.parse(init!.body as string);
    expect(body.contents[0].parts[0].inlineData).toEqual({ mimeType: "image/jpeg", data: Buffer.from("jpeg").toString("base64") });
    expect(body.generationConfig).toEqual({ responseMimeType: "application/json", responseJsonSchema: { type: "object" } });
  });

  it.each([[429, "busy"], [503, "busy"], [400, "failed"], [403, "failed"]])("reports a %i as %s", async (code, status) => {
    expect(await askGemini(request, reply("{}", code), { GEMINI_API_KEY: "k" })).toEqual({ status, httpStatus: code });
  });

  it("fails cleanly on an answer that is not JSON", async () => {
    expect(await askGemini(request, reply("sorry"), { GEMINI_API_KEY: "k" })).toEqual({ status: "failed" });
  });

  it("tries the lighter model once when the first is overloaded", async () => {
    const fetcher = reply('{"ok":true}');
    fetcher.mockResolvedValueOnce(new Response("", { status: 503 }));
    expect(await askGemini(request, fetcher, { GEMINI_API_KEY: "k" })).toEqual({ status: "ok", data: { ok: true } });
    expect(fetcher.mock.calls.map(([url]) => String(url).split("/models/")[1])).toEqual([
      "gemini-3.8-flash:generateContent", "gemini-3.5-flash-lite:generateContent",
    ]);
  });
});
