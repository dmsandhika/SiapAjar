import type { Pengaturan } from "@/lib/admin-schemas";

/** Alfabet kode undangan: tanpa huruf/angka yang mudah tertukar (I, O, 0, 1). */
export const ALFABET_KODE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const POLA_KODE = /^[A-Z2-9]{8}$/;

/** Akun yang lebih tua dari ini tidak bisa lagi "diundang" (mencegah klaim oleh pengguna lama). */
export const UMUR_KLAIM_MAKS_MS = 7 * 24 * 60 * 60 * 1000;

export type RincianBonus = { dariPengundang: number; dariDiundang: number; total: number };

/**
 * Bonus kuota mingguan.
 * - `temanAktif`: teman yang diundang dan sudah membuat soal pertamanya.
 * - `diundangAktif`: akun ini diundang dan sudah membuat soal pertamanya.
 * Bonus pengundang dibatasi `bonusMaks`; bonus untuk yang diundang berdiri sendiri.
 */
export function hitungBonus(
  temanAktif: number,
  diundangAktif: boolean,
  p: Pick<Pengaturan, "referralAktif" | "bonusPengundang" | "bonusDiundang" | "bonusMaks">,
): RincianBonus {
  if (!p.referralAktif) return { dariPengundang: 0, dariDiundang: 0, total: 0 };
  const dariPengundang = Math.min(temanAktif * p.bonusPengundang, p.bonusMaks);
  const dariDiundang = diundangAktif ? p.bonusDiundang : 0;
  return { dariPengundang, dariDiundang, total: dariPengundang + dariDiundang };
}
