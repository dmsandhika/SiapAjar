import { wajibAdmin } from "@/lib/admin";
import { ujiKoneksi } from "@/lib/pembayaran-kunci";
import { MODE_BAYAR } from "@/lib/pembayaran-schemas";

export async function POST(request: Request) {
  const auth = await wajibAdmin(request);
  if ("response" in auth) return auth.response;
  const body = (await request.json().catch(() => null)) as { mode?: unknown } | null;
  const mode = MODE_BAYAR.find((m) => m === body?.mode);
  if (!mode) return Response.json({ ok: false, error: "Mode tidak dikenal." }, { status: 400 });
  return Response.json({ ok: true, data: await ujiKoneksi(mode) });
}
