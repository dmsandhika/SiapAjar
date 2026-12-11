import { catatAudit, wajibAdmin } from "@/lib/admin";
import { pengaturanSchema } from "@/lib/admin-schemas";
import { getPengaturan, simpanPengaturan } from "@/lib/settings";

export async function GET(request: Request) {
  const auth = await wajibAdmin(request);
  if ("response" in auth) return auth.response;
  return Response.json({ ok: true, data: await getPengaturan() });
}

export async function PUT(request: Request) {
  const auth = await wajibAdmin(request);
  if ("response" in auth) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Permintaan tidak valid." }, { status: 400 });
  }
  const parsed = pengaturanSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Isian tidak valid." },
      { status: 400 },
    );
  }

  const sebelum = await getPengaturan();
  try {
    await simpanPengaturan(parsed.data, auth.admin.id);
  } catch (e) {
    console.warn("[admin] simpan pengaturan gagal:", e instanceof Error ? e.message : e);
    return Response.json(
      { ok: false, error: "Gagal menyimpan. Pastikan SQL admin sudah dijalankan di Supabase." },
      { status: 500 },
    );
  }
  const ubah = (Object.keys(parsed.data) as (keyof typeof parsed.data)[])
    .filter((k) => parsed.data[k] !== sebelum[k])
    .map((k) => `${k}: ${String(sebelum[k])} -> ${String(parsed.data[k])}`)
    .join("; ");
  await catatAudit(auth.admin, "ubah_pengaturan", {}, ubah.slice(0, 500));
  return Response.json({ ok: true, data: parsed.data });
}
