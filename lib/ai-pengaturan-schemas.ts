import { z } from "zod";

// Pengaturan koneksi AI yang dipakai panel admin dan server. Tanpa kode server-only.

export const PENYEDIA = ["claude", "gemini", "openai", "compat"] as const;
export type Penyedia = (typeof PENYEDIA)[number];
export const NAMA_PENYEDIA: Record<Penyedia, string> = {
  claude: "Claude",
  gemini: "Gemini",
  openai: "OpenAI",
  compat: "OpenAI-compatible",
};

/** Model Claude yang ditawarkan di panel (nama lain boleh ditulis sendiri). */
export const MODEL_CLAUDE = ["claude-haiku-5-5", "claude-sonnet-5-5", "claude-opus-5-5", "claude-fable-5-2"] as const;
export const USAHA_CLAUDE = ["low", "medium", "high"] as const;
export const BERPIKIR_GEMINI = ["none", "low", "medium", "high"] as const;
export const MODE_JSON_COMPAT = ["object", "none"] as const;

/** Bawaan kode bila panel dan env kosong. */
export const BAWAAN_AI = {
  claude: { model: "claude-sonnet-5-5", usaha: "low" as (typeof USAHA_CLAUDE)[number] },
  gemini: { model: "gemini-3.5-flash", modelCadangan: "gemini-3.5-flash-lite", berpikir: "low" as (typeof BERPIKIR_GEMINI)[number] },
  openai: { url: "https://api.openai.com/v1" },
  compat: { nama: "Kompatibel OpenAI", modeJson: "object" as (typeof MODE_JSON_COMPAT)[number], temperature: "0.7", detikPerSoal: 2 },
} as const;

export type IsianClaude = { aktif: boolean; model: string; usaha: "" | (typeof USAHA_CLAUDE)[number] };
export type IsianGemini = { aktif: boolean; model: string; modelCadangan: string; berpikir: "" | (typeof BERPIKIR_GEMINI)[number] };
export type IsianOpenai = { aktif: boolean; model: string };
export type IsianCompat = {
  aktif: boolean;
  nama: string;
  url: string;
  model: string;
  modeJson: "" | (typeof MODE_JSON_COMPAT)[number];
  temperature: string;
  detikPerSoal: number;
};

/** Status satu penyedia untuk panel (tanpa kunci utuh). */
export type StatusPenyedia = {
  /** Kunci tersedia dari panel, env, atau tidak ada. */
  kunci: "panel" | "env" | "kosong";
  kunciAkhir: string;
  /** Aktif, kunci ada, dan isian wajib lengkap: akan dicoba saat membuat dokumen. */
  siap: boolean;
  /** Nilai bawaan (dari env atau kode) yang dipakai bila isian panel kosong. */
  bawaan: Record<string, string>;
};

export type StatusAi = {
  /** false = tabel ai_pengaturan belum ada (SQL belum dijalankan). */
  tabelSiap: boolean;
  urutan: Penyedia[];
  urutanDiatur: boolean;
  claude: IsianClaude & StatusPenyedia;
  gemini: IsianGemini & StatusPenyedia;
  openai: IsianOpenai & StatusPenyedia;
  compat: IsianCompat & StatusPenyedia;
};

export type HasilUjiAi = { ok: boolean; pesan: string; detik: number };

// ---- Validasi simpan -------------------------------------------------------------

const kunci = z.string().max(300, "Kunci terlalu panjang").regex(/^\S*$/, "Kunci tidak boleh memuat spasi");
const namaModel = z.string().trim().max(100, "Nama model terlalu panjang").regex(/^[\w.\-:/]*$/, "Nama model hanya boleh huruf, angka, titik, minus, titik dua, dan garis miring");
const bagianKunci = { kunci, hapusKunci: z.boolean().default(false) };

export const aiSimpanSchema = z.object({
  urutan: z
    .array(z.enum(PENYEDIA))
    .length(PENYEDIA.length, "Urutan harus memuat keempat penyedia")
    .refine((u) => new Set(u).size === u.length, "Urutan tidak boleh ada yang ganda"),
  claude: z.object({ aktif: z.boolean(), model: namaModel, usaha: z.enum(["", ...USAHA_CLAUDE]), ...bagianKunci }),
  gemini: z.object({
    aktif: z.boolean(),
    model: namaModel,
    modelCadangan: namaModel,
    berpikir: z.enum(["", ...BERPIKIR_GEMINI]),
    ...bagianKunci,
  }),
  openai: z.object({ aktif: z.boolean(), model: namaModel, ...bagianKunci }),
  compat: z.object({
    aktif: z.boolean(),
    nama: z.string().trim().max(60, "Nama tampilan maksimal 60 huruf"),
    url: z
      .string()
      .trim()
      .max(300, "Alamat terlalu panjang")
      .refine((u) => {
        if (u === "") return true;
        try {
          const x = new URL(u);
          return (x.protocol === "https:" || x.protocol === "http:") && !x.username && !x.password;
        } catch {
          return false;
        }
      }, "Alamat harus berbentuk https://… tanpa nama pengguna atau kata sandi"),
    model: namaModel,
    modeJson: z.enum(["", ...MODE_JSON_COMPAT]),
    temperature: z
      .string()
      .trim()
      .refine((t) => t === "" || t === "none" || (Number.isFinite(Number(t)) && Number(t) >= 0 && Number(t) <= 2), "Temperature berupa angka 0 sampai 2, atau none"),
    detikPerSoal: z.number().min(0, "Batas waktu tidak boleh negatif").max(60, "Batas waktu per soal maksimal 60 detik"),
    ...bagianKunci,
  }),
});
export type AiSimpan = z.infer<typeof aiSimpanSchema>;

/** Uji koneksi: satu penyedia dengan isian form saat ini (kunci kosong = pakai yang tersimpan). */
export const aiUjiSchema = z.discriminatedUnion("penyedia", [
  z.object({ penyedia: z.literal("claude"), isian: aiSimpanSchema.shape.claude }),
  z.object({ penyedia: z.literal("gemini"), isian: aiSimpanSchema.shape.gemini }),
  z.object({ penyedia: z.literal("openai"), isian: aiSimpanSchema.shape.openai }),
  z.object({ penyedia: z.literal("compat"), isian: aiSimpanSchema.shape.compat }),
]);
export type AiUji = z.infer<typeof aiUjiSchema>;

/** Host yang tidak boleh dipakai sebagai alamat penyedia (loopback, jaringan privat, metadata cloud). */
export function hostTerlarang(url: string): boolean {
  let h: string;
  try {
    h = new URL(url).hostname.toLowerCase().replace(/^\[|\]$/g, "");
  } catch {
    return true;
  }
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".internal") || h.endsWith(".local")) return true;
  if (h.includes(":")) return h === "::1" || h === "::" || h.startsWith("fe80:") || h.startsWith("fc") || h.startsWith("fd") || h.startsWith("::ffff:");
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(h);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}
