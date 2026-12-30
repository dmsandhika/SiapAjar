import { asalSama, identifikasi } from "@/lib/admin";
import { gagal } from "@/lib/akses-soal";
import { terapkanEdit } from "@/lib/rpm/edit";
import { bentukRpmDokumen, rpmInputSchema } from "@/lib/rpm/schemas";
import { makeSoalOutputSchema, soalInputSchema } from "@/lib/schemas";
import { getAdminClient } from "@/lib/supabase/admin";

/**
 * Perbarui isi soal atau RPM tersimpan (setelah guru mengedit). Pengguna tidak punya hak update di tabel, jadi lewat
 * server: pemilik diperiksa, dan isi divalidasi terhadap dokumen yang tersimpan.
 * - Soal (bawaan): jumlah dan jenis soal tidak boleh bergeser dari isian form yang tersimpan.
 * - RPM (`jenis: "rpm"`): hanya kolom teks dan durasi yang diambil dari kiriman (lib/rpm/edit.ts); struktur tetap
 *   seperti yang tersimpan, dan peringatan mutu dihitung ulang di server.
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!asalSama(request)) return gagal(403, "Permintaan ditolak.");
  const user = await identifikasi();
  if (!user) return gagal(401, "Silakan masuk dulu.");
  const db = getAdminClient();
  if (!db) return gagal(503, "Penyimpanan belum aktif.");

  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return gagal(404, "Soal tidak ditemukan.");

  let body: { hasil?: unknown; jenis?: unknown };
  try {
    body = await request.json();
  } catch {
    return gagal(400, "Permintaan tidak valid.");
  }
  if (body.jenis === "rpm") return perbaruiRpm(db, id, user.id, body.hasil);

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

async function perbaruiRpm(db: NonNullable<ReturnType<typeof getAdminClient>>, id: string, userId: string, usulan: unknown) {
  const { data: baris, error } = await db
    .from("rpm_tersimpan")
    .select("input,hasil")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) return gagal(500, "Gagal membaca RPM.");
  if (!baris) return gagal(404, "RPM tidak ditemukan.");

  const input = rpmInputSchema.safeParse(baris.input);
  if (!input.success || !bentukRpmDokumen(baris.hasil)) return gagal(409, "Data RPM ini tidak bisa diperbarui.");
  const r = terapkanEdit(baris.hasil, usulan, input.data.dimensi);
  if (!r.ok) return gagal(400, r.galat);

  const { error: errUbah } = await db.from("rpm_tersimpan").update({ hasil: r.hasil }).eq("id", id).eq("user_id", userId);
  if (errUbah) return gagal(500, "Gagal menyimpan perubahan.");
  return Response.json({ ok: true });
}
