/* One request to Google's Gemini API that must answer in JSON.
   Never log the request or the key. */

type Config = { GEMINI_API_KEY?: string; GEMINI_API_URL?: string; GEMINI_MODEL?: string };

export const DEFAULT_MODEL = "gemini-3.8-flash";
/** Asked when the first model is out of capacity or quota. */
export const FALLBACK_MODEL = "gemini-3.5-flash-lite";

export type GeminiAnswer =
  | { status: "ok"; data: unknown }
  | { status: "unavailable" }
  | { status: "busy" | "failed"; httpStatus?: number };

export async function askGemini(
  request: { system: string; text: string; images: Buffer[]; schema: object },
  fetcher: typeof fetch = fetch,
  config: Config = process.env as Config,
): Promise<GeminiAnswer> {
  if (!config.GEMINI_API_KEY) return { status: "unavailable" };
  const first = await ask(config.GEMINI_MODEL || DEFAULT_MODEL, request, fetcher, config);
  return first.status === "busy" ? ask(FALLBACK_MODEL, request, fetcher, config) : first;
}

async function ask(model: string, request: Parameters<typeof askGemini>[0], fetcher: typeof fetch, config: Config): Promise<GeminiAnswer> {
  try {
    const response = await fetcher(`${config.GEMINI_API_URL || "https://generativelanguage.googleapis.com"}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": config.GEMINI_API_KEY! },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: request.system }] },
        contents: [{ role: "user", parts: [
          ...request.images.map((image) => ({ inlineData: { mimeType: "image/jpeg", data: image.toString("base64") } })),
          { text: request.text },
        ] }],
        generationConfig: { responseMimeType: "application/json", responseJsonSchema: request.schema },
      }),
      signal: AbortSignal.timeout(60_000),
    });
    if (!response.ok) {
      console.error(`Gemini request failed with status ${response.status}`);
      return { status: response.status === 429 || response.status === 503 ? "busy" : "failed", httpStatus: response.status };
    }
    const body = await response.json() as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
    const text = (body.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? "").join("");
    return { status: "ok", data: JSON.parse(text) };
  } catch {
    console.error("Gemini request could not be completed");
    return { status: "failed" };
  }
}
