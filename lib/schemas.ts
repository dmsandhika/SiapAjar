import { z } from "zod";
import {
  HOTS_PILIHAN,
  JENJANG,
  JUMLAH_MAX,
  JUMLAH_MIN,
  KELAS_PER_JENJANG,
  WAKTU_MAX,
  WAKTU_MIN,
} from "@/lib/data/mapel";

/** Input form generator soal (dipakai di klien dan divalidasi ulang di server). */
export const soalInputSchema = z
  .object({
    jenjang: z.enum(JENJANG),
    kelas: z.string(),
    mapel: z.string().trim().min(2).max(80),
    topik: z.string().trim().min(3, "Topik minimal 3 huruf").max(120),
    jenis: z
      .array(z.enum(["pilihan_ganda", "isian", "esai"]))
      .min(1, "Pilih minimal satu jenis soal")
      .max(3),
    jumlah: z.number().int().min(JUMLAH_MIN).max(JUMLAH_MAX),
    hotsPersen: z.union(HOTS_PILIHAN.map((n) => z.literal(n)) as [
      z.ZodLiteral<0>,
      z.ZodLiteral<30>,
      z.ZodLiteral<50>,
    ]),
    waktu: z.number().int().min(WAKTU_MIN).max(WAKTU_MAX),
  })
  .refine((v) => KELAS_PER_JENJANG[v.jenjang].includes(v.kelas), {
    path: ["kelas"],
    message: "Kelas tidak sesuai jenjang",
  });
export type SoalInput = z.infer<typeof soalInputSchema>;

const LEVEL = ["C1", "C2", "C3", "C4", "C5", "C6"] as const;
export type Level = (typeof LEVEL)[number];

/** Hapus awalan "A. " / "B) " kalau model tetap menambahkannya. */
const stripOpsiPrefix = (s: string) => s.replace(/^\s*[A-Da-d][.)]\s+/, "").trim();

const soalItemSchema = z.object({
  nomor: z.number().int().min(1),
  jenis: z.enum(["pilihan_ganda", "isian", "esai"]),
  pertanyaan: z.string().trim().min(5),
  opsi: z.array(z.string().transform(stripOpsiPrefix)).optional(),
  jawaban: z.string().trim().min(1),
  pembahasan: z.string().trim().min(1),
  level: z.enum(LEVEL),
  indikator: z.string().trim().min(3),
});
export type SoalItem = z.infer<typeof soalItemSchema>;

/**
 * Skema output AI. `input` dipakai supaya jumlah dan jenis soal yang
 * dikembalikan model benar-benar sesuai permintaan guru.
 */
export function makeSoalOutputSchema(input: SoalInput) {
  return z
    .object({
      judul: z.string().trim().min(3).max(120),
      soal: z.array(soalItemSchema),
    })
    .superRefine((val, ctx) => {
      if (val.soal.length !== input.jumlah) {
        ctx.addIssue({
          code: "custom",
          message: `Jumlah soal ${val.soal.length}, diminta ${input.jumlah}`,
        });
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
