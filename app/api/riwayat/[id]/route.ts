import { asalSama, identifikasi } from "@/lib/admin";
import { gagal } from "@/lib/akses-soal";
import { makeSoalOutputSchema, soalInputSchema } from "@/lib/schemas";
import { getAdminClient } from "@/lib/supabase/admin";

/**
 * Perbarui isi soal tersimpan (setelah guru mengedit atau mengganti satu soal).
 * Pengguna tidak punya hak update di tabel, jadi lewat server: pemilik diperiksa,
 * dan isi divalidasi terhadap isian form yang tersimpan (jumlah dan jenis soal tidak boleh bergeser).
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!asalSama(request)) return gagal(403, "Permintaan ditolak.");
  const user = await identifikasi();
  if (!user) return gagal(401, "Silakan masuk dulu.");
  const db = getAdminClient();
  if (!db) return gagal(503, "Penyimpanan belum aktif.");

  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return gagal(404, "Soal tidak ditemukan.");

  let body: { hasil?: unknown };
  try {
    body = await request.json();
  } catch {
    return gagal(400, "Permintaan tidak valid.");
  }

  const { data: baris, error } = await db
    .from("soal_tersimpan")
    .select("input")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) return gagal(500, "Gagal membaca soal.");
  if (!baris) return gagal(404, "Soal tidak ditemukan.");

  const input = soalInputSchema.safeParse(baris.input);
  if (!input.success) return gagal(409, "Data soal ini tidak bisa diperbarui.");
  const hasil = makeSoalOutputSchema(input.data).safeParse(body.hasil);
  if (!hasil.success) return gagal(400, "Isi soal tidak valid.");

  const { error: errUbah } = await db
    .from("soal_tersimpan")
    .update({ hasil: hasil.data, judul: hasil.data.judul.slice(0, 200) })
    .eq("id", id)
    .eq("user_id", user.id);
  if (errUbah) return gagal(500, "Gagal menyimpan perubahan.");
  return Response.json({ ok: true });
}
