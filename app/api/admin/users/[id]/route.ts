import { z } from "zod";
import { catatAudit, wajibAdmin } from "@/lib/admin";
import { aksiPenggunaSchema } from "@/lib/admin-schemas";
import { kunciPakai } from "@/lib/hak";
import { resetUsage } from "@/lib/rate-limit";
import { getAdminClient } from "@/lib/supabase/admin";

const fail = (status: number, error: string) => Response.json({ ok: false, error }, { status });

// Dianggap "selamanya" (~100 tahun) untuk pemblokiran di Supabase Auth.
const BLOKIR_SELAMANYA = "876000h";

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await wajibAdmin(request);
  if ("response" in auth) return auth.response;
  const db = getAdminClient();
  if (!db) return fail(503, "Supabase belum dikonfigurasi.");

  const idParsed = z.guid().safeParse((await ctx.params).id);
  if (!idParsed.success) return fail(400, "ID pengguna tidak valid.");
  const id = idParsed.data;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "Permintaan tidak valid.");
  }
  const parsed = aksiPenggunaSchema.safeParse(body);
  if (!parsed.success) return fail(400, "Aksi tidak dikenal.");
  const aksi = parsed.data;

  const target = await db.auth.admin.getUserById(id);
  if (target.error || !target.data.user) return fail(404, "Pengguna tidak ditemukan.");
  const email = target.data.user.email ?? "";

  const { data: profil, error: profilErr } = await db
    .from("profiles")
    .select("is_admin")
    .eq("id", id)
    .maybeSingle();
  if (profilErr) return fail(500, "Gagal membaca profil. Pastikan SQL admin sudah dijalankan.");
  const targetAdmin = (profil as { is_admin?: boolean } | null)?.is_admin === true;

  // Pengaman: jangan sampai admin mengunci dirinya sendiri atau menghapus admin tanpa sengaja.
  if (id === auth.admin.id && ["blokir", "hapus", "cabut_admin"].includes(aksi.aksi)) {
    return fail(400, "Aksi ini tidak bisa dilakukan pada akun Anda sendiri.");
  }
  if (targetAdmin && ["blokir", "hapus"].includes(aksi.aksi)) {
    return fail(400, "Cabut status admin dulu sebelum memblokir atau menghapus akun ini.");
  }

  const ubahProfil = async (kolom: Record<string, unknown>) => {
    const { error } = await db.from("profiles").upsert({ id, ...kolom });
    if (error) throw new Error(error.message);
  };

  try {
    let detail = "";
    switch (aksi.aksi) {
      case "blokir": {
        await ubahProfil({ diblokir: true });
        const r = await db.auth.admin.updateUserById(id, { ban_duration: BLOKIR_SELAMANYA });
        if (r.error) throw new Error(r.error.message);
        break;
      }
      case "buka_blokir": {
        await ubahProfil({ diblokir: false });
        const r = await db.auth.admin.updateUserById(id, { ban_duration: "none" });
        if (r.error) throw new Error(r.error.message);
        break;
      }
      case "jadikan_admin":
        await ubahProfil({ is_admin: true });
        break;
      case "cabut_admin":
        await ubahProfil({ is_admin: false });
        break;
      case "kuota":
        await ubahProfil({ kuota_harian: aksi.kuota });
        detail = aksi.kuota === null ? "ikuti kuota umum" : `${aksi.kuota} per minggu`;
        break;
      case "reset_pemakaian":
        // Hitungan mingguan (beta) dan bulanan (paket) sama-sama dikosongkan.
        for (const periode of ["minggu", "bulan"] as const) {
          await resetUsage(kunciPakai("soal", id, "", periode));
          await resetUsage(kunciPakai("ganti", id, "", periode));
          await resetUsage(kunciPakai("rpm", id, "", periode));
          await resetUsage(kunciPakai("lkpd", id, "", periode));
        }
        break;
      case "hapus": {
        const r = await db.auth.admin.deleteUser(id);
        if (r.error) throw new Error(r.error.message);
        break;
      }
    }
    await catatAudit(auth.admin, aksi.aksi, { id, email }, detail);
    return Response.json({ ok: true });
  } catch (e) {
    console.warn("[admin] aksi gagal:", aksi.aksi, e instanceof Error ? e.message : e);
    return fail(500, "Aksi gagal dijalankan.");
  }
}
