import "server-only";
import type { LkpdDokumen } from "@/lib/lkpd/schemas";
import { getAdminClient } from "@/lib/supabase/admin";

/**
 * Menyimpan LKPD di samping RPM milik `userId` (satu baris per pertemuan, yang lama ditimpa).
 * Mengembalikan true bila tersimpan. Kegagalan (RPM bukan milik akun ini, tabel belum dibuat, gangguan database)
 * tidak menggagalkan pembuatan LKPD, hanya tidak masuk Riwayat.
 */
export async function simpanLkpd(userId: string, rpmId: string, hasil: LkpdDokumen): Promise<boolean> {
  const db = getAdminClient();
  if (!db) return false;
  try {
    const { data: rpm, error: e1 } = await db.from("rpm_tersimpan").select("id").eq("id", rpmId).eq("user_id", userId).maybeSingle();
    if (e1 || !rpm) return false;
    const { error } = await db
      .from("lkpd_tersimpan")
      .upsert({ user_id: userId, rpm_id: rpmId, pertemuan: hasil.identitas.pertemuan, hasil, created_at: new Date().toISOString() }, { onConflict: "rpm_id,pertemuan" });
    if (error) {
      console.warn("[lkpd] gagal menyimpan:", error.message);
      return false;
    }
    return true;
  } catch (e) {
    console.warn("[lkpd] gagal menyimpan:", e instanceof Error ? e.message : e);
    return false;
  }
}
