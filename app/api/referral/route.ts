import { identifikasi } from "@/lib/admin";
import { ringkasanReferral } from "@/lib/referral";
import { getPengaturan } from "@/lib/settings";

/** Kode undangan, jumlah teman, dan bonus milik akun yang sedang login. */
export async function GET() {
  const [user, p] = await Promise.all([identifikasi(), getPengaturan()]);
  const tanpaCache = { "Cache-Control": "no-store" };
  if (!user) return Response.json({ ok: false, error: "Silakan masuk dulu." }, { status: 401, headers: tanpaCache });
  if (!p.referralAktif) return Response.json({ ok: true, aktif: false }, { headers: tanpaCache });
  const r = await ringkasanReferral(user.id, p);
  if (!r) return Response.json({ ok: true, aktif: false }, { headers: tanpaCache });
  return Response.json(
    {
      ok: true,
      aktif: true,
      ...r,
      pengaturan: { bonusPengundang: p.bonusPengundang, bonusDiundang: p.bonusDiundang, bonusMaks: p.bonusMaks },
    },
    { headers: tanpaCache },
  );
}
