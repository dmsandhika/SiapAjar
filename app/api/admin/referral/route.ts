import { wajibAdmin } from "@/lib/admin";
import type { ReferralAdmin } from "@/lib/admin-schemas";
import { getAdminClient } from "@/lib/supabase/admin";

type Row = { id: string; pengundang_id: string; diundang_id: string; dibuat: string; diberi_at: string | null };

/** Siapa mengundang siapa, dan pengundang teratas. Data kosong bila migrasi referral belum dijalankan. */
export async function GET(request: Request) {
  const auth = await wajibAdmin(request);
  if ("response" in auth) return auth.response;
  const db = getAdminClient();
  if (!db) return Response.json({ ok: false, error: "Supabase belum dikonfigurasi." }, { status: 503 });

  const [ref, daftar] = await Promise.all([
    db.from("referral").select("id,pengundang_id,diundang_id,dibuat,diberi_at").order("dibuat", { ascending: false }).limit(5000),
    db.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ]);
  if (ref.error) {
    return Response.json(
      { ok: false, error: "Gagal membaca data referral. Pastikan SQL referral sudah dijalankan di Supabase." },
      { status: 500 },
    );
  }
  if (daftar.error) return Response.json({ ok: false, error: "Gagal membaca daftar pengguna." }, { status: 500 });

  const rows = ref.data as unknown as Row[];
  const info = new Map(
    daftar.data.users.map((u) => {
      const meta = (u.user_metadata ?? {}) as Record<string, unknown>;
      const email = u.email ?? "";
      const nama =
        (typeof meta.full_name === "string" && meta.full_name) ||
        (typeof meta.name === "string" && meta.name) ||
        email.split("@")[0] ||
        "";
      return [u.id, { email, nama }];
    }),
  );
  const email = (id: string) => info.get(id)?.email ?? "(akun dihapus)";

  const hitung = new Map<string, { aktif: number; total: number }>();
  for (const r of rows) {
    const c = hitung.get(r.pengundang_id) ?? { aktif: 0, total: 0 };
    c.total += 1;
    if (r.diberi_at) c.aktif += 1;
    hitung.set(r.pengundang_id, c);
  }

  const data: ReferralAdmin = {
    total: rows.length,
    aktif: rows.filter((r) => r.diberi_at).length,
    teratas: [...hitung.entries()]
      .sort((a, b) => b[1].aktif - a[1].aktif || b[1].total - a[1].total)
      .slice(0, 5)
      .map(([id, c]) => ({ email: email(id), nama: info.get(id)?.nama ?? "", ...c })),
    terbaru: rows.slice(0, 100).map((r) => ({
      id: r.id,
      pengundang: email(r.pengundang_id),
      diundang: email(r.diundang_id),
      dibuat: r.dibuat,
      aktifSejak: r.diberi_at,
    })),
  };
  return Response.json({ ok: true, data });
}
