import "server-only";
import { getAdminClient } from "@/lib/supabase/admin";
import { getServerClient } from "@/lib/supabase/server";

export type Identitas = { id: string; email: string };
// Catatan: nama `kuotaHarian` / kolom `kuota_harian` dipertahankan; artinya kini kuota per 7 hari.
export type Penanda = { isAdmin: boolean; kuotaHarian: number | null; diblokir: boolean };

const PENANDA_BAWAAN: Penanda = { isAdmin: false, kuotaHarian: null, diblokir: false };

/** Pengguna yang sedang login (diverifikasi ke server Auth), atau null untuk tamu. */
export async function identifikasi(): Promise<Identitas | null> {
  const supabase = await getServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? "" };
}

/**
 * Status admin / blokir / kuota khusus dari tabel profiles.
 * Gagal membaca = tidak admin, tidak diblokir (guru jangan sampai terkunci karena gangguan DB).
 */
export async function ambilPenanda(userId: string): Promise<Penanda> {
  const admin = getAdminClient();
  if (!admin) return PENANDA_BAWAAN;
  const { data, error } = await admin
    .from("profiles")
    .select("is_admin,kuota_harian,diblokir")
    .eq("id", userId)
    .maybeSingle();
  if (error) {
    console.warn("[admin] gagal membaca profiles:", error.message);
    return PENANDA_BAWAAN;
  }
  const r = data as { is_admin?: boolean; kuota_harian?: number | null; diblokir?: boolean } | null;
  return {
    isAdmin: r?.is_admin === true,
    kuotaHarian: typeof r?.kuota_harian === "number" ? r.kuota_harian : null,
    diblokir: r?.diblokir === true,
  };
}

const tolak = (status: number, error: string) => Response.json({ ok: false, error }, { status });

/** Permintaan tulis harus berasal dari situs ini sendiri (lapisan tambahan di atas SameSite). */
export function asalSama(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Gerbang semua endpoint admin. Mengembalikan admin yang sah, atau Response penolakan. */
export async function wajibAdmin(
  request: Request,
): Promise<{ admin: Identitas } | { response: Response }> {
  if (request.method !== "GET" && !asalSama(request)) {
    return { response: tolak(403, "Permintaan ditolak.") };
  }
  const id = await identifikasi();
  if (!id) return { response: tolak(401, "Silakan masuk dulu.") };
  const penanda = await ambilPenanda(id.id);
  if (!penanda.isAdmin) return { response: tolak(403, "Anda tidak punya akses admin.") };
  return { admin: id };
}

export async function catatAudit(
  admin: Identitas,
  aksi: string,
  target: { id?: string; email?: string } = {},
  detail = "",
) {
  const db = getAdminClient();
  if (!db) return;
  const { error } = await db.from("admin_audit").insert({
    admin_id: admin.id,
    admin_email: admin.email,
    aksi,
    target_id: target.id ?? null,
    target_email: target.email ?? "",
    detail,
  });
  if (error) console.warn("[admin] gagal mencatat audit:", error.message);
}
