import { z } from "zod";
import {
  CATATAN_MAX,
  HOTS_PILIHAN,
  JENJANG,
  JUMLAH_MAX,
  JUMLAH_MIN,
  KELAS_PER_JENJANG,
  WAKTU_MAX,
  WAKTU_MIN,
} from "@/lib/data/mapel";
import { notasiKeUnicode } from "@/lib/notasi";
import { bersihkanTeksAi } from "@/lib/rumus";

const JENIS_URUT = ["pilihan_ganda", "isian", "esai"] as const;

/** Soal turunan dari ujian yang sudah ada: remedial (lebih mudah, bertahap) atau pengayaan (lebih menantang). */
export const VARIAN_SOAL = ["remedial", "pengayaan"] as const;
export type VarianSoal = (typeof VARIAN_SOAL)[number];
export const NAMA_VARIAN: Record<VarianSoal, string> = { remedial: "Remedial", pengayaan: "Pengayaan" };
/** Indikator ujian asal yang dikirim sebagai konteks untuk soal remedial/pengayaan. */
export const DASAR_MAKS = 60;

const komposisiSchema = z.object({
  pilihan_ganda: z.number().int().min(0).max(JUMLAH_MAX),
  isian: z.number().int().min(0).max(JUMLAH_MAX),
  esai: z.number().int().min(0).max(JUMLAH_MAX),
});
export type Komposisi = z.infer<typeof komposisiSchema>;

export const totalKomposisi = (k: Komposisi) => k.pilihan_ganda + k.isian + k.esai;

/** Input form generator soal (dipakai di klien dan divalidasi ulang di server). */
export const soalInputSchema = z
  .object({
    jenjang: z.enum(JENJANG),
    kelas: z.string(),
    mapel: z.string().trim().min(2, "Nama mata pelajaran wajib diisi").max(80, "Nama mata pelajaran maksimal 80 huruf"),
    topik: z.string().trim().min(3, "Topik minimal 3 huruf").max(120),
    // Konteks opsional dari guru (mis. kompetensi keahlian, materi yang diajarkan).
    catatan: z.string().trim().max(CATATAN_MAX, `Catatan maksimal ${CATATAN_MAX} huruf`).default(""),
    // Jumlah soal per jenis; jenis yang 0 tidak dibuat.
    komposisi: komposisiSchema,
    hotsPersen: z.union(HOTS_PILIHAN.map((n) => z.literal(n)) as [
      z.ZodLiteral<0>,
      z.ZodLiteral<30>,
      z.ZodLiteral<50>,
    ]),
    waktu: z.number().int().min(WAKTU_MIN).max(WAKTU_MAX),
    // Hanya untuk soal remedial/pengayaan; kosong untuk ujian biasa (dan untuk riwayat lama).
    varian: z.enum(VARIAN_SOAL).optional(),
    dasar: z.array(z.string().trim().min(1).max(200)).max(DASAR_MAKS).optional(),
  })
  .refine((v) => KELAS_PER_JENJANG[v.jenjang].includes(v.kelas), {
    path: ["kelas"],
    message: "Kelas tidak sesuai jenjang",
  })
  .refine((v) => totalKomposisi(v.komposisi) >= JUMLAH_MIN, {
    path: ["komposisi"],
    message: "Isi minimal 1 soal (pilihan ganda, isian, atau esai)",
  })
  .refine((v) => totalKomposisi(v.komposisi) <= JUMLAH_MAX, {
    path: ["komposisi"],
    message: `Total soal maksimal ${JUMLAH_MAX}`,
  })
  // Turunan yang dipakai bagian lain: total soal dan daftar jenis yang dibuat.
  .transform((v) => ({
    ...v,
    jumlah: totalKomposisi(v.komposisi),
    jenis: JENIS_URUT.filter((j) => v.komposisi[j] > 0),
  }));
export type SoalInput = z.infer<typeof soalInputSchema>;

export const LEVEL = ["C1", "C2", "C3", "C4", "C5", "C6"] as const;
export type Level = (typeof LEVEL)[number];

/** Hapus awalan "A. " / "B) " kalau model tetap menambahkannya. */
const stripOpsiPrefix = (s: string) => s.replace(/^\s*[A-Da-d][.)]\s+/, "").trim();

/** Teks dari AI yang harus datar: sisa LaTeX diubah ke Unicode biasa sebelum dicek dan disimpan (lihat lib/notasi.ts). */
const teksAi = z.string().transform(notasiKeUnicode).pipe(z.string().trim());
/** Teks dari AI yang boleh memuat blok rumus $$…$$ (pertanyaan, opsi, pembahasan; lihat lib/rumus.ts). */
const teksAiRumus = z.string().transform(bersihkanTeksAi).pipe(z.string().trim());

export const soalItemSchema = z.object({
  nomor: z.number().int().min(1),
  jenis: z.enum(["pilihan_ganda", "isian", "esai"]),
  pertanyaan: teksAiRumus.pipe(z.string().min(5)),
  opsi: z.array(z.string().transform(bersihkanTeksAi).transform(stripOpsiPrefix)).optional(),
  jawaban: teksAi.pipe(z.string().min(1)),
  pembahasan: teksAiRumus.pipe(z.string().min(1)),
  level: z.enum(LEVEL),
  indikator: teksAi.pipe(z.string().min(3)),
});
export type SoalItem = z.infer<typeof soalItemSchema>;

/**
 * Skema output AI. `input` dipakai supaya jumlah dan jenis soal yang
 * dikembalikan model benar-benar sesuai permintaan guru.
 */
export function makeSoalOutputSchema(input: SoalInput) {
  return z
    .object({
      judul: teksAi.pipe(z.string().min(3).max(120)),
      soal: z.array(soalItemSchema),
    })
    .superRefine((val, ctx) => {
      if (val.soal.length !== input.jumlah) {
        ctx.addIssue({
          code: "custom",
          message: `Jumlah soal ${val.soal.length}, diminta ${input.jumlah}`,
        });
      }
      for (const j of JENIS_URUT) {
        const dapat = val.soal.filter((s) => s.jenis === j).length;
        if (dapat !== input.komposisi[j]) {
          ctx.addIssue({
            code: "custom",
            message: `Soal ${j} ada ${dapat}, diminta ${input.komposisi[j]}`,
          });
        }
      }
      val.soal.forEach((s, i) => {
        if (!input.jenis.includes(s.jenis)) {
          ctx.addIssue({
            code: "custom",
            path: ["soal", i, "jenis"],
            message: `Jenis ${s.jenis} tidak diminta`,
          });
        }
        if (s.jenis === "pilihan_ganda") {
          if (!s.opsi || s.opsi.length !== 4) {
            ctx.addIssue({
              code: "custom",
              path: ["soal", i, "opsi"],
              message: "Pilihan ganda harus punya 4 opsi",
            });
          }
          if (!/^[A-D]$/.test(s.jawaban)) {
            ctx.addIssue({
              code: "custom",
              path: ["soal", i, "jawaban"],
              message: "Jawaban pilihan ganda harus A, B, C, atau D",
            });
          }
        }
      });
    })
    // Pastikan nomor berurutan 1..n, apa pun yang dikirim model.
    .transform((val) => ({
      ...val,
      soal: val.soal.map((s, i) => ({ ...s, nomor: i + 1 })),
    }));
}
export type SoalOutput = z.output<ReturnType<typeof makeSoalOutputSchema>>;

/** Permintaan mengganti satu soal: soal lain dikirim agar penggantinya tidak kembar. */
export const gantiInputSchema = z.object({
  input: soalInputSchema,
  jenis: z.enum(JENIS_URUT),
  level: z.enum(LEVEL),
  hindari: z.array(z.string().max(1500)).max(100),
  arahan: z.string().trim().max(200, "Arahan maksimal 200 huruf").default(""),
});
export type GantiInput = z.output<typeof gantiInputSchema>;

/** JSON Schema standar; adapter tiap provider menyesuaikan formatnya. */
export const soalResponseSchema = {
  type: "object",
  properties: {
    judul: { type: "string" },
    soal: {
      type: "array",
      items: {
        type: "object",
        properties: {
          nomor: { type: "integer" },
          jenis: {
            type: "string",
            enum: ["pilihan_ganda", "isian", "esai"],
          },
          pertanyaan: { type: "string" },
          opsi: { type: "array", items: { type: "string" } },
          jawaban: { type: "string" },
          pembahasan: { type: "string" },
          level: { type: "string", enum: [...LEVEL] },
          indikator: { type: "string" },
        },
        required: [
          "nomor",
          "jenis",
          "pertanyaan",
          "jawaban",
          "pembahasan",
          "level",
          "indikator",
        ],
      },
    },
  },
  required: ["judul", "soal"],
} as const;

/** Data kop dokumen (disimpan di localStorage di browser guru, bukan di server). */
export const kopSchema = z.object({
  sekolah: z.string().trim().min(3, "Nama sekolah wajib diisi").max(100),
  guru: z.string().trim().min(2, "Nama guru wajib diisi").max(80),
  nip: z.string().trim().max(30).default(""),
  kepsek: z.string().trim().max(80).default(""),
});
export type Kop = z.infer<typeof kopSchema>;
