import { identifikasi } from "@/lib/admin";
import { periksaPesanan } from "@/lib/pesanan";

const NO_STORE = { "Cache-Control": "no-store" };

/** Status satu pesanan milik pengguna yang login; menanyakan Midtrans bila masih menunggu. */
export async function GET(request: Request) {
  const user = await identifikasi();
  if (!user) return Response.json({ ok: false, error: "Silakan masuk dulu." }, { status: 401, headers: NO_STORE });
  const order = new URL(request.url).searchParams.get("order") ?? "";
  if (!/^SA-[0-9a-f]{20}$/.test(order)) return Response.json({ ok: false, error: "Pesanan tidak ditemukan." }, { status: 404, headers: NO_STORE });
  const h = await periksaPesanan(user.id, order);
  if (!h.ok) return Response.json({ ok: false, error: h.error }, { status: h.status, headers: NO_STORE });
  return Response.json({ ok: true, data: { pesanan: h.pesanan, sinkron: h.sinkron } }, { headers: NO_STORE });
}
