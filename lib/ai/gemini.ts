import { AiError, type Connection } from "./types";

const DEFAULT_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";
// Alias "-latest" bisa kena 503 saat padat, dan seri 2.5 sudah tidak tersedia
// untuk akun baru (dicek 10 Des 2026).
const DEFAULT_MODEL = "gemini-3.5-flash";
const DEFAULT_FALLBACK_MODEL = "gemini-3.5-flash-lite";

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
  promptFeedback?: { blockReason?: string };
};

/** Gemini memakai subset OpenAPI dengan tipe huruf besar (OBJECT, STRING, …). */
function toGeminiSchema(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(toGeminiSchema);
  if (node && typeof node === "object") {
    return Object.fromEntries(
      Object.entries(node).map(([k, v]) => [
        k,
        k === "type" && typeof v === "string" ? v.toUpperCase() : toGeminiSchema(v),
      ]),
    );
  }
  return node;
}

function geminiConnection(model: string, env: NodeJS.ProcessEnv): Connection | null {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) return null;
  const baseUrl = (env.GEMINI_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");
  // Tanpa ini 3.5-flash "berpikir" ±5.000 token dulu (≈ +20 dtk) untuk tugas
  // yang tidak butuh penalaran panjang. Diukur 10 Des 2026. "none" = nonaktif.
  const thinking = env.GEMINI_THINKING_LEVEL ?? "low";

  return {
    id: `gemini:${model}`,
    label: `Gemini · ${model}`,
    // ±1 dtk per soal di Flash (diukur 10 Des 2026) + ruang untuk antrean.
    timeoutMs: (size) => 10_000 + size * 1_200,
    async call({ prompt, schema, signal }) {
      let res: Response;
      try {
        res = await fetch(`${baseUrl}/models/${model}:generateContent`, {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              responseSchema: toGeminiSchema(schema),
              temperature: 0.7,
              ...(thinking !== "none" && thinking !== ""
                ? { thinkingConfig: { thinkingLevel: thinking } }
                : {}),
            },
          }),
          signal,
        });
      } catch {
        throw new AiError("UPSTREAM", signal.aborted ? "Layanan AI terlalu lama merespons." : "Layanan AI tidak merespons. Coba lagi.");
      }

      if (res.status === 429) {
        throw new AiError("RATE_LIMITED", "Kuota layanan AI sedang penuh.");
      }
      if (!res.ok) {
        throw new AiError("UPSTREAM", `Layanan AI mengembalikan status ${res.status}.`, (await res.text().catch(() => "")).replace(/\s+/g, " ").slice(0, 300));
      }
      const data = (await res.json().catch(() => null)) as GeminiResponse | null;
      if (data?.promptFeedback?.blockReason) {
        throw new AiError("BLOCKED", "Permintaan ditolak oleh filter layanan AI.");
      }
      const text = data?.candidates?.[0]?.content?.parts?.find((p) => p.text)?.text;
      if (!text) {
        throw new AiError("INVALID_OUTPUT", "Layanan AI tidak mengembalikan hasil.");
      }
      return text;
    },
  };
}

/** Model utama + model cadangan (kuota dan beban dihitung terpisah per model). */
export function geminiConnections(env: NodeJS.ProcessEnv): Connection[] {
  const models = [
    env.GEMINI_MODEL || DEFAULT_MODEL,
    env.GEMINI_FALLBACK_MODEL || DEFAULT_FALLBACK_MODEL,
  ];
  return [...new Set(models)]
    .map((m) => geminiConnection(m, env))
    .filter((c): c is Connection => c !== null);
}
