import { wajibAdmin } from "@/lib/admin";
import type { LogAudit, RingkasanAdmin } from "@/lib/admin-schemas";
import { getPengaturan } from "@/lib/settings";
import { getAdminClient } from "@/lib/supabase/admin";

const HARI7_MS = 7 * 24 * 60 * 60 * 1000;
const AMBIL_MAKS = 1000;

type LogRow = { id: number; waktu: string; admin_email: string; aksi: string; target_email: string; detail: string };

export async function GET(request: Request) {
  const auth = await wajibAdmin(request);
  if ("response" in auth) return auth.response;
  const db = getAdminClient();
  if (!db) return Response.json({ ok: false, error: "Supabase belum dikonfigurasi." }, { status: 503 });

  const sejak7 = new Date(Date.now() - HARI7_MS).toISOString();
  const [daftar, profil, pengaturan, ref, soalSemua, soal7, log, tunggu] = await Promise.all([
    db.auth.admin.listUsers({ page: 1, perPage: AMBIL_MAKS }),
    db.from("profiles").select("id,is_admin,diblokir").range(0, AMBIL_MAKS - 1),
    getPengaturan(),
    db.from("referral").select("diberi_at").limit(5000),
    db.from("soal_tersimpan").select("id", { count: "exact", head: true }),
    db.from("soal_tersimpan").select("id", { count: "exact", head: true }).gte("created_at", sejak7),
    db.from("admin_audit").select("id,waktu,admin_email,aksi,target_email,detail").order("waktu", { ascending: false }).limit(5),
    db.from("daftar_tunggu").select("id", { count: "exact", head: true }),
  ]);
  if (daftar.error || profil.error) {
    return Response.json({ ok: false, error: "Gagal membaca data pengguna." }, { status: 500 });
  }

  const p = new Map(
    (profil.data as unknown as { id: string; is_admin: boolean; diblokir: boolean }[]).map((r) => [r.id, r]),
  );
  const batas = Date.now() - HARI7_MS;
  const akun = daftar.data.users;
  const refRows = ref.error ? [] : (ref.data as { diberi_at: string | null }[]);

  const data: RingkasanAdmin = {
    pengguna: {
      total: akun.length,
      admin: akun.filter((u) => p.get(u.id)?.is_admin).length,
      baru7: akun.filter((u) => Date.parse(u.created_at) >= batas).length,
      aktif7: akun.filter((u) => u.last_sign_in_at && Date.parse(u.last_sign_in_at) >= batas).length,
      belumKonfirmasi: akun.filter((u) => !u.email_confirmed_at && !u.confirmed_at).length,
      diblokir: akun.filter((u) => p.get(u.id)?.diblokir).length,
    },
    // Tabel soal_tersimpan belum dibuat = 0 (jangan menggagalkan halaman).
    soal: { tersimpan: soalSemua.count ?? 0, dibuat7: soal7.count ?? 0 },
    // Tabel daftar_tunggu belum dibuat = 0.
    daftarTunggu: tunggu.error ? 0 : (tunggu.count ?? 0),
    referral: { undangan: refRows.length, aktif: refRows.filter((r) => r.diberi_at).length },
    status: {
      kuotaTamu: pengaturan.kuotaTamu,
      kuotaLogin: pengaturan.kuotaLogin,
      pendaftaranDibuka: pengaturan.pendaftaranDibuka,
      referralAktif: pengaturan.referralAktif,
      bannerAktif: pengaturan.bannerAktif,
    },
    pendaftarTerbaru: [...akun]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 5)
      .map((u) => {
        const meta = (u.user_metadata ?? {}) as Record<string, unknown>;
        const email = u.email ?? "";
        const nama =
          (typeof meta.full_name === "string" && meta.full_name) ||
          (typeof meta.name === "string" && meta.name) ||
          email.split("@")[0] ||
          "";
        return { id: u.id, nama, email, dibuat: u.created_at };
      }),
    logTerbaru: log.error
      ? []
      : (log.data as unknown as LogRow[]).map(
          (r): LogAudit => ({
            id: r.id,
            waktu: r.waktu,
            adminEmail: r.admin_email,
            aksi: r.aksi,
            targetEmail: r.target_email,
            detail: r.detail,
          }),
        ),
  };
  return Response.json({ ok: true, data });
}
