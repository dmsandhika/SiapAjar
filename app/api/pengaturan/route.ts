import { getPengaturan } from "@/lib/settings";

/** Pengaturan yang boleh dilihat publik (banner dan status pendaftaran). Tanpa kuota. */
export async function GET() {
  const p = await getPengaturan();
  return Response.json(
    {
      banner: p.bannerAktif && p.bannerTeks ? p.bannerTeks : null,
      pendaftaranDibuka: p.pendaftaranDibuka,
      referralAktif: p.referralAktif,
      diskonDiundang: p.diskonDiundang,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
