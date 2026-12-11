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
  })
  .refine((s) => !s.bannerAktif || s.bannerTeks.length > 0, {
    message: "Isi teks banner dulu sebelum menyalakannya.",
    path: ["bannerTeks"],
  });
export type Pengaturan = z.infer<typeof pengaturanSchema>;

export const DEFAULT_PENGATURAN: Pengaturan = {
  kuotaTamu: 3,
  kuotaLogin: 10,
  bannerAktif: false,
  bannerTeks: "",
  pendaftaranDibuka: true,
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
