import { ambilPenanda, identifikasi } from "@/lib/admin";
import { peekUsage } from "@/lib/rate-limit";
import { bonusUntuk } from "@/lib/referral";
import { getPengaturan } from "@/lib/settings";

/**
 * Pemakaian kuota pembuatan soal untuk yang sedang melihat (akun jika login, kalau tidak per IP).
 * Hanya membaca hitungan; tidak menambah pemakaian. Kunci harus sama dengan /api/soal.
 */
export async function GET(request: Request) {
  const [pengaturan, user] = await Promise.all([getPengaturan(), identifikasi()]);
  const penanda = user ? await ambilPenanda(user.id) : null;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon";
  const kunci = user ? `soal:u:${user.id}` : `soal:${ip}`;
  const bonus = user ? (await bonusUntuk(user.id, pengaturan)).total : 0;
  const batas = user
    ? penanda?.diblokir
      ? 0
      : (penanda?.kuotaHarian ?? pengaturan.kuotaLogin) + bonus
    : pengaturan.kuotaTamu;
  const terpakai = (await peekUsage([kunci]))[kunci] ?? 0;
  return Response.json(
    { masuk: user !== null, terpakai, batas, bonus },
    { headers: { "Cache-Control": "no-store" } },
  );
}
