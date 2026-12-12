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

const KARAKTER = /^[A-Za-z0-9_-]+$/;
const kunci = (mode: ModeBayar, jenis: "client" | "server") =>
  z
    .string()
    .trim()
    .max(120, "Kunci terlalu panjang.")
    .refine((v) => v === "" || KARAKTER.test(v), "Kunci hanya boleh berisi huruf, angka, - dan _.")
    .refine(
      (v) => v === "" || v.startsWith(AWALAN_KUNCI[mode][jenis]),
      `Kunci ${jenis} ${NAMA_MODE[mode]} harus berawalan ${AWALAN_KUNCI[mode][jenis]}`,
    );

const kunciModeSchema = (mode: ModeBayar) =>
  z.object({
    clientKey: kunci(mode, "client"),
    /** Kosong = tidak diubah. */
    serverKey: kunci(mode, "server"),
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
};

export type StatusKunci = {
  mode: ModeBayar;
  sandbox: StatusKunciMode;
  production: StatusKunciMode;
  /** Kunci dari env dipakai bila kunci mode aktif belum diisi di panel. */
  envTersedia: boolean;
};

export type HasilUji = { ok: boolean; pesan: string };
