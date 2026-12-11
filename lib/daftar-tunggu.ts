// Fitur yang akan datang dan bisa ditunggu pengunjung. Dipakai landing, API, dan panel admin.

export const MINAT = [
  { kunci: "rpm", nama: "RPM Pembelajaran Mendalam", isi: "Tujuan, kegiatan awal–inti–penutup, dan asesmen dalam format yang bisa disesuaikan." },
  { kunci: "ljk", nama: "Koreksi LJK lewat kamera HP", isi: "Foto lembar jawaban siswa, nilai keluar otomatis dari kunci soal yang Anda buat." },
  { kunci: "analisis", nama: "Analisis butir soal", isi: "Tingkat kesukaran, daya beda, dan pengecoh dihitung otomatis; soal yang perlu diperbaiki ditandai." },
  { kunci: "rapor", nama: "Deskripsi rapor", isi: "Kalimat deskripsi per siswa yang personal dan tidak seragam, dari nilai dan catatan singkat." },
  { kunci: "lkpd", nama: "LKPD dari RPM", isi: "Lembar kerja siswa lengkap dengan aktivitas dan pertanyaan pemantik." },
  { kunci: "remedial", nama: "Soal remedial dan pengayaan", isi: "Soal baru untuk indikator yang belum tuntas, dan soal HOTS bagi yang sudah tuntas." },
  { kunci: "ab", nama: "Paket soal A/B dan unduh PDF", isi: "Urutan soal dan opsi diacak supaya siswa tidak saling menyontek." },
] as const;

export type KunciMinat = (typeof MINAT)[number]["kunci"];

export const KUNCI_MINAT: ReadonlySet<string> = new Set(MINAT.map((m) => m.kunci));
export const namaMinat = (kunci: string) => MINAT.find((m) => m.kunci === kunci)?.nama ?? kunci;

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
