import { z } from "zod";

// Dipakai klien (validasi form) dan server (validasi permintaan). Tanpa kode server-only.

export const MODE_BAYAR = ["sandbox", "production"] as const;
export type ModeBayar = (typeof MODE_BAYAR)[number];

export const NAMA_MODE: Record<ModeBayar, string> = { sandbox: "Sandbox", production: "Production" };

/** Awalan kunci Midtrans per mode. Mencegah kunci sandbox terselip di slot production (dan sebaliknya). */
export const AWALAN_KUNCI: Record<ModeBayar, { client: string; server: string }> = {
  sandbox: { client: "SB-Mid-client-", server: "SB-Mid-server-" },
  production: { client: "Mid-client-", server: "Mid-server-" },
};

// Salinan dari browser sering membawa spasi, baris baru, atau karakter tak terlihat (zero-width, NBSP).
// Semuanya dibuang sebelum kunci diperiksa; kunci Midtrans tidak pernah memuat spasi.
const TAK_TERLIHAT = /[\s\u00A0\u200B-\u200D\u2060\uFEFF]/g;
// Setelah dibersihkan, hanya karakter ASCII yang tampil (tanpa spasi) yang diterima. Sengaja tidak dibatasi
// ke huruf/angka/-/_: format kunci Midtrans tidak dijamin hanya memuat itu.
const ASCII_TAMPIL = /^[\x21-\x7E]+$/;
const kunci = (mode: ModeBayar, jenis: "client" | "server") =>
  z
    .string()
    .transform((v) => v.replace(TAK_TERLIHAT, ""))
    .refine((v) => v.length <= 120, "Kunci terlalu panjang.")
    .refine((v) => v === "" || ASCII_TAMPIL.test(v), "Kunci memuat karakter yang tidak dikenal. Salin ulang langsung dari dashboard Midtrans.")
    .refine(
      (v) => v === "" || v.startsWith(AWALAN_KUNCI[mode][jenis]),
      `Kunci ${jenis} ${NAMA_MODE[mode]} harus berawalan ${AWALAN_KUNCI[mode][jenis]}`,
    );

// Signature Secret Key (menandatangani notifikasi): bentuknya tidak dijamin berawalan tertentu, jadi hanya dibersihkan dan dibatasi.
const kunciTandaTangan = z
  .string()
  .default("")
  .transform((v) => v.replace(TAK_TERLIHAT, ""))
  .refine((v) => v.length <= 120, "Kunci terlalu panjang.")
  .refine((v) => v === "" || ASCII_TAMPIL.test(v), "Kunci memuat karakter yang tidak dikenal. Salin ulang langsung dari dashboard Midtrans.");

const kunciModeSchema = (mode: ModeBayar) =>
  z.object({
    clientKey: kunci(mode, "client"),
    /** Kosong = tidak diubah. */
    serverKey: kunci(mode, "server"),
    /** Kosong = tidak diubah. */
    signatureKey: kunciTandaTangan,
    /** true = kosongkan server key (dan client key) mode ini. */
    hapus: z.boolean().default(false),
  });

export const kunciBayarSchema = z.object({
  mode: z.enum(MODE_BAYAR),
  sandbox: kunciModeSchema("sandbox"),
  production: kunciModeSchema("production"),
});
export type KunciBayarInput = z.input<typeof kunciBayarSchema>;

export type StatusKunciMode = {
  clientKey: string;
  serverKeyTerisi: boolean;
  /** 4 karakter terakhir server key, hanya untuk dikenali admin. */
  serverKeyAkhir: string;
  signatureKeyTerisi: boolean;
  /** 4 karakter terakhir Signature Secret Key. */
  signatureKeyAkhir: string;
};

export type StatusKunci = {
  mode: ModeBayar;
  sandbox: StatusKunciMode;
  production: StatusKunciMode;
  /** Kunci dari env dipakai bila kunci mode aktif belum diisi di panel. */
  envTersedia: boolean;
};

export type HasilUji = { ok: boolean; pesan: string };
