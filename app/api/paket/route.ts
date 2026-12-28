import { ambilPenanda, identifikasi } from "@/lib/admin";
import { langgananAktifUser } from "@/lib/langganan";
import { getPaketLengkap } from "@/lib/paket";
import { getKunciAktif } from "@/lib/pembayaran-kunci";
import { daftarPesananUser } from "@/lib/pesanan";
import { diskonUntuk } from "@/lib/referral";
import type { DataPaket } from "@/lib/pesanan-schemas";
import { getPengaturan } from "@/lib/settings";

/** Bahan halaman Paket: paket yang ditawarkan, paket pengguna saat ini, dan pesanan terakhirnya. */
export async function GET() {
  const [{ penagihanAktif }, { paket }, user, kunci] = await Promise.all([getPengaturan(), getPaketLengkap(), identifikasi(), getKunciAktif()]);
  const penanda = user ? await ambilPenanda(user.id) : null;
  const tampil = paket
    .filter((p) => p.aktif && (p.bawaan || p.hargaBulan > 0 || p.hargaSemester > 0))
    .map((p) => ({ id: p.id, nama: p.nama, deskripsi: p.deskripsi, hargaBulan: p.hargaBulan, hargaSemester: p.hargaSemester, maksSoal: p.maksSoal, keunggulan: p.keunggulan, bawaan: p.bawaan }));
  const data: DataPaket = {
    penagihanAktif,
    diskonPersen: user ? await diskonUntuk(user.id) : 0,
    bisaBeli: penagihanAktif || penanda?.isAdmin === true,
    pembayaranSiap: kunci.serverKey !== "",
    masuk: user !== null,
    paket: tampil,
    saatIni: user ? await langgananAktifUser(user.id) : null,
    pesanan: user ? await daftarPesananUser(user.id) : [],
  };
  return Response.json({ ok: true, data }, { headers: { "Cache-Control": "no-store" } });
}
