import { wajibAdmin } from "@/lib/admin";
import type { TungguAdmin } from "@/lib/admin-schemas";
import { getAdminClient } from "@/lib/supabase/admin";

type Row = { id: string; email: string; minat: string[] | null; dibuat: string };

/** Siapa yang menunggu fitur baru, dan fitur apa yang paling diminati. */
export async function GET(request: Request) {
  const auth = await wajibAdmin(request);
  if ("response" in auth) return auth.response;
  const db = getAdminClient();
  if (!db) return Response.json({ ok: false, error: "Supabase belum dikonfigurasi." }, { status: 503 });

  const { data, error } = await db
    .from("daftar_tunggu")
    .select("id,email,minat,dibuat")
    .order("dibuat", { ascending: false })
    .limit(2000);
  if (error) {
    return Response.json(
      { ok: false, error: "Gagal membaca daftar tunggu. Pastikan SQL daftar tunggu sudah dijalankan di Supabase." },
      { status: 500 },
    );
  }
  const rows = (data ?? []) as unknown as Row[];
  const perMinat: Record<string, number> = {};
  for (const r of rows) for (const k of r.minat ?? []) perMinat[k] = (perMinat[k] ?? 0) + 1;
  const hasil: TungguAdmin = {
    total: rows.length,
    perMinat,
    daftar: rows.map((r) => ({ id: r.id, email: r.email, minat: r.minat ?? [], dibuat: r.dibuat })),
  };
  return Response.json({ ok: true, data: hasil });
}
