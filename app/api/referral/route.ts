import { ambilPenanda, identifikasi } from "@/lib/admin";
import { hakKlien } from "@/lib/hak";
import { ringkasanReferral } from "@/lib/referral";
import { getPengaturan } from "@/lib/settings";

/** Kode undangan, jumlah teman, dan tambahan jatah milik akun yang sedang login. */
export async function GET() {
  const [user, p] = await Promise.all([identifikasi(), getPengaturan()]);
  const tanpaCache = { "Cache-Control": "no-store" };
  if (!user) return Response.json({ ok: false, error: "Silakan masuk dulu." }, { status: 401, headers: tanpaCache });
  if (!p.referralAktif) return Response.json({ ok: true, aktif: false }, { headers: tanpaCache });
  const pengaturan = { bonusPengundang: p.bonusPengundang, bonusMaks: p.bonusMaks, diskonDiundang: p.diskonDiundang };
  // Paket yang tidak mengizinkan referral (mis. Gratis): tidak ada kode, hanya keterangan paket mana yang membukanya.
  const hak = await hakKlien(user, await ambilPenanda(user.id));
  if (!hak.bolehReferral) {
    return Response.json({ ok: true, aktif: true, terbuka: false, syarat: hak.naikKe.referral, pengaturan }, { headers: tanpaCache });
  }
  const r = await ringkasanReferral(user.id, p);
  if (!r) return Response.json({ ok: true, aktif: false }, { headers: tanpaCache });
  return Response.json({ ok: true, aktif: true, terbuka: true, ...r, pengaturan }, { headers: tanpaCache });
}
