import { catatAudit, wajibAdmin } from "@/lib/admin";
import { getPaketLengkap, hapusPaket, simpanPaket } from "@/lib/paket";
import { paketInputSchema } from "@/lib/paket-schemas";

const galat = (status: number, error: string) => Response.json({ ok: false, error }, { status });

export async function GET(request: Request) {
  const auth = await wajibAdmin(request);
  if ("response" in auth) return auth.response;
  return Response.json({ ok: true, data: await getPaketLengkap(true) });
}

/** PUT = ubah paket yang ada; POST = buat paket baru. Keduanya mengembalikan daftar terbaru. */
async function tulis(request: Request, buatBaru: boolean) {
  const auth = await wajibAdmin(request);
  if ("response" in auth) return auth.response;
  const body = await request.json().catch(() => null);
  const parsed = paketInputSchema.safeParse(body);
  if (!parsed.success) return galat(400, parsed.error.issues[0]?.message ?? "Isian tidak valid.");
  const hasil = await simpanPaket(parsed.data, buatBaru);
  if (!hasil.ok) return galat(hasil.status ?? 400, hasil.error);
  const p = parsed.data;
  await catatAudit(
    auth.admin,
    buatBaru ? "tambah_paket" : "ubah_paket",
    {},
    `${p.id}: harga ${p.hargaBulan}/${p.hargaSemester}, soal ${p.kuotaSoal}, rpm ${p.kuotaRpm}, ${p.aktif ? "aktif" : "nonaktif"}`,
  );
  return Response.json({ ok: true, data: await getPaketLengkap(true) });
}

export const PUT = (request: Request) => tulis(request, false);
export const POST = (request: Request) => tulis(request, true);

export async function DELETE(request: Request) {
  const auth = await wajibAdmin(request);
  if ("response" in auth) return auth.response;
  const id = new URL(request.url).searchParams.get("id") ?? "";
  const hasil = await hapusPaket(id);
  if (!hasil.ok) return galat(hasil.status ?? 400, hasil.error);
  await catatAudit(auth.admin, "hapus_paket", {}, id);
  return Response.json({ ok: true, data: await getPaketLengkap(true) });
}
