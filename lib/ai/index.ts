// Lapisan provider AI. Hanya dipakai di server; API key tidak pernah ke browser.
//
// Rantai fallback dibentuk dari pengaturan yang diisi admin di panel (tabel ai_pengaturan), dengan env sebagai
// cadangan bila isian panel kosong (lihat lib/ai-pengaturan.ts). Penyedia: claude, gemini, openai, compat
// (server ala OpenAI seperti 9Router/OpenRouter). Urutan dan on/off diatur di panel; tanpa panel, urutan dari
// env AI_PROVIDER_ORDER (default "gemini,compat").

import { getKonfigAi, penyediaSiap, type KonfigAi } from "@/lib/ai-pengaturan";
import type { Penyedia } from "@/lib/ai-pengaturan-schemas";
import { claudeConnection } from "./anthropic";
import { geminiConnections } from "./gemini";
import { openAiCompatibleConnection } from "./openai-compatible";
import { AiError, type Connection } from "./types";

export { AiError } from "./types";
export type { AiErrorCode, Connection } from "./types";

/** Total untuk seluruh rantai; harus di bawah `maxDuration` route (60 dtk). */
const TOTAL_BUDGET_MS = 55_000;
/** Sisa waktu minimum agar percobaan berikutnya masih layak dicoba. */
const MIN_REMAINING_MS = 3_000;

/**
 * Sisa anggaran waktu rantai AI bila route sudah berjalan sejak `mulai`. Gerbang kuota (cek login, hak, batas
 * pemakaian) ikut memakan waktu dan batas Vercel dihitung dari awal permintaan, jadi anggaran dihitung dari sana,
 * bukan dari saat panggilan AI dimulai. Selalu ada sedikit sisa agar ada waktu menjawab dengan pesan yang jelas.
 */
export const anggaranDari = (mulai: number) => Math.max(5_000, TOTAL_BUDGET_MS - (Date.now() - mulai));

/** Koneksi satu penyedia dari konfigurasi (tanpa memeriksa aktif/tidaknya). */
export function koneksiPenyedia(p: Penyedia, k: KonfigAi): Connection[] {
  switch (p) {
    case "claude":
      return [claudeConnection({ apiKey: k.claude.key, model: k.claude.model, usaha: k.claude.usaha })];
    case "gemini":
      return geminiConnections({ apiKey: k.gemini.key, baseUrl: k.gemini.baseUrl, model: k.gemini.model, modelCadangan: k.gemini.modelCadangan, berpikir: k.gemini.berpikir });
    case "openai":
      return [
        openAiCompatibleConnection({
          awalan: "openai",
          baseUrl: k.openai.baseUrl,
          apiKey: k.openai.key,
          model: k.openai.model,
          nama: "OpenAI",
          jsonMode: "schema",
          temperature: null,
          perSoalMs: 2_000,
        }),
      ];
    case "compat":
      return [
        openAiCompatibleConnection({
          awalan: "compat",
          baseUrl: k.compat.baseUrl,
          apiKey: k.compat.key,
          model: k.compat.model,
          nama: k.compat.nama,
          jsonMode: k.compat.modeJson,
          temperature: k.compat.temperature,
          perSoalMs: k.compat.perSoalMs,
        }),
      ];
  }
}

/** Rantai koneksi yang dicoba, berurutan: hanya penyedia yang aktif dan isiannya lengkap. */
export async function getConnections(): Promise<Connection[]> {
  const k = await getKonfigAi();
  return k.urutan.filter((p) => penyediaSiap(k, p)).flatMap((p) => koneksiPenyedia(p, k));
}

/** Ringkasan rantai tanpa rahasia (bahan panel admin / halaman status). */
export async function describeConnections() {
  return (await getConnections()).map(({ id, label }) => ({ id, label }));
}

/** Koneksi pertama di rantai adalah Gemini (cepat). Model lain bisa jauh lebih lambat, jadi dokumen besar perlu dipecah lebih halus. */
export async function koneksiUtamaCepat(): Promise<boolean> {
  return (await getConnections())[0]?.id.startsWith("gemini:") ?? false;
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
  const chain = await getConnections();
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
