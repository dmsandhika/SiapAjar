import type { Pengaturan } from "@/lib/admin-schemas";

/** Alfabet kode undangan: tanpa huruf/angka yang mudah tertukar (I, O, 0, 1). */
export const ALFABET_KODE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const POLA_KODE = /^[A-Z2-9]{8}$/;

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

/** Kode undangan hanya untuk akun baru: lewat dari sekian hari sejak daftar, klaim ditolak. */
export const UMUR_AKUN_KLAIM_MAKS_HARI = 14;
/** Batas wajar jumlah teman per pengundang; lewat itu kodenya tidak lagi menerima klaim baru. */
export const MAKS_UNDANGAN_PER_PENGUNDANG = 50;

/**
 * Bentuk baku email untuk membandingkan akun: huruf kecil, tanpa "+tag", dan titik di Gmail diabaikan
 * (nama.guru+2@gmail.com dan namaguru@googlemail.com adalah kotak surat yang sama).
 */
export function emailPokok(email: string): string {
  const e = email.trim().toLowerCase();
  const at = e.lastIndexOf("@");
  if (at < 1) return e;
  let lokal = e.slice(0, at).split("+")[0];
  let domain = e.slice(at + 1);
  if (domain === "googlemail.com") domain = "gmail.com";
  if (domain === "gmail.com") lokal = lokal.replace(/\./g, "");
  return `${lokal}@${domain}`;
}

export type TolakKlaim = "diri_sendiri" | "akun_lama" | "tidak_berlaku";

/**
 * Pemeriksaan penyalahgunaan sebelum klaim dicatat. Tujuannya mempersulit "mengundang diri sendiri" demi
 * diskon, bukan memastikan dua akun milik orang berbeda (itu tidak mungkin dari sini). Null = lolos.
 * - email pengundang dan yang diundang ternyata kotak surat yang sama (akun kedua lewat alias);
 * - yang diundang bukan akun baru (guru lama tidak bisa mengambil diskon belakangan);
 * - pengundang sudah mencapai batas jumlah teman.
 */
export function periksaKlaim(
  d: { emailPengundang: string; emailDiundang: string; dibuatDiundang: string | null; jumlahUndangan: number },
  sekarang: number = Date.now(),
): TolakKlaim | null {
  if (d.emailPengundang && d.emailDiundang && emailPokok(d.emailPengundang) === emailPokok(d.emailDiundang)) return "diri_sendiri";
  if (d.dibuatDiundang) {
    const umurHari = (sekarang - Date.parse(d.dibuatDiundang)) / 86_400_000;
    if (Number.isFinite(umurHari) && umurHari > UMUR_AKUN_KLAIM_MAKS_HARI) return "akun_lama";
  }
  if (d.jumlahUndangan >= MAKS_UNDANGAN_PER_PENGUNDANG) return "tidak_berlaku";
  return null;
}
