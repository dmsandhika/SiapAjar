// Daftar jenjang, kelas, dan mata pelajaran untuk form.
// TODO: cocokkan dengan kurikulum resmi setelah wawancara guru (minggu 1 di docs/PLANNING.md).

export const JENJANG = ["SD", "SMP", "SMA", "SMK"] as const;
export type Jenjang = (typeof JENJANG)[number];

export const KELAS_PER_JENJANG: Record<Jenjang, readonly string[]> = {
  SD: ["1", "2", "3", "4", "5", "6"],
  SMP: ["7", "8", "9"],
  SMA: ["10", "11", "12"],
  SMK: ["10", "11", "12"],
};

const MAPEL_UMUM = [
  "Matematika",
  "Bahasa Indonesia",
  "Bahasa Inggris",
  "Pendidikan Pancasila",
  "Pendidikan Agama dan Budi Pekerti",
  "PJOK",
  "Seni dan Budaya",
  "Informatika",
] as const;

/** Pilihan terakhir di dropdown mapel: guru mengetik nama mapel sendiri. */
export const MAPEL_LAIN = "Mata pelajaran lain…";

export const MAPEL_PER_JENJANG: Record<Jenjang, readonly string[]> = {
  SD: [
    "Matematika",
    "Bahasa Indonesia",
    "Bahasa Inggris",
    "Ilmu Pengetahuan Alam dan Sosial (IPAS)",
    "Pendidikan Pancasila",
    "Pendidikan Agama dan Budi Pekerti",
    "PJOK",
    "Seni dan Budaya",
  ],
  SMP: [
    "Ilmu Pengetahuan Alam",
    "Ilmu Pengetahuan Sosial",
    ...MAPEL_UMUM,
  ],
  SMA: [
    "Fisika",
    "Kimia",
    "Biologi",
    "Ekonomi",
    "Sosiologi",
    "Geografi",
    "Sejarah",
    ...MAPEL_UMUM,
  ],
  // Muatan umum SMK. Mapel kejuruan terlalu banyak untuk didaftar: pakai "Mata pelajaran lain…".
  SMK: ["Sejarah", ...MAPEL_UMUM],
};

export const JENIS_SOAL = [
  { value: "pilihan_ganda", label: "Pilihan ganda" },
  { value: "isian", label: "Isian" },
  { value: "esai", label: "Esai" },
] as const;
export type JenisSoal = (typeof JENIS_SOAL)[number]["value"];

export const HOTS_PILIHAN = [0, 30, 50] as const;

/** Batas total soal per dokumen (jumlah semua jenis). */
export const JUMLAH_MIN = 1;
export const JUMLAH_MAX = 50;

/** Jumlah soal per jenis; default form: 15 pilihan ganda + 5 esai. */
export const KOMPOSISI_DEFAULT = { pilihan_ganda: 15, isian: 0, esai: 5 } as const;

export const CATATAN_MAX = 300;

export const WAKTU_DEFAULT = 60;
export const WAKTU_MIN = 10;
export const WAKTU_MAX = 240;
