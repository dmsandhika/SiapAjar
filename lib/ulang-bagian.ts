/**
 * Menjalankan beberapa bagian serentak. Bila ada yang gagal karena gangguan sesaat, hanya bagian itu yang diulang
 * (bagian yang sudah jadi dipertahankan), asalkan waktu masih cukup. Bagian yang tetap gagal melempar galatnya
 * (yang pertama menurut urutan bagian), seperti Promise.all.
 */
export async function jalankanDenganUlang<U, T>(
  bagian: U[],
  kerja: (b: U) => Promise<T>,
  opsi: {
    /** Galat ini layak diulang? (mis. hasil tidak sesuai format, layanan sedang gangguan) */
    bisaUlang: (galat: unknown) => boolean;
    /** Sisa waktu (ms) sekarang. */
    sisaMs: () => number;
    /** Ulangi hanya bila sisa waktu minimal sebanyak ini. */
    minSisaMs: number;
  },
): Promise<T[]> {
  let hasil = await Promise.allSettled(bagian.map(kerja));
  const gagal = () => hasil.some((r) => r.status === "rejected");
  // Satu bagian saja berarti tidak ada yang bisa dipertahankan: biarkan satu panggilan itu gagal apa adanya.
  if (bagian.length > 1 && gagal() && opsi.sisaMs() >= opsi.minSisaMs) {
    const semuaBisa = hasil.every((r) => r.status === "fulfilled" || opsi.bisaUlang(r.reason));
    if (semuaBisa) {
      hasil = await Promise.allSettled(bagian.map((b, i) => (hasil[i].status === "fulfilled" ? Promise.resolve((hasil[i] as PromiseFulfilledResult<T>).value) : kerja(b))));
    }
  }
  const salah = hasil.find((r): r is PromiseRejectedResult => r.status === "rejected");
  if (salah) throw salah.reason;
  return hasil.map((r) => (r as PromiseFulfilledResult<T>).value);
}
