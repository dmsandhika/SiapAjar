import type { Pengaturan } from "@/lib/admin-schemas";

/** Alfabet kode undangan: tanpa huruf/angka yang mudah tertukar (I, O, 0, 1). */
export const ALFABET_KODE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const POLA_KODE = /^[A-Z2-9]{8}$/;

/** Akun yang lebih tua dari ini tidak bisa lagi "diundang" (mencegah klaim oleh pengguna lama). */
export const UMUR_KLAIM_MAKS_MS = 7 * 24 * 60 * 60 * 1000;

export type RincianBonus = { dariPengundang: number; total: number };

/**
 * Bonus jatah soal untuk pengundang: `bonusPengundang` per teman aktif (teman yang diundang dan sudah
 * membuat soal pertamanya), dibatasi `bonusMaks`. Teman yang diundang tidak mendapat kuota, melainkan
 * diskon pembelian pertama (lihat diskonUntuk di lib/referral.ts).
 */
export function hitungBonus(temanAktif: number, p: Pick<Pengaturan, "referralAktif" | "bonusPengundang" | "bonusMaks">): RincianBonus {
  if (!p.referralAktif) return { dariPengundang: 0, total: 0 };
  const dariPengundang = Math.min(temanAktif * p.bonusPengundang, p.bonusMaks);
  return { dariPengundang, total: dariPengundang };
}

/** Harga setelah diskon persen, dibulatkan ke rupiah terdekat. */
export const hargaDiskon = (harga: number, persen: number) => Math.round((harga * (100 - persen)) / 100);
