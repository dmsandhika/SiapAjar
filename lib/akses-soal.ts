import "server-only";
import { ambilPenanda, identifikasi, type Identitas } from "@/lib/admin";
import { hakUntuk, JENDELA_MS, kunciPakai } from "@/lib/hak";
import { checkRateLimit, kembalikanPakai } from "@/lib/rate-limit";
import { bonusUntuk } from "@/lib/referral";
import { getPengaturan } from "@/lib/settings";

/** Mengganti satu soal jauh lebih murah daripada membuat satu dokumen: kuotanya sendiri, kelipatan kuota mingguan. */
export const PENGALI_GANTI = 5;

/**
 * LKPD dibuat dari RPM yang sudah ada dan satu panggilan AI saja, jauh lebih ringan daripada RPM. Tidak ada angka paket
 * baru: jatahnya kelipatan jatah RPM (sampai 4 pertemuan per RPM), dan paket tanpa RPM otomatis tanpa LKPD.
 */
export const PENGALI_LKPD = 4;

export function gagal(status: number, error: string, headers?: HeadersInit) {
  return Response.json({ ok: false, error }, { status, headers });
}

/**
 * Gerbang endpoint AI: tolak akun yang diblokir, lalu hitung kuota.
 * Kuota diatur admin: tamu per IP, pengguna login per akun (boleh punya kuota khusus).
 * `jenis` memisahkan hitungan membuat dokumen ("soal") dan mengganti satu soal ("ganti").
 * Kuota dipotong di sini, sebelum AI dipanggil; `kembalikan()` mengembalikannya bila permintaan akhirnya gagal.
 */
export async function gerbangKuota(
  request: Request,
  jenis: "soal" | "ganti" | "rpm" | "lkpd",
): Promise<{ user: Identitas | null; kembalikan: () => Promise<void>; maksSoal: number; paketNama: string | null } | { response: Response }> {
  const [pengaturan, user] = await Promise.all([getPengaturan(), identifikasi()]);
  const penanda = user ? await ambilPenanda(user.id) : null;
  if (user && penanda?.diblokir) {
    return { response: gagal(403, "Akun Anda sedang diblokir. Hubungi admin jika ini keliru.") };
  }
  // Jatah tamu ditutup admin (0): tamu diminta masuk, bukan sekadar "batas tercapai".
  if (!user && pengaturan.kuotaTamu === 0) {
    return { response: gagal(401, "Masuk atau daftar dulu untuk membuat soal.") };
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon";
  // Jatah: kuota beta, atau jatah paket bila penagihan nyala. Akun login ditambah bonus referral.
  const hak = await hakUntuk(user, penanda);
  const kunci = kunciPakai(jenis, user?.id ?? null, ip, hak.periode);
  // Bonus referral menambah jatah soal saja; RPM punya jatahnya sendiri.
  const bonus = user && jenis !== "rpm" && jenis !== "lkpd" ? (await bonusUntuk(user.id, pengaturan, hak.bolehReferral)).total : 0;
  const dasar = (jenis === "rpm" || jenis === "lkpd" ? hak.kuotaRpm : hak.kuotaDasar) + bonus;
  const batas = jenis === "ganti" ? dasar * PENGALI_GANTI : jenis === "lkpd" ? dasar * PENGALI_LKPD : dasar;
  if ((jenis === "rpm" || jenis === "lkpd") && batas <= 0 && hak.penagihanAktif) {
    const apa = jenis === "rpm" ? "pembuatan RPM" : "pembuatan LKPD";
    return { response: gagal(403, `${hak.paket ? `Paket ${hak.paket.nama}` : "Akun Anda"} belum termasuk ${apa}. Naik ke paket yang menyertakan RPM.`) };
  }
  const limit = await checkRateLimit(kunci, batas, JENDELA_MS[hak.periode]);
  if (!limit.ok) {
    const apa = jenis === "ganti" ? "ganti soal" : jenis === "rpm" ? "pembuatan RPM" : jenis === "lkpd" ? "pembuatan LKPD" : "pembuatan soal";
    const ajakMasuk = !user && pengaturan.kuotaLogin > pengaturan.kuotaTamu && !hak.penagihanAktif;
    const pesan =
      user && hak.paket
        ? `Jatah ${apa} paket ${hak.paket.nama} bulan ini sudah habis. Jatah terisi lagi 30 hari setelah pemakaian pertama.`
        : ajakMasuk
          ? `Batas ${apa} mingguan tamu tercapai. Masuk dengan akun untuk kuota lebih banyak, atau coba lagi nanti.`
          : `Batas ${apa} ${hak.periode === "bulan" ? "bulanan" : "mingguan"} tercapai. Coba lagi nanti.`;
    return { response: gagal(429, pesan, { "Retry-After": String(limit.retryAfterSec) }) };
  }
  return { user, kembalikan: () => kembalikanPakai(kunci), maksSoal: hak.maksSoal, paketNama: hak.paket?.nama ?? null };
}
