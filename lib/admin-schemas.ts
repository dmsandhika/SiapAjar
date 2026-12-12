import { z } from "zod";

export const KUOTA_MAX = 1000;
export const BANNER_MAX = 200;

/** Pengaturan aplikasi yang bisa diubah admin (dipakai klien dan server). */
export const pengaturanSchema = z
  .object({
    kuotaTamu: z.number().int("Harus bilangan bulat").min(0).max(KUOTA_MAX),
    kuotaLogin: z.number().int("Harus bilangan bulat").min(0).max(KUOTA_MAX),
    bannerAktif: z.boolean(),
    bannerTeks: z.string().trim().max(BANNER_MAX, `Teks banner maksimal ${BANNER_MAX} huruf`),
    pendaftaranDibuka: z.boolean(),
    // Penagihan: nyala = jatah dan fitur mengikuti paket; mati = kuota beta, semua fitur terbuka.
    penagihanAktif: z.boolean(),
    // Referral: kuota bertambah saat teman yang diundang selesai membuat soal pertamanya.
    referralAktif: z.boolean(),
    bonusPengundang: z.number().int("Harus bilangan bulat").min(0).max(KUOTA_MAX),
    diskonDiundang: z.number().int("Harus bilangan bulat").min(0).max(90, "Maksimal 90%"),
    bonusMaks: z.number().int("Harus bilangan bulat").min(0).max(KUOTA_MAX),
  })
  .refine((s) => !s.bannerAktif || s.bannerTeks.length > 0, {
    message: "Isi teks banner dulu sebelum menyalakannya.",
    path: ["bannerTeks"],
  });
export type Pengaturan = z.infer<typeof pengaturanSchema>;

export const DEFAULT_PENGATURAN: Pengaturan = {
  kuotaTamu: 3,
  kuotaLogin: 15,
  bannerAktif: false,
  bannerTeks: "",
  pendaftaranDibuka: true,
  penagihanAktif: false,
  referralAktif: true,
  bonusPengundang: 3,
  diskonDiundang: 30,
  bonusMaks: 15,
};

/** Aksi admin terhadap satu pengguna. */
export const aksiPenggunaSchema = z.discriminatedUnion("aksi", [
  z.object({ aksi: z.literal("blokir") }),
  z.object({ aksi: z.literal("buka_blokir") }),
  z.object({ aksi: z.literal("jadikan_admin") }),
  z.object({ aksi: z.literal("cabut_admin") }),
  z.object({
    aksi: z.literal("kuota"),
    // null = ikuti kuota umum
    kuota: z.number().int().min(0).max(KUOTA_MAX).nullable(),
  }),
  z.object({ aksi: z.literal("reset_pemakaian") }),
  z.object({ aksi: z.literal("hapus") }),
]);
export type AksiPengguna = z.infer<typeof aksiPenggunaSchema>;

export type PenggunaAdmin = {
  id: string;
  email: string;
  nama: string;
  provider: string;
  dibuat: string;
  terakhirMasuk: string | null;
  belumKonfirmasi: boolean;
  isAdmin: boolean;
  diblokir: boolean;
  kuotaHarian: number | null;
  sekolah: string;
  pemakaian: number;
  /** Batas pemakaian yang berlaku sekarang (kuota beta atau jatah paket, sudah termasuk bonus). */
  batas: number;
  /** Tambahan kuota dari referral (sudah termasuk di batas yang berlaku). */
  bonus: number;
  /** Email pengundang, bila akun ini daftar lewat undangan. */
  diundangOleh: string | null;
  /** Jumlah akun yang diundang akun ini. */
  jumlahUndangan: number;
  /** Paket berbayar yang sedang dipegang (null = paket bawaan). */
  paket: { id: string; nama: string; berakhir: string | null } | null;
};

export type PeranDaftar = "pengguna" | "admin";

export type DaftarPengguna = {
  peran: PeranDaftar;
  /** Jumlah seluruh akun per peran (tidak terpengaruh pencarian), untuk label tab. */
  jumlahPengguna: number;
  jumlahAdmin: number;
  /** Jumlah hasil untuk peran dan pencarian yang sedang dipakai. */
  total: number;
  halaman: number;
  perHalaman: number;
  kuotaLogin: number;
  /** Penagihan nyala: batas mengikuti paket dan jendelanya sebulan. */
  penagihanAktif: boolean;
  pengguna: PenggunaAdmin[];
};

export type LogAudit = {
  id: number;
  waktu: string;
  adminEmail: string;
  aksi: string;
  targetEmail: string;
  detail: string;
};

/** Ringkasan untuk halaman utama panel admin. */
export type RingkasanAdmin = {
  pengguna: { total: number; admin: number; baru7: number; aktif7: number; belumKonfirmasi: number; diblokir: number };
  /** Dihitung dari soal yang masih tersimpan di Riwayat (tiap akun menyimpan 30 terakhir). */
  soal: { tersimpan: number; dibuat7: number };
  referral: { undangan: number; aktif: number };
  status: Pick<Pengaturan, "kuotaTamu" | "kuotaLogin" | "pendaftaranDibuka" | "referralAktif" | "bannerAktif">;
  pendaftarTerbaru: { id: string; nama: string; email: string; dibuat: string }[];
  logTerbaru: LogAudit[];
};

export type BarisReferral = {
  id: string;
  pengundang: string;
  diundang: string;
  dibuat: string;
  /** Terisi saat teman membuat soal pertamanya (bonus aktif). */
  aktifSejak: string | null;
};

export type ReferralAdmin = {
  total: number;
  aktif: number;
  teratas: { email: string; nama: string; aktif: number; total: number }[];
  terbaru: BarisReferral[];
};
