// Lapisan provider AI. Hanya dipakai di server; API key tidak pernah ke browser.
//
// Rantai fallback dibentuk dari env (nanti bisa diganti dari panel admin tanpa
// mengubah pemanggil): AI_PROVIDER_ORDER="gemini,compat" (default).
//   gemini → GEMINI_API_KEY, GEMINI_MODEL, GEMINI_FALLBACK_MODEL
//   compat → AI_COMPAT_BASE_URL, AI_COMPAT_API_KEY, AI_COMPAT_MODEL

import { geminiConnections } from "./gemini";
import { openAiCompatibleConnection } from "./openai-compatible";
import { AiError, type Connection } from "./types";

export { AiError } from "./types";
export type { AiErrorCode, Connection } from "./types";

/** Total untuk seluruh rantai; harus di bawah `maxDuration` route (60 dtk). */
const TOTAL_BUDGET_MS = 55_000;
/** Sisa waktu minimum agar percobaan berikutnya masih layak dicoba. */
const MIN_REMAINING_MS = 3_000;

export function getConnections(env: NodeJS.ProcessEnv = process.env): Connection[] {
  const order = (env.AI_PROVIDER_ORDER || "gemini,compat")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const chain: Connection[] = [];
  for (const kind of order) {
    if (kind === "gemini") chain.push(...geminiConnections(env));
    else if (kind === "compat") {
      const c = openAiCompatibleConnection(env);
      if (c) chain.push(c);
    }
  }
  return chain;
}

/** Ringkasan rantai tanpa rahasia (bahan panel admin / halaman status). */
export function describeConnections(env: NodeJS.ProcessEnv = process.env) {
  return getConnections(env).map(({ id, label }) => ({ id, label }));
}

/** Koneksi pertama di rantai adalah Gemini (cepat). Model lain bisa jauh lebih lambat, jadi dokumen besar perlu dipecah lebih halus. */
export function koneksiUtamaCepat(env: NodeJS.ProcessEnv = process.env): boolean {
  return getConnections(env)[0]?.id.startsWith("gemini:") ?? false;
}

/** Model kadang membungkus JSON dengan pagar kode ```json. */
function parseJson(text: string): unknown {
  const fenced = text.trim().match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return JSON.parse(fenced ? fenced[1] : text);
}

function toAiError(err: unknown): AiError {
  if (err instanceof AiError) return err;
  if (err instanceof DOMException && err.name === "TimeoutError") {
    return new AiError("UPSTREAM", "Layanan AI terlalu lama merespons.");
  }
  // JSON rusak atau tidak lolos validasi Zod. Rinciannya hanya untuk log.
  const issues = (err as { issues?: { path: (string | number)[]; message: string }[] } | null)?.issues;
  const rinci = Array.isArray(issues)
    ? issues.slice(0, 3).map((i) => `${i.path.join(".") || "(akar)"}: ${i.message}`).join("; ")
    : err instanceof Error
      ? err.message
      : "";
  return new AiError("INVALID_OUTPUT", "Hasil AI tidak sesuai format. Coba buat ulang.", rinci.slice(0, 300));
}

type GenerateOptions<T> = {
  prompt: string;
  /** JSON Schema standar (tipe huruf kecil). */
  responseSchema: object;
  /** Lempar error jika JSON tidak sesuai skema aplikasi (Zod). */
  validate: (raw: unknown) => T;
  /** Jumlah soal yang diminta; tiap koneksi menghitung batas waktunya dari ini. */
  size: number;
  /** Batas total waktu panggilan ini (ms). Bawaan: seluruh anggaran route. */
  budgetMs?: number;
};

/**
 * Coba tiap koneksi berurutan. Hasil rusak diulang sekali di koneksi yang
 * sama; gangguan (503, kuota 429, timeout, diblokir) langsung pindah ke
 * koneksi berikutnya, selama sisa waktu total masih cukup. Catatan: jika sebuah
 * koneksi hang sampai timeout, koneksi di belakangnya hanya kebagian sisa waktu.
 */
export async function generateJson<T>({
  prompt,
  responseSchema,
  validate,
  size,
  budgetMs = TOTAL_BUDGET_MS,
}: GenerateOptions<T>): Promise<T> {
  const chain = getConnections();
  if (chain.length === 0) {
    throw new AiError("NO_API_KEY", "Belum ada koneksi AI yang dikonfigurasi di server.");
  }

  const deadline = Date.now() + Math.min(budgetMs, TOTAL_BUDGET_MS);
  let lastError: AiError | null = null;
  const mulai = Date.now();

  for (const conn of chain) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const remaining = deadline - Date.now();
      if (remaining < MIN_REMAINING_MS) {
        throw lastError ?? new AiError("UPSTREAM", "Layanan AI terlalu lama merespons.");
      }
      try {
        const text = await conn.call({
          prompt,
          schema: responseSchema,
          signal: AbortSignal.timeout(Math.min(conn.timeoutMs(size), remaining)),
        });
        return validate(parseJson(text));
      } catch (err) {
        const e = toAiError(err);
        lastError = e;
        console.warn(`[ai] ${conn.label}: ${e.code} · ${e.message}${e.detail ? ` [${e.detail}]` : ""} · ${Math.round((Date.now() - mulai) / 1000)} dtk${attempt ? " (ulang)" : ""}`);
        if (e.code !== "INVALID_OUTPUT") break; // gangguan: langsung koneksi berikutnya
      }
    }
  }
  throw lastError ?? new AiError("UPSTREAM", "Layanan AI tidak tersedia.");
}
