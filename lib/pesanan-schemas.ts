import { z } from "zod";

// Dipakai klien dan server. Tanpa kode server-only.

export const PERIODE_BELI = [
  { id: "bulan", label: "per bulan", hari: 30, durasi: "30-hari" },
  { id: "semester", label: "per semester", hari: 180, durasi: "semester" },
] as const;
export type PeriodeBeli = (typeof PERIODE_BELI)[number]["id"];

export const pesanSchema = z.object({
  paketId: z.string().trim().min(1, "Pilih paketnya."),
  periode: z.enum(["bulan", "semester"], { error: "Pilih periodenya." }),
});

export type StatusPesanan = "menunggu" | "lunas" | "gagal" | "kedaluwarsa";

/** Pesanan seperti yang dilihat pemiliknya. */
export type PesananPublik = {
  id: string;
  paketId: string;
  paketNama: string;
  periode: PeriodeBeli;
  /** Yang dibayar (sudah dipotong diskon bila ada). */
  jumlah: number;
  /** Diskon undangan yang dipakai (persen), 0 bila tidak ada, dan harga sebelum diskon. */
  diskonPersen: number;
  jumlahAsli: number;
  status: StatusPesanan;
  dibuat: string;
  dibayarAt: string | null;
  /** Halaman bayar Midtrans, hanya selama masih menunggu. */
  bayarUrl: string | null;
};

export type PesananAdmin = PesananPublik & { userId: string; email: string; mode: "sandbox" | "production"; metode: string };

export type PaketTampil = {
  id: string;
  nama: string;
  deskripsi: string;
  hargaBulan: number;
  hargaSemester: number;
  /** Soal paling banyak dalam satu dokumen. */
  maksSoal: number;
  keunggulan: string[];
  bawaan: boolean;
};

/**
 * Butir keunggulan untuk kartu paket: batas soal per dokumen selalu tampil dari angka paketnya
 * (jadi ikut berubah bila admin mengubahnya), kecuali admin sudah menulis butir sendiri soal itu.
 */
export function butirPaket(p: Pick<PaketTampil, "maksSoal" | "keunggulan">): string[] {
  if (p.keunggulan.some((k) => /per dokumen/i.test(k))) return p.keunggulan;
  return [`Hingga ${p.maksSoal} soal per dokumen`, ...p.keunggulan];
}

/** Respons GET /api/paket: bahan halaman pilih paket. */
export type DataPaket = {
  penagihanAktif: boolean;
  /** Diskon undangan yang masih bisa dipakai akun ini untuk pembelian pertama (persen), 0 bila tidak ada. */
  diskonPersen: number;
  /** Pembayaran dibuka untuk yang melihat: penagihan nyala, atau admin yang sedang menguji. */
  bisaBeli: boolean;
  /** Kunci Midtrans sudah terisi di server. */
  pembayaranSiap: boolean;
  masuk: boolean;
  paket: PaketTampil[];
  saatIni: { paketId: string; paketNama: string; berakhir: string | null } | null;
  pesanan: PesananPublik[];
};
