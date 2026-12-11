import { wajibAdmin } from "@/lib/admin";
import type { DaftarPengguna, PenggunaAdmin, PeranDaftar } from "@/lib/admin-schemas";
import { peekUsage } from "@/lib/rate-limit";
import { getPengaturan } from "@/lib/settings";
import { getAdminClient } from "@/lib/supabase/admin";

const PER_HALAMAN = 25;
// Untuk skala awal: ambil sampai 1000 akun lalu saring/halaman di server.
const AMBIL_MAKS = 1000;

type ProfilRow = {
  id: string;
  is_admin: boolean;
  kuota_harian: number | null;
  diblokir: boolean;
  sekolah: string;
};

export async function GET(request: Request) {
  const auth = await wajibAdmin(request);
  if ("response" in auth) return auth.response;
  const db = getAdminClient();
  if (!db) return Response.json({ ok: false, error: "Supabase belum dikonfigurasi." }, { status: 503 });

  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 100);
  const peran: PeranDaftar = url.searchParams.get("peran") === "admin" ? "admin" : "pengguna";
  const halaman = Math.max(1, Number.parseInt(url.searchParams.get("halaman") ?? "1", 10) || 1);

  const [daftar, profil, pengaturan] = await Promise.all([
    db.auth.admin.listUsers({ page: 1, perPage: AMBIL_MAKS }),
    db.from("profiles").select("id,is_admin,kuota_harian,diblokir,sekolah").range(0, AMBIL_MAKS - 1),
    getPengaturan(),
  ]);
  if (daftar.error) {
    console.warn("[admin] listUsers gagal:", daftar.error.message);
    return Response.json({ ok: false, error: "Gagal membaca daftar pengguna." }, { status: 500 });
  }
  if (profil.error) {
    console.warn("[admin] profiles gagal:", profil.error.message);
    return Response.json(
      { ok: false, error: "Gagal membaca profil. Pastikan SQL admin sudah dijalankan." },
      { status: 500 },
    );
  }

  const profilById = new Map((profil.data as unknown as ProfilRow[]).map((p) => [p.id, p]));
  const akun = daftar.data.users
    .map((u) => {
      const p = profilById.get(u.id);
      const meta = (u.user_metadata ?? {}) as Record<string, unknown>;
      const email = u.email ?? "";
      const nama =
        (typeof meta.full_name === "string" && meta.full_name) ||
        (typeof meta.name === "string" && meta.name) ||
        email.split("@")[0] ||
        "";
      return {
        id: u.id,
        email,
        nama,
        provider: String(u.app_metadata?.provider ?? "email"),
        dibuat: u.created_at,
        terakhirMasuk: u.last_sign_in_at ?? null,
        belumKonfirmasi: !u.email_confirmed_at && !u.confirmed_at,
        isAdmin: p?.is_admin === true,
        diblokir: p?.diblokir === true,
        kuotaHarian: typeof p?.kuota_harian === "number" ? p.kuota_harian : null,
        sekolah: p?.sekolah ?? "",
        pemakaian: 0,
      } satisfies PenggunaAdmin;
    })
    .sort((a, b) => b.dibuat.localeCompare(a.dibuat));

  // Admin dan pengguna biasa ditampilkan di tab terpisah.
  const jumlahAdmin = akun.filter((u) => u.isAdmin).length;
  const semua = akun
    .filter((u) => u.isAdmin === (peran === "admin"))
    .filter((u) => !q || u.email.toLowerCase().includes(q) || u.nama.toLowerCase().includes(q) || u.sekolah.toLowerCase().includes(q))
    .sort((a, b) => b.dibuat.localeCompare(a.dibuat));

  const potong = semua.slice((halaman - 1) * PER_HALAMAN, halaman * PER_HALAMAN);
  const pakai = await peekUsage(potong.map((u) => `soal:u:${u.id}`));
  for (const u of potong) u.pemakaian = pakai[`soal:u:${u.id}`] ?? 0;

  const data: DaftarPengguna = {
    peran,
    jumlahPengguna: akun.length - jumlahAdmin,
    jumlahAdmin,
    total: semua.length,
    halaman,
    perHalaman: PER_HALAMAN,
    kuotaLogin: pengaturan.kuotaLogin,
    pengguna: potong,
  };
  return Response.json({ ok: true, data });
}
