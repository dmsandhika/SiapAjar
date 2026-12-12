import { wajibAdmin } from "@/lib/admin";
import type { DaftarPengguna, PenggunaAdmin, PeranDaftar } from "@/lib/admin-schemas";
import { kunciPakai } from "@/lib/hak";
import { paketAktifBanyak } from "@/lib/langganan";
import { getPaketLengkap } from "@/lib/paket";
import { peekUsage } from "@/lib/rate-limit";
import { hitungBonus } from "@/lib/referral-hitung";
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

  // Referral: siapa mengundang siapa (tabel baru; kosong bila migrasinya belum dijalankan).
  const ref = await db.from("referral").select("pengundang_id,diundang_id,diberi_at").limit(5000);
  const refRows = ref.error ? [] : (ref.data as { pengundang_id: string; diundang_id: string; diberi_at: string | null }[]);
  const emailById = new Map(daftar.data.users.map((u) => [u.id, u.email ?? ""]));
  const undangan = new Map<string, { semua: number; aktif: number }>();
  const diundangMap = new Map<string, { oleh: string; aktif: boolean }>();
  for (const r of refRows) {
    const c = undangan.get(r.pengundang_id) ?? { semua: 0, aktif: 0 };
    c.semua += 1;
    if (r.diberi_at) c.aktif += 1;
    undangan.set(r.pengundang_id, c);
    diundangMap.set(r.diundang_id, { oleh: emailById.get(r.pengundang_id) ?? "", aktif: !!r.diberi_at });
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
        batas: 0,
        bonus: hitungBonus(undangan.get(u.id)?.aktif ?? 0, pengaturan).total,
        diundangOleh: diundangMap.get(u.id)?.oleh || null,
        jumlahUndangan: undangan.get(u.id)?.semua ?? 0,
        paket: null as PenggunaAdmin["paket"],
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
  // Penagihan nyala: pemakaian dihitung per 30 hari dengan kunci sendiri, batasnya jatah paket.
  const periode = pengaturan.penagihanAktif ? "bulan" : "minggu";
  const kunci = (id: string) => kunciPakai("soal", id, "", periode);
  const [pakai, paketAktif, { paket: semuaPaket }] = await Promise.all([
    peekUsage(potong.map((u) => kunci(u.id))),
    paketAktifBanyak(potong.map((u) => u.id)),
    getPaketLengkap(),
  ]);
  const paketBawaan = semuaPaket.find((p) => p.bawaan) ?? semuaPaket[0];
  const kuotaBawaan = paketBawaan.kuotaSoal;
  const bawaanReferral = paketBawaan.bolehReferral;
  for (const u of potong) {
    u.pemakaian = pakai[kunci(u.id)] ?? 0;
    const a = paketAktif.get(u.id);
    u.paket = a ? { id: a.id, nama: a.nama, berakhir: a.berakhir } : null;
    const dasar = pengaturan.penagihanAktif ? (a?.kuotaSoal ?? kuotaBawaan) : (u.kuotaHarian ?? pengaturan.kuotaLogin);
    // Penagihan nyala: bonus referral hanya untuk paket yang mengizinkannya.
    if (pengaturan.penagihanAktif && !(a ? a.bolehReferral : bawaanReferral)) u.bonus = 0;
    u.batas = dasar + u.bonus;
  }

  const data: DaftarPengguna = {
    peran,
    jumlahPengguna: akun.length - jumlahAdmin,
    jumlahAdmin,
    total: semua.length,
    halaman,
    perHalaman: PER_HALAMAN,
    kuotaLogin: pengaturan.kuotaLogin,
    penagihanAktif: pengaturan.penagihanAktif,
    pengguna: potong,
  };
  return Response.json({ ok: true, data });
}
