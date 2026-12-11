import { wajibAdmin } from "@/lib/admin";
import type { LogAudit } from "@/lib/admin-schemas";
import { getAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const auth = await wajibAdmin(request);
  if ("response" in auth) return auth.response;
  const db = getAdminClient();
  if (!db) return Response.json({ ok: false, error: "Supabase belum dikonfigurasi." }, { status: 503 });

  const { data, error } = await db
    .from("admin_audit")
    .select("id,waktu,admin_email,aksi,target_email,detail")
    .order("waktu", { ascending: false })
    .limit(100);
  if (error) {
    return Response.json({ ok: false, error: "Gagal membaca log." }, { status: 500 });
  }
  const log: LogAudit[] = (data as unknown as {
    id: number;
    waktu: string;
    admin_email: string;
    aksi: string;
    target_email: string;
    detail: string;
  }[]).map((r) => ({
    id: r.id,
    waktu: r.waktu,
    adminEmail: r.admin_email,
    aksi: r.aksi,
    targetEmail: r.target_email,
    detail: r.detail,
  }));
  return Response.json({ ok: true, data: log });
}
