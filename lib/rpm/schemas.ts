import { z } from "zod";
import { JENJANG, KELAS_PER_JENJANG, MAPEL_LAIN } from "@/lib/data/mapel";
import { notasiKeUnicode } from "@/lib/notasi";
import {
  CP_MAKS,
  CP_MIN,
  DIMENSI_PROFIL,
  FUNGSI_ASESMEN,
  JP_MAKS,
  MODEL_PEMBELAJARAN,
  PENGALAMAN,
  PERTEMUAN_MAKS,
  PRINSIP,
  TAHAP,
  WAKTU_ASESMEN,
} from "./fase";

// ---- Masukan dari guru ----------------------------------------------------------

const satuBaris = (maks: number) =>
  z.string().trim().max(maks).transform((s) => s.replace(/\s+/g, " "));

export const rpmInputSchema = z
  .object({
    jenjang: z.enum(JENJANG),
    kelas: z.string(),
    mapel: z.string().trim().min(2, "Mata pelajaran wajib diisi").max(80).refine((m) => m !== MAPEL_LAIN, "Tulis nama mata pelajarannya"),
    topik: z.string().trim().min(3, "Topik wajib diisi (minimal 3 huruf)").max(120),
    semester: z.union([z.literal(1), z.literal(2)]),
    tahunAjaran: z.string().trim().regex(/^\d{4}\/\d{4}$/, "Tahun ajaran berbentuk 2026/2027"),
    jumlahPertemuan: z.number().int().min(1, "Minimal 1 pertemuan").max(PERTEMUAN_MAKS, `Maksimal ${PERTEMUAN_MAKS} pertemuan per dokumen`),
    jpPerPertemuan: z.number().int().min(1, "Minimal 1 JP").max(JP_MAKS, `Maksimal ${JP_MAKS} JP per pertemuan`),
    menitPerJp: z.number().int().min(20, "Menit per JP minimal 20").max(60, "Menit per JP maksimal 60"),
    capaianPembelajaran: z
      .string()
      .trim()
      .min(CP_MIN, `Tempel teks Capaian Pembelajaran (minimal ${CP_MIN} huruf)`)
      .max(CP_MAKS, `Capaian Pembelajaran maksimal ${CP_MAKS} huruf`),
    kondisiMurid: satuBaris(300).default(""),
    sarana: satuBaris(200).default(""),
    model: z.enum(MODEL_PEMBELAJARAN).or(z.literal("")).default(""),
    dimensi: z.array(z.enum(DIMENSI_PROFIL)).max(3, "Pilih paling banyak 3 dimensi").default([]),
  })
  .refine((v) => KELAS_PER_JENJANG[v.jenjang].includes(v.kelas), { path: ["kelas"], message: "Kelas tidak sesuai jenjang" });
export type RpmInput = z.infer<typeof rpmInputSchema>;

/** Menit total satu pertemuan. */
export const menitPertemuan = (i: Pick<RpmInput, "jpPerPertemuan" | "menitPerJp">) => i.jpPerPertemuan * i.menitPerJp;

// ---- Keluaran AI ----------------------------------------------------------------

const teks = (maks: number) => z.string().trim().min(1).max(maks).transform((s) => notasiKeUnicode(s));
const teksBoleh = (maks: number) => z.string().trim().max(maks).default("").transform((s) => notasiKeUnicode(s));

/**
 * Model yang tidak memaksa enum sering menulis variasi ("Kegiatan inti", "berkesadaran (mindful)", "Formatif").
 * Nilai dicocokkan ke pilihan resmi lebih dulu; yang asing dibuang (prinsip, pengalaman) atau dibiarkan gagal (tahap,
 * waktu, fungsi) supaya satu kata tidak membuat seluruh dokumen diulang dari awal.
 */
const huruf = (s: unknown) => String(s ?? "").toLowerCase().normalize("NFKD").replace(/[^a-z]/g, "");
function cocokkan<T extends string>(daftar: readonly T[], nilai: unknown, alias: Record<string, T> = {}): T | null {
  const n = huruf(nilai);
  if (!n) return null;
  for (const d of daftar) if (n === d || n.startsWith(d) || n.endsWith(d)) return d;
  for (const [k, v] of Object.entries(alias)) if (n.includes(k)) return v;
  for (const d of daftar) if (n.includes(d)) return d;
  return null;
}
const pilih = <T extends readonly [string, ...string[]]>(daftar: T, alias: Record<string, T[number]> = {}) =>
  z.preprocess((v) => cocokkan(daftar, v, alias) ?? v, z.enum(daftar));

const dimensiSchema = z.object({ dimensi: z.string().trim().min(1), alasan: teks(400) });
const tujuanSchema = z.object({ id: z.string().trim().regex(/^TP\d{1,2}$/, "ID tujuan berbentuk TP1"), rumusan: teks(400) });

export const langkahSchema = z.object({
  tahap: pilih(TAHAP, { pembuka: "awal", pendahuluan: "awal", inti: "inti", penutupan: "penutup", refleksi: "penutup" }),
  pengalaman: z.unknown().transform((v) => cocokkan(PENGALAMAN, v, { paham: "memahami", aplikasi: "mengaplikasi", terapkan: "mengaplikasi", refleks: "merefleksi" }) ?? "").default(""),
  prinsip: z
    .array(z.unknown())
    .transform((a) => [...new Set(a.map((x) => cocokkan(PRINSIP, x, { mindful: "berkesadaran", sadar: "berkesadaran", meaningful: "bermakna", makna: "bermakna", joyful: "menggembirakan", gembira: "menggembirakan", menyenangkan: "menggembirakan" })).filter((x): x is (typeof PRINSIP)[number] => x !== null))])
    .default([]),
  kegiatanGuru: teks(1500),
  kegiatanMurid: teks(1500),
  durasiMenit: z.number().min(0).max(600),
});
export type Langkah = z.infer<typeof langkahSchema>;

export const pertemuanSchema = z.object({
  pertemuan: z.number().int().min(1).max(PERTEMUAN_MAKS),
  tujuan: z.array(z.string().trim()).default([]),
  langkah: z.array(langkahSchema).min(3).max(12),
});
export type Pertemuan = z.infer<typeof pertemuanSchema>;

const asesmenSchema = z.object({
  waktu: pilih(WAKTU_ASESMEN, { diagnostik: "awal", formatif: "proses", sumatif: "akhir" }),
  fungsi: pilih(FUNGSI_ASESMEN),
  tujuan: z.array(z.string().trim()).default([]),
  teknik: teks(300),
  instrumen: teks(500),
  kriteria: z
    .array(
      z.object({
        aspek: teks(200),
        perluBimbingan: teks(300),
        cukup: teks(300),
        baik: teks(300),
        sangatBaik: teks(300),
      }),
    )
    .max(6)
    .default([]),
});
export type Asesmen = z.infer<typeof asesmenSchema>;

/** Rangka: semuanya kecuali langkah per pertemuan. */
export const rangkaSchema = z.object({
  asesmenAwal: z.object({ strategi: teks(600), tindakLanjut: teks(600) }),
  dimensi: z.array(dimensiSchema).min(1).max(5),
  tujuan: z.array(tujuanSchema).min(1).max(6),
  praktik: z.object({ model: teks(120), metode: z.array(z.string().trim().min(1).max(120)).max(6), alasan: teks(500) }),
  lingkungan: z.object({ ruangFisik: teks(400), ruangVirtual: teksBoleh(400), budayaBelajar: teks(400) }),
  kemitraan: teksBoleh(400),
  digital: teksBoleh(400),
  asesmen: z.array(asesmenSchema).min(1).max(6),
  catatan: z.array(z.string().trim().min(1).max(400)).max(8).default([]),
});
export type Rangka = z.infer<typeof rangkaSchema>;

/** Rangka dipecah untuk dibuat paralel: fondasi (tujuan, dimensi, praktik) lebih dulu, sisanya serentak. */
export const fondasiSchema = rangkaSchema.pick({ dimensi: true, tujuan: true, praktik: true });
export type Fondasi = z.infer<typeof fondasiSchema>;
export const pelengkapSchema = rangkaSchema.pick({ asesmenAwal: true, lingkungan: true, kemitraan: true, digital: true, catatan: true });
export const asesmenBagianSchema = rangkaSchema.pick({ asesmen: true });

/** Isian awal AI untuk satu pertemuan. */
export const pertemuanAiSchema = pertemuanSchema;

/** Dokumen RPM utuh: yang disimpan, ditampilkan, dan diekspor. */
export type RpmDokumen = {
  /** Diisi server dari masukan guru, tidak lewat AI. */
  identitas: {
    mapel: string; jenjang: string; fase: string; kelas: string; semester: 1 | 2; tahunAjaran: string; topik: string;
    jumlahPertemuan: number; jpPerPertemuan: number; menitPerJp: number;
  };
  /** Salinan persis teks dari guru. */
  capaianPembelajaran: string;
  asesmenAwal: Rangka["asesmenAwal"];
  dimensi: { dimensi: string; alasan: string }[];
  tujuan: { id: string; rumusan: string }[];
  praktik: Rangka["praktik"];
  lingkungan: Rangka["lingkungan"];
  kemitraan: string;
  digital: string;
  pertemuan: Pertemuan[];
  asesmen: Asesmen[];
  /** Hanya tampil di layar. */
  catatan: string[];
  /** Hal yang menurut pemeriksaan sistem perlu diperiksa guru (hanya layar). */
  peringatan: string[];
};

// ---- JSON Schema untuk Gemini (huruf kecil, tanpa fitur lanjutan) -------------------

const S = { type: "string" } as const;
const arr = (items: object) => ({ type: "array", items });
const obj = (properties: Record<string, object>) => ({ type: "object", properties, required: Object.keys(properties) });

const langkahJson = obj({
  tahap: { type: "string", enum: [...TAHAP] },
  pengalaman: { type: "string", enum: [...PENGALAMAN, ""] },
  prinsip: arr({ type: "string", enum: [...PRINSIP] }),
  kegiatanGuru: S,
  kegiatanMurid: S,
  durasiMenit: { type: "number" },
});
const pertemuanJson = obj({ pertemuan: { type: "integer" }, tujuan: arr(S), langkah: arr(langkahJson) });
const rangkaProps = {
  asesmenAwal: obj({ strategi: S, tindakLanjut: S }),
  dimensi: arr(obj({ dimensi: S, alasan: S })),
  tujuan: arr(obj({ id: S, rumusan: S })),
  praktik: obj({ model: S, metode: arr(S), alasan: S }),
  lingkungan: obj({ ruangFisik: S, ruangVirtual: S, budayaBelajar: S }),
  kemitraan: S,
  digital: S,
  asesmen: arr(
    obj({
      waktu: { type: "string", enum: [...WAKTU_ASESMEN] },
      fungsi: { type: "string", enum: [...FUNGSI_ASESMEN] },
      tujuan: arr(S),
      teknik: S,
      instrumen: S,
      kriteria: arr(obj({ aspek: S, perluBimbingan: S, cukup: S, baik: S, sangatBaik: S })),
    }),
  ),
  catatan: arr(S),
};
export const rangkaJson = obj(rangkaProps);
const bagian = (kunci: (keyof typeof rangkaProps)[]) => obj(Object.fromEntries(kunci.map((k) => [k, rangkaProps[k]])));
export const fondasiJson = bagian(["dimensi", "tujuan", "praktik"]);
export const pelengkapJson = bagian(["asesmenAwal", "lingkungan", "kemitraan", "digital", "catatan"]);
export const asesmenJson = bagian(["asesmen"]);
export const pertemuanJsonSchema = pertemuanJson;
/** Satu panggilan untuk dokumen kecil: rangka + semua pertemuan. */
export const rpmUtuhJson = obj({ ...rangkaProps, pertemuan: arr(pertemuanJson) });
export const rpmUtuhSchema = rangkaSchema.extend({ pertemuan: z.array(pertemuanSchema).min(1).max(PERTEMUAN_MAKS) });

/** Pemeriksaan bentuk dokumen RPM yang disimpan (sementara di tab atau di riwayat); skema bisa berubah sejak disimpan. */
export function bentukRpmDokumen(x: unknown): x is RpmDokumen {
  const d = x as Partial<RpmDokumen> | null;
  return (
    !!d &&
    typeof d === "object" &&
    !!d.identitas &&
    typeof d.capaianPembelajaran === "string" &&
    !!d.asesmenAwal &&
    !!d.praktik &&
    !!d.lingkungan &&
    Array.isArray(d.dimensi) &&
    Array.isArray(d.tujuan) &&
    Array.isArray(d.pertemuan) &&
    d.pertemuan.every((p) => Array.isArray(p?.langkah)) &&
    Array.isArray(d.asesmen) &&
    Array.isArray(d.catatan) &&
    Array.isArray(d.peringatan)
  );
}
