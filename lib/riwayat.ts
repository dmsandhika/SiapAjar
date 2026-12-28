import "server-only";
import { getAdminClient } from "@/lib/supabase/admin";
import type { RpmDokumen, RpmInput } from "@/lib/rpm/schemas";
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

/**
 * Simpan RPM yang baru dibuat ke akun guru (tabel rpm_tersimpan). Seperti soal: gagal menyimpan
 * (mis. tabel belum dibuat) tidak menggagalkan pembuatan RPM, hanya tidak masuk riwayat.
 */
export async function simpanRiwayatRpm(userId: string, input: RpmInput, hasil: RpmDokumen): Promise<string | null> {
  const db = getAdminClient();
  if (!db) return null;
  try {
    const { data, error } = await db
      .from("rpm_tersimpan")
      .insert({
        user_id: userId,
        judul: `RPM ${input.mapel}: ${input.topik}`.slice(0, 200),
        mapel: input.mapel,
        jenjang: input.jenjang,
        kelas: input.kelas,
        topik: input.topik,
        jumlah: input.jumlahPertemuan,
        input,
        hasil,
      })
      .select("id")
      .single();
    if (error || !data) {
      console.warn("[riwayat-rpm] gagal menyimpan:", error?.message);
      return null;
    }
    const { data: lama } = await db
      .from("rpm_tersimpan")
      .select("id")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .range(RIWAYAT_MAKS, RIWAYAT_MAKS + 200);
    const buang = (lama ?? []).map((r: { id: string }) => r.id);
    if (buang.length) await db.from("rpm_tersimpan").delete().in("id", buang);
    return data.id as string;
  } catch (err) {
    console.warn("[riwayat-rpm] gagal menyimpan:", err instanceof Error ? err.message : err);
    return null;
  }
}
