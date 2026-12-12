import { wajibAdmin } from "@/lib/admin";
import { daftarPesananAdmin } from "@/lib/pesanan";

export async function GET(request: Request) {
  const auth = await wajibAdmin(request);
  if ("response" in auth) return auth.response;
  return Response.json({ ok: true, data: await daftarPesananAdmin(30) });
}
