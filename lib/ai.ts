// Klien Gemini (REST) + retry. Hanya dipakai di server; API key tidak pernah ke browser.

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";
// Model utama dan cadangan. Alias "-latest" bisa kena 503 saat permintaan padat,
// dan seri 2.5 sudah tidak tersedia untuk akun baru (dicek 10 Des 2026).
const DEFAULT_MODEL = "gemini-3.5-flash";
const DEFAULT_FALLBACK_MODEL = "gemini-3.5-flash-lite";
const TIMEOUT_MS = 45_000;

export type AiErrorCode =
  | "NO_API_KEY"
  | "UPSTREAM"
  | "RATE_LIMITED"
  | "BLOCKED"
  | "INVALID_OUTPUT";

export class AiError extends Error {
  constructor(
    public code: AiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "AiError";
  }
}

type GenerateOptions<T> = {
  prompt: string;
  /** `responseSchema` Gemini. */
  responseSchema: object;
  /** Lempar error jika JSON tidak sesuai skema aplikasi (Zod). */
  validate: (raw: unknown) => T;
  /** Jumlah percobaan total. Default 2 (ulangi sekali, sesuai docs/PLANNING.md). */
  attempts?: number;
};

type GeminiResponse = {
  candidates?: {
    finishReason?: string;
    content?: { parts?: { text?: string }[] };
  }[];
  promptFeedback?: { blockReason?: string };
};

async function callGemini(
  prompt: string,
  responseSchema: object,
  model: string,
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new AiError("NO_API_KEY", "GEMINI_API_KEY belum diatur di server.");
  }

  let res: Response;
  try {
    res = await fetch(`${ENDPOINT}/${model}:generateContent`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema,
          temperature: 0.7,
        },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new AiError("UPSTREAM", "Layanan AI tidak merespons. Coba lagi.");
  }

  if (res.status === 429) {
    throw new AiError("RATE_LIMITED", "Kuota layanan AI sedang penuh.");
  }
  if (!res.ok) {
    throw new AiError("UPSTREAM", `Layanan AI mengembalikan status ${res.status}.`);
  }

  const data = (await res.json()) as GeminiResponse;
  if (data.promptFeedback?.blockReason) {
    throw new AiError("BLOCKED", "Permintaan ditolak oleh filter layanan AI.");
  }
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new AiError("INVALID_OUTPUT", "Layanan AI tidak mengembalikan hasil.");
  }
  return text;
}

export async function generateJson<T>({
  prompt,
  responseSchema,
  validate,
  attempts = 2,
}: GenerateOptions<T>): Promise<T> {
  const models = [
    process.env.GEMINI_MODEL || DEFAULT_MODEL,
    process.env.GEMINI_FALLBACK_MODEL || DEFAULT_FALLBACK_MODEL,
  ];
  let modelIdx = 0;
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const text = await callGemini(prompt, responseSchema, models[modelIdx]);
      return validate(JSON.parse(text));
    } catch (err) {
      lastError = err;
      // Model utama sedang padat/tidak merespons: percobaan berikut pakai cadangan.
      if (err instanceof AiError && err.code === "UPSTREAM") {
        modelIdx = Math.min(modelIdx + 1, models.length - 1);
      }
      // Kesalahan konfigurasi / kuota / filter tidak berguna diulang.
      if (
        err instanceof AiError &&
        ["NO_API_KEY", "RATE_LIMITED", "BLOCKED"].includes(err.code)
      ) {
        throw err;
      }
    }
  }
  if (lastError instanceof AiError) throw lastError;
  throw new AiError(
    "INVALID_OUTPUT",
    "Hasil AI tidak sesuai format. Coba buat ulang.",
  );
}
