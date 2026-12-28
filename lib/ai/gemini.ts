import { AiError, type Connection } from "./types";

export type KonfigGemini = {
  apiKey: string;
  baseUrl: string;
  model: string;
  modelCadangan: string;
  /** "none" atau kosong = tanpa thinkingConfig. */
  berpikir: string;
};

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

function geminiConnection(model: string, c: KonfigGemini): Connection {
  // Tanpa thinkingLevel "low", 3.5-flash "berpikir" ±5.000 token dulu (≈ +20 dtk) untuk tugas
  // yang tidak butuh penalaran panjang. Diukur 10 Des 2026. "none" = nonaktif.
  const thinking = c.berpikir;

  return {
    id: `gemini:${model}`,
    label: `Gemini · ${model}`,
    // ±1 dtk per soal di Flash (diukur 10 Des 2026) + ruang untuk antrean.
    timeoutMs: (size) => 10_000 + size * 1_200,
    async call({ prompt, schema, signal }) {
      let res: Response;
      try {
        res = await fetch(`${c.baseUrl}/models/${model}:generateContent`, {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": c.apiKey },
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
export function geminiConnections(c: KonfigGemini): Connection[] {
  return [...new Set([c.model, c.modelCadangan].filter(Boolean))].map((m) => geminiConnection(m, c));
}
