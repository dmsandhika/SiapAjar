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
      penagihanAktif: p.penagihanAktif,
      // Hanya ya/tidak (bukan angkanya): apakah tamu tanpa akun masih boleh mencoba.
      tamuBoleh: p.kuotaTamu > 0,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
