import { catatAudit, wajibAdmin } from "@/lib/admin";
import { kunciBayarSchema } from "@/lib/pembayaran-schemas";
import { simpanKunci, statusKunci } from "@/lib/pembayaran-kunci";

const galat = (status: number, error: string) => Response.json({ ok: false, error }, { status });

export async function GET(request: Request) {
  const auth = await wajibAdmin(request);
  if ("response" in auth) return auth.response;
  return Response.json({ ok: true, data: await statusKunci() });
}

export async function PUT(request: Request) {
  const auth = await wajibAdmin(request);
  if ("response" in auth) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return galat(400, "Permintaan tidak valid.");
  }
  const parsed = kunciBayarSchema.safeParse(body);
  if (!parsed.success) return galat(400, parsed.error.issues[0]?.message ?? "Isian tidak valid.");

  const hasil = await simpanKunci(parsed.data, auth.admin.id);
  if (!hasil.ok) return galat(400, hasil.error);
  // Audit hanya mencatat bagian mana yang berubah, tidak pernah isi kuncinya.
  if (hasil.diubah.length) await catatAudit(auth.admin, "ubah_kunci_pembayaran", {}, hasil.diubah.join("; ").slice(0, 500));
  return Response.json({ ok: true, data: await statusKunci() });
}
