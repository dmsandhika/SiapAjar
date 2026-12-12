import { signatureValid, type TransaksiMidtrans } from "@/lib/midtrans";
import { prosesNotifikasi } from "@/lib/pesanan";

/**
 * Webhook Midtrans (Payment Notification URL). Dipanggil Midtrans, bukan browser, jadi tanpa cek asal.
 * Keamanan: tanda tangan notifikasi diperiksa dengan server key, lalu status dibaca ulang langsung dari Midtrans.
 * Jawaban 200 = diterima; 5xx = Midtrans mengulang pengiriman.
 */
export async function POST(request: Request) {
  let n: TransaksiMidtrans;
  try {
    n = (await request.json()) as TransaksiMidtrans;
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }
  if (!n || typeof n !== "object") return Response.json({ ok: false }, { status: 400 });
  const hasil = await prosesNotifikasi(n, (kunci) => signatureValid(n, kunci));
  return Response.json(hasil.body, { status: hasil.status });
}
