// Logika langganan yang murni (tanpa database), dipakai server dan klien.

export type SumberLangganan = "admin" | "bayar" | "referral";

export type Langganan = {
  id: string;
  paketId: string;
  mulai: string;
  /** null = tanpa batas waktu. */
  berakhir: string | null;
  sumber: SumberLangganan;
  catatan: string;
  dicabutAt: string | null;
};

export const DURASI = [
  { id: "30-hari", label: "30 hari", hari: 30 },
  { id: "semester", label: "Satu semester (6 bulan)", hari: 180 },
  { id: "tahun", label: "Satu tahun", hari: 365 },
  { id: "tanpa-batas", label: "Tanpa batas waktu", hari: null },
] as const;
export type IdDurasi = (typeof DURASI)[number]["id"];

/** Waktu berakhir ISO untuk durasi tertentu, atau null bila tanpa batas. */
export function hitungBerakhir(durasi: IdDurasi, mulai = Date.now()): string | null {
  const hari = DURASI.find((d) => d.id === durasi)?.hari ?? null;
  return hari === null ? null : new Date(mulai + hari * 86_400_000).toISOString();
}

/** Langganan sedang berlaku: belum dicabut, sudah mulai, dan belum berakhir. */
export const berlaku = (l: Pick<Langganan, "mulai" | "berakhir" | "dicabutAt">, now = Date.now()) =>
  !l.dicabutAt && Date.parse(l.mulai) <= now && (l.berakhir === null || Date.parse(l.berakhir) > now);

/**
 * Langganan yang menentukan paket pengguna: dari yang sedang berlaku, paket dengan urutan
 * tertinggi (urutan naik = tingkat naik); bila sama, yang berlaku paling lama. Paket yang
 * sudah tidak dikenal diabaikan. Null berarti pengguna memakai paket bawaan.
 */
export function pilihAktif<T extends Langganan>(rows: T[], urutanPaket: (id: string) => number | undefined, now = Date.now()): T | null {
  const kandidat = rows.filter((l) => berlaku(l, now) && urutanPaket(l.paketId) !== undefined);
  if (!kandidat.length) return null;
  const akhir = (l: T) => (l.berakhir === null ? Infinity : Date.parse(l.berakhir));
  return kandidat.sort((a, b) => (urutanPaket(b.paketId) ?? 0) - (urutanPaket(a.paketId) ?? 0) || akhir(b) - akhir(a))[0];
}
