import "server-only";
import { ambilPenanda, identifikasi, type Identitas } from "@/lib/admin";
import { checkRateLimit } from "@/lib/rate-limit";
import { bonusUntuk } from "@/lib/referral";
import { getPengaturan } from "@/lib/settings";

/** Jendela kuota: 7 hari bergulir sejak pemakaian pertama. Tamu dan pengguna login memakai jendela yang sama. */
export const JENDELA_KUOTA_MS = 7 * 24 * 60 * 60 * 1000;

/** Mengganti satu soal jauh lebih murah daripada membuat satu dokumen: kuotanya sendiri, kelipatan kuota mingguan. */
export const PENGALI_GANTI = 5;

export function gagal(status: number, error: string, headers?: HeadersInit) {
  return Response.json({ ok: false, error }, { status, headers });
}

/**
 * Gerbang endpoint AI: tolak akun yang diblokir, lalu hitung kuota.
 * Kuota diatur admin: tamu per IP, pengguna login per akun (boleh punya kuota khusus).
 * `jenis` memisahkan hitungan membuat dokumen ("soal") dan mengganti satu soal ("ganti").
 */
export async function gerbangKuota(
  request: Request,
  jenis: "soal" | "ganti",
): Promise<{ user: Identitas | null } | { response: Response }> {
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
  const kunci = user ? `${jenis}:u:${user.id}` : `${jenis}:${ip}`;
  // Akun login: kuota dasar (umum atau khusus dari admin) ditambah bonus referral.
  const bonus = user ? (await bonusUntuk(user.id, pengaturan)).total : 0;
  const dasar = (user ? (penanda?.kuotaHarian ?? pengaturan.kuotaLogin) : pengaturan.kuotaTamu) + bonus;
  const batas = jenis === "ganti" ? dasar * PENGALI_GANTI : dasar;
  const limit = await checkRateLimit(kunci, batas, JENDELA_KUOTA_MS);
  if (!limit.ok) {
    const ajakMasuk = !user && pengaturan.kuotaLogin > pengaturan.kuotaTamu;
    const apa = jenis === "ganti" ? "ganti soal" : "pemakaian";
    return {
      response: gagal(
        429,
        ajakMasuk
          ? `Batas ${apa} mingguan tamu tercapai. Masuk dengan akun untuk kuota lebih banyak, atau coba lagi nanti.`
          : `Batas ${apa} mingguan tercapai. Coba lagi nanti.`,
        { "Retry-After": String(limit.retryAfterSec) },
      ),
    };
  }
  return { user };
}
