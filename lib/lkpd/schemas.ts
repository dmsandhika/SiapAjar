import { z } from "zod";
import { notasiKeUnicode } from "@/lib/notasi";
import type { RpmDokumen } from "@/lib/rpm/schemas";

// LKPD (Lembar Kerja Peserta Didik) untuk SATU pertemuan RPM. Isi AI hanya bagian kegiatan murid;
// identitas dan tujuan disalin dari RPM oleh server, bukan lewat AI.

const teks = (maks: number) => z.string().trim().min(1).max(maks).transform((s) => notasiKeUnicode(s));
const teksBoleh = (maks: number) => z.string().trim().max(maks).default("").transform((s) => notasiKeUnicode(s));

export const BARIS_JAWAB_MAKS = 10;

export const tugasSchema = z.object({
  teks: teks(600),
  /** Perkiraan baris kosong untuk jawaban murid di kertas. */
  baris: z.preprocess((v) => {
    const n = Math.round(Number(v));
    return Number.isFinite(n) ? Math.min(BARIS_JAWAB_MAKS, Math.max(1, n)) : 3;
  }, z.number().int().min(1).max(BARIS_JAWAB_MAKS)),
  /** Jawaban atau ciri jawaban yang diharapkan; hanya untuk guru. */
  kunci: teks(500),
});

export const kegiatanSchema = z.object({
  judul: teks(120),
  pengantar: teksBoleh(700),
  tugas: z.array(tugasSchema).min(1).max(6),
});

export const lkpdAiSchema = z.object({
  judul: teks(120),
  petunjuk: z.array(teks(300)).min(2).max(6),
  alatBahan: z.array(teks(120)).max(8).default([]),
  kegiatan: z.array(kegiatanSchema).min(2).max(4),
  refleksi: z.array(teks(300)).min(1).max(4),
});
export type LkpdAi = z.infer<typeof lkpdAiSchema>;

/** Dokumen LKPD utuh: yang ditampilkan dan diekspor. */
export type LkpdDokumen = {
  identitas: {
    mapel: string;
    jenjang: string;
    fase: string;
    kelas: string;
    semester: 1 | 2;
    tahunAjaran: string;
    topik: string;
    pertemuan: number;
    /** Alokasi waktu pertemuan (menit), dari RPM. */
    menit: number;
  };
  /** Salinan tujuan pertemuan dari RPM. */
  tujuan: { id: string; rumusan: string }[];
  judul: string;
  petunjuk: string[];
  alatBahan: string[];
  kegiatan: LkpdAi["kegiatan"];
  refleksi: string[];
};

/** Menggabungkan identitas dan tujuan dari RPM dengan isian AI. Gagal bila pertemuan tidak ada di RPM. */
export function rakitLkpd(rpm: RpmDokumen, ke: number, ai: LkpdAi): LkpdDokumen {
  const p = rpm.pertemuan.find((x) => x.pertemuan === ke);
  if (!p) throw new Error(`Pertemuan ${ke} tidak ada di RPM`);
  const i = rpm.identitas;
  return {
    identitas: {
      mapel: i.mapel,
      jenjang: i.jenjang,
      fase: i.fase,
      kelas: i.kelas,
      semester: i.semester,
      tahunAjaran: i.tahunAjaran,
      topik: i.topik,
      pertemuan: ke,
      menit: i.jpPerPertemuan * i.menitPerJp,
    },
    tujuan: rpm.tujuan.filter((t) => p.tujuan.includes(t.id)),
    judul: ai.judul,
    petunjuk: ai.petunjuk,
    alatBahan: ai.alatBahan,
    kegiatan: ai.kegiatan,
    refleksi: ai.refleksi,
  };
}

/** Pemeriksaan bentuk LKPD yang dipulihkan dari penyimpanan sementara. */
export function bentukLkpdDokumen(x: unknown): x is LkpdDokumen {
  const d = x as Partial<LkpdDokumen> | null;
  return (
    !!d &&
    typeof d === "object" &&
    !!d.identitas &&
    typeof d.identitas.pertemuan === "number" &&
    typeof d.judul === "string" &&
    Array.isArray(d.tujuan) &&
    Array.isArray(d.petunjuk) &&
    Array.isArray(d.alatBahan) &&
    Array.isArray(d.refleksi) &&
    Array.isArray(d.kegiatan) &&
    d.kegiatan.every((k) => Array.isArray(k?.tugas) && k.tugas.every((t) => typeof t?.teks === "string" && typeof t?.kunci === "string"))
  );
}

// ---- JSON Schema untuk Gemini --------------------------------------------------------

const S = { type: "string" } as const;
const arr = (items: object) => ({ type: "array", items });
const obj = (properties: Record<string, object>) => ({ type: "object", properties, required: Object.keys(properties) });

export const lkpdJson = obj({
  judul: S,
  petunjuk: arr(S),
  alatBahan: arr(S),
  kegiatan: arr(obj({ judul: S, pengantar: S, tugas: arr(obj({ teks: S, baris: { type: "integer" }, kunci: S })) })),
  refleksi: arr(S),
});

/** Nama berkas unduhan, mis. LKPD-Fisika-Gerak-lurus-pertemuan-1.docx. */
export function lkpdNamaBerkas(h: LkpdDokumen, ekstensi: "docx" | "pdf"): string {
  const slug = `${h.identitas.mapel} ${h.identitas.topik}`
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
  return `LKPD-${slug || "dokumen"}-pertemuan-${h.identitas.pertemuan}.${ekstensi}`;
}
