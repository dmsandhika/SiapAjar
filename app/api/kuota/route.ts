import { ambilPenanda, identifikasi } from "@/lib/admin";
import { hakUntuk, kunciPakai } from "@/lib/hak";
import { peekUsage } from "@/lib/rate-limit";
import { langgananAktifUser } from "@/lib/langganan";
import { bonusUntuk } from "@/lib/referral";
import { getPengaturan } from "@/lib/settings";

/**
 * Pemakaian kuota pembuatan soal untuk yang sedang melihat (akun jika login, kalau tidak per IP).
 * Hanya membaca hitungan; tidak menambah pemakaian. Kunci dan batas harus sama dengan /api/soal.
 */
export async function GET(request: Request) {
  const [pengaturan, user] = await Promise.all([getPengaturan(), identifikasi()]);
  const penanda = user ? await ambilPenanda(user.id) : null;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon";
  const hak = await hakUntuk(user, penanda);
  const kunci = kunciPakai("soal", user?.id ?? null, ip, hak.periode);
  const bonus = user ? (await bonusUntuk(user.id, pengaturan, hak.bolehReferral)).total : 0;
  const batas = user && penanda?.diblokir ? 0 : hak.kuotaDasar + bonus;
  const kunciRpm = kunciPakai("rpm", user?.id ?? null, ip, hak.periode);
  const pakai = await peekUsage([kunci, kunciRpm]);
  const terpakai = pakai[kunci] ?? 0;
  // RPM punya jatah dan hitungan sendiri (tanpa bonus undangan).
  const rpm = { terpakai: pakai[kunciRpm] ?? 0, batas: user && penanda?.diblokir ? 0 : hak.kuotaRpm, termasuk: !hak.penagihanAktif || hak.kuotaRpm > 0 };
  // Tanggal berakhir hanya untuk paket berbayar yang sedang berlaku.
  const paketBerakhir = user && hak.paket && !hak.paket.bawaan ? ((await langgananAktifUser(user.id))?.berakhir ?? null) : null;
  return Response.json(
    { masuk: user !== null, terpakai, batas, rpm, bonus, periode: hak.periode, paketNama: hak.paket?.nama ?? null, paketBawaan: hak.paket?.bawaan ?? false, paketBerakhir },
    { headers: { "Cache-Control": "no-store" } },
  );
}
