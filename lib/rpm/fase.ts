import type { Jenjang } from "@/lib/data/mapel";

// Konstanta RPM yang dipakai klien dan server. Tanpa kode server-only.

/** Fase dari jenjang dan kelas (Panduan Pembelajaran dan Asesmen). SMK program 4 tahun: kelas 13 ikut fase F. */
export function faseDariKelas(jenjang: Jenjang, kelas: string): string {
  const k = Number(kelas);
  if (jenjang === "SD") return k <= 2 ? "A" : k <= 4 ? "B" : "C";
  if (jenjang === "SMP") return "D";
  return k <= 10 ? "E" : "F";
}

/** Nilai awal menit per JP; guru boleh mengubahnya. */
export const MENIT_JP_AWAL: Record<Jenjang, number> = { SD: 35, SMP: 40, SMA: 45, SMK: 45 };

export const PERTEMUAN_MAKS = 4;
export const JP_MAKS = 6;
export const CP_MIN = 30;
export const CP_MAKS = 3000;

/** Delapan dimensi profil lulusan; AI hanya boleh memilih dari daftar ini. */
export const DIMENSI_PROFIL = [
  "Keimanan dan ketakwaan kepada Tuhan YME",
  "Kewargaan",
  "Penalaran kritis",
  "Kreativitas",
  "Kolaborasi",
  "Kemandirian",
  "Kesehatan",
  "Komunikasi",
] as const;
export type DimensiProfil = (typeof DIMENSI_PROFIL)[number];

/** Model pembelajaran yang ditawarkan; kosong berarti AI memilih. */
export const MODEL_PEMBELAJARAN = [
  "Pembelajaran Berbasis Masalah (PBL)",
  "Pembelajaran Berbasis Proyek (PjBL)",
  "Inkuiri",
  "Discovery Learning",
  "Pembelajaran Kooperatif",
] as const;

export const TAHAP = ["awal", "inti", "penutup"] as const;
export type Tahap = (typeof TAHAP)[number];
export const NAMA_TAHAP: Record<Tahap, string> = { awal: "Kegiatan awal", inti: "Kegiatan inti", penutup: "Kegiatan penutup" };

export const PENGALAMAN = ["memahami", "mengaplikasi", "merefleksi"] as const;
export type Pengalaman = (typeof PENGALAMAN)[number];
export const PRINSIP = ["berkesadaran", "bermakna", "menggembirakan"] as const;
export type Prinsip = (typeof PRINSIP)[number];

export const WAKTU_ASESMEN = ["awal", "proses", "akhir"] as const;
export const FUNGSI_ASESMEN = ["sebagai", "untuk", "atas"] as const;

/** Dasar penyusunan yang ditampilkan di halaman RPM. */
export const SUMBER_RPM = [
  {
    nama: "Permendikdasmen No. 1 Tahun 2026 tentang Standar Proses",
    url: "https://www.peraturan.go.id/filespengundangan/Permendikdasmen-no-1-tahun-2026.pdf",
    untuk: "Tiga isi minimum (tujuan, langkah, asesmen), tiga prinsip, dan tiga pengalaman belajar.",
  },
  {
    nama: "Panduan Pembelajaran dan Asesmen, Edisi Revisi 2025 (BSKAP)",
    url: "https://ppid.kemendagri.go.id/storage/dokumen/IqgL4OrIARhFzHcfIysCoqj1ZNpSkI6J4FqQG3BN.pdf",
    untuk: "Kerangka perencanaan, delapan dimensi profil lulusan, dan pemetaan fase.",
  },
] as const;
