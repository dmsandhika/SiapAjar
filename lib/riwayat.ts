import "server-only";
import { getAdminClient } from "@/lib/supabase/admin";
import type { SoalInput, SoalOutput } from "@/lib/schemas";

/** Riwayat per guru dibatasi; yang paling lama dihapus otomatis. */
export const RIWAYAT_MAKS = 30;

/**
 * Simpan soal yang baru dibuat ke akun guru. Memakai secret key karena pengguna
 * sengaja tidak punya hak insert (lihat migrasi soal_tersimpan).
 * Gagal menyimpan (tabel belum dibuat, DB gangguan) tidak boleh menggagalkan
 * pembuatan soal: hasil tetap dikirim ke guru, hanya tidak masuk riwayat.
 */
export async function simpanRiwayat(
  userId: string,
  input: SoalInput,
  hasil: SoalOutput,
): Promise<string | null> {
  const db = getAdminClient();
  if (!db) return null;
  try {
    const { data, error } = await db
      .from("soal_tersimpan")
      .insert({
        user_id: userId,
        judul: hasil.judul.slice(0, 200),
        mapel: input.mapel,
        jenjang: input.jenjang,
        kelas: input.kelas,
        topik: input.topik,
        jumlah: input.jumlah,
        input,
        hasil,
      })
      .select("id")
      .single();
    if (error || !data) {
      console.warn("[riwayat] gagal menyimpan:", error?.message);
      return null;
    }

    // Pangkas yang melebihi batas (urut terbaru dulu, buang sisanya).
    const { data: lama } = await db
      .from("soal_tersimpan")
      .select("id")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .range(RIWAYAT_MAKS, RIWAYAT_MAKS + 200);
    const buang = (lama ?? []).map((r: { id: string }) => r.id);
    if (buang.length) await db.from("soal_tersimpan").delete().in("id", buang);

    return data.id as string;
  } catch (err) {
    console.warn("[riwayat] gagal menyimpan:", err instanceof Error ? err.message : err);
    return null;
  }
}
