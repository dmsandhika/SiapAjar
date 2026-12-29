"use client";

import { useEffect, useState } from "react";
import { KUOTA_MAX, type AksiPengguna, type DaftarPengguna, type PenggunaAdmin, type PeranDaftar } from "@/lib/admin-schemas";
import { konfirmasi, notif } from "@/lib/notif";
import { useAuth } from "@/lib/supabase/auth-store";
import { adminFetch, tanggal, type ApiResult } from "./admin-api";
import { JudulHalaman } from "./halaman";
import { PaketPengguna } from "./paket-pengguna";

const btn =
  "h-9 cursor-pointer border-[1.5px] border-ink bg-paper px-3 text-sm font-bold text-ink hover:bg-pen-tint disabled:cursor-wait disabled:opacity-60";
const btnBahaya =
  "h-9 cursor-pointer border-[1.5px] border-redpen-text bg-paper px-3 text-sm font-bold text-redpen-text hover:bg-redpen-text hover:text-white disabled:cursor-wait disabled:opacity-60";

function Lencana({ children, bahaya }: { children: React.ReactNode; bahaya?: boolean }) {
  return (
    <span
      className={`inline-block border px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase ${
        bahaya ? "border-redpen-text text-redpen-text" : "border-ink text-ink"
      }`}
    >
      {children}
    </span>
  );
}

const PESAN_SUKSES: Record<AksiPengguna["aksi"], string> = {
  blokir: "Akun diblokir.",
  buka_blokir: "Blokir dibuka.",
  jadikan_admin: "Akun dijadikan admin.",
  cabut_admin: "Status admin dicabut.",
  kuota: "Kuota tersimpan.",
  reset_pemakaian: "Pemakaian direset.",
  hapus: "Akun dihapus.",
};

function Kelola({
  u,
  kuotaUmum,
  penagihanAktif,
  sendiri,
  onSelesai,
  onPaketBerubah,
}: {
  u: PenggunaAdmin;
  kuotaUmum: number;
  penagihanAktif: boolean;
  sendiri: boolean;
  onSelesai: () => void;
  onPaketBerubah: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [kuota, setKuota] = useState(u.kuotaHarian === null ? "" : String(u.kuotaHarian));

  async function jalankan(aksi: AksiPengguna) {
    setBusy(true);
    setError(null);
    const r = await adminFetch(`/api/admin/users/${u.id}`, { method: "POST", body: JSON.stringify(aksi) });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    notif.sukses(PESAN_SUKSES[aksi.aksi]);
    onSelesai();
  }

  /** Tindakan berisiko: minta konfirmasi dulu. */
  async function minta(aksi: AksiPengguna, opsi: Parameters<typeof konfirmasi>[0]) {
    if (await konfirmasi(opsi)) void jalankan(aksi);
  }

  function simpanKuota() {
    const t = kuota.trim();
    if (t === "") return void jalankan({ aksi: "kuota", kuota: null });
    const n = Number(t);
    if (!Number.isInteger(n) || n < 0 || n > KUOTA_MAX) return setError(`Kuota harus bilangan 0 sampai ${KUOTA_MAX}.`);
    void jalankan({ aksi: "kuota", kuota: n });
  }

  return (
    <div className="flex flex-col gap-4 border-t border-line bg-pen-tint p-4">
      <PaketPengguna userId={u.id} email={u.email} onBerubah={onPaketBerubah} />
      <div className="flex flex-wrap items-end gap-3">
        {/* Kuota khusus hanya berlaku saat penagihan mati (masa beta). Dengan penagihan, jatah mengikuti paket. */}
        {!penagihanAktif && (
          <>
            <div className="flex flex-col gap-1">
              <label htmlFor={`kuota-${u.id}`} className="font-mono text-xs font-semibold uppercase">
                Kuota khusus per 7 hari
              </label>
              <input
                id={`kuota-${u.id}`}
                inputMode="numeric"
                value={kuota}
                onChange={(e) => setKuota(e.target.value.replace(/\D/g, ""))}
                placeholder={`ikut umum (${kuotaUmum})`}
                className="h-9 w-48 border-[1.5px] border-ink bg-white px-2 text-base font-semibold outline-none focus:border-pen"
              />
            </div>
            <button type="button" disabled={busy} onClick={simpanKuota} className={btn}>
              Simpan kuota
            </button>
          </>
        )}
        <button type="button" disabled={busy} onClick={() => void jalankan({ aksi: "reset_pemakaian" })} className={btn}>
          Reset pemakaian
        </button>
      </div>

      {penagihanAktif && (
        <p className="-mt-2 text-xs text-muted">Penagihan aktif: jatah mengikuti paket. Ubah lewat Beri paket.</p>
      )}
      <div className="flex flex-wrap gap-2">
        {u.diblokir ? (
          <button type="button" disabled={busy} onClick={() => void jalankan({ aksi: "buka_blokir" })} className={btn}>
            Buka blokir
          </button>
        ) : (
          <button
            type="button"
            disabled={busy || sendiri || u.isAdmin}
            onClick={() =>
              void minta(
                { aksi: "blokir" },
                {
                  judul: "Blokir akun?",
                  isi: `${u.email} tidak akan bisa masuk maupun membuat soal sampai blokirnya dibuka.`,
                  ya: "Ya, blokir",
                  bahaya: true,
                },
              )
            }
            className={btnBahaya}
          >
            Blokir
          </button>
        )}
        {u.isAdmin ? (
          <button
            type="button"
            disabled={busy || sendiri}
            onClick={() =>
              void minta(
                { aksi: "cabut_admin" },
                { judul: "Cabut status admin?", isi: `${u.email} tidak bisa lagi membuka panel admin.`, ya: "Ya, cabut" },
              )
            }
            className={btn}
          >
            Cabut admin
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void minta(
                { aksi: "jadikan_admin" },
                {
                  judul: "Jadikan admin?",
                  isi: `${u.email} akan bisa mengubah pengaturan, memblokir, dan menghapus akun pengguna.`,
                  ya: "Ya, jadikan admin",
                },
              )
            }
            className={btn}
          >
            Jadikan admin
          </button>
        )}
        <button
          type="button"
          disabled={busy || sendiri || u.isAdmin}
          onClick={() =>
            void minta(
              { aksi: "hapus" },
              {
                judul: "Hapus akun?",
                isi: `Akun ${u.email} dan data kop-nya dihapus permanen. Tidak bisa dibatalkan.`,
                ya: "Ya, hapus akun",
                bahaya: true,
              },
            )
          }
          className={btnBahaya}
        >
          Hapus akun
        </button>
      </div>
      {(u.diundangOleh || u.jumlahUndangan > 0) && (
        <p className="text-xs text-ink-soft">
          Referral:{u.diundangOleh ? ` diundang oleh ${u.diundangOleh}` : ""}
          {u.diundangOleh && u.jumlahUndangan > 0 ? " ·" : ""}
          {u.jumlahUndangan > 0 ? ` mengundang ${u.jumlahUndangan} akun` : ""}.
        </p>
      )}
      {(sendiri || u.isAdmin) && (
        <p className="text-xs text-muted">
          {sendiri
            ? "Ini akun Anda: tidak bisa diblokir, dihapus, atau dicabut admin-nya."
            : "Cabut status admin dulu sebelum memblokir atau menghapus akun ini."}
        </p>
      )}
      {error && (
        <p role="alert" className="flex gap-2 text-sm text-redpen-text">
          <span className="font-mono font-semibold">!</span>
          {error}
        </p>
      )}
    </div>
  );
}

export function PenggunaTab() {
  const auth = useAuth();
  const sayaId = auth.status === "in" ? auth.user.id : "";
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [halaman, setHalaman] = useState(1);
  const [peran, setPeran] = useState<PeranDaftar>("pengguna");
  const [rev, setRev] = useState(0);
  const [terbuka, setTerbuka] = useState<string | null>(null);
  const kunci = `${peran}|${q}|${halaman}|${rev}`;
  const [hasil, setHasil] = useState<{ kunci: string; r: ApiResult<DaftarPengguna> } | null>(null);

  useEffect(() => {
    let batal = false;
    void adminFetch<DaftarPengguna>(`/api/admin/users?peran=${peran}&q=${encodeURIComponent(q)}&halaman=${halaman}`).then((r) => {
      if (!batal) setHasil({ kunci, r });
    });
    return () => {
      batal = true;
    };
  }, [peran, q, halaman, kunci]);

  const memuat = hasil?.kunci !== kunci;
  const data = hasil?.r.ok ? hasil.r.data : null;
  const jumlahHalaman = data ? Math.max(1, Math.ceil(data.total / data.perHalaman)) : 1;

  const TAB_PERAN: { id: PeranDaftar; label: string; jumlah: number | undefined }[] = [
    { id: "pengguna", label: "Pengguna", jumlah: data?.jumlahPengguna },
    { id: "admin", label: "Admin", jumlah: data?.jumlahAdmin },
  ];

  return (
    <div className="flex flex-col gap-4">
      <JudulHalaman judul="Pengguna" pengantar={data?.penagihanAktif === false ? "Kelola akun guru: beri paket, kuota khusus, blokir, jadikan admin, atau hapus akun." : "Kelola akun guru: beri paket, reset pemakaian, blokir, jadikan admin, atau hapus akun."} />
      <div role="tablist" aria-label="Jenis akun" className="flex w-fit border-[1.5px] border-ink">
        {TAB_PERAN.map((t, i) => {
          const on = peran === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => {
                setPeran(t.id);
                setHalaman(1);
                setTerbuka(null);
              }}
              className={`h-10 cursor-pointer px-4 text-sm font-bold ${i ? "border-l-[1.5px] border-ink" : ""} ${
                on ? "bg-ink text-white" : "bg-paper text-ink hover:bg-pen-tint"
              }`}
            >
              {t.label}
              {t.jumlah !== undefined && <span className="ml-1.5 font-mono text-xs font-semibold">{t.jumlah}</span>}
            </button>
          );
        })}
      </div>

      <form
        className="flex max-w-[560px] gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setHalaman(1);
          setQ(qInput.trim());
        }}
      >
        <label htmlFor="cari" className="sr-only">
          Cari akun
        </label>
        <input
          id="cari"
          value={qInput}
          onChange={(e) => setQInput(e.target.value)}
          placeholder="Cari nama, email, atau sekolah"
          className="h-11 min-w-0 flex-1 border-[1.5px] border-ink bg-white px-3 text-base outline-none focus:border-pen"
        />
        <button type="submit" className={`${btn} h-11`}>
          Cari
        </button>
        <button type="button" onClick={() => setRev((x) => x + 1)} className={`${btn} h-11`}>
          Muat ulang
        </button>
      </form>

      {hasil && !hasil.r.ok && hasil.kunci === kunci && (
        <p role="alert" className="flex gap-2 text-sm text-redpen-text">
          <span className="font-mono font-semibold">!</span>
          {hasil.r.error}
        </p>
      )}
      {memuat && <p className="text-sm text-muted">Memuat…</p>}

      {data && (
        <>
          <p className="font-mono text-xs text-muted uppercase">
            {data.total} {peran === "admin" ? "admin" : "pengguna"} ·{" "}
            {data.penagihanAktif ? "penagihan aktif, jatah mengikuti paket per 30 hari" : `kuota umum login ${data.kuotaLogin} per 7 hari`}
          </p>
          {peran === "admin" && (
            <p className="max-w-[640px] text-sm text-ink-soft">
              Admin juga memakai kuota seperti pengguna lain. {data.penagihanAktif ? "Paket" : "Kuota khusus"} dan reset pemakaian bisa diatur lewat Kelola.
            </p>
          )}
          <ul className={`flex flex-col border-[1.5px] border-ink bg-white ${memuat ? "opacity-60" : ""}`}>
            {data.pengguna.length === 0 && (
              <li className="p-4 text-sm text-muted">
                {q ? "Tidak ada akun yang cocok." : peran === "admin" ? "Belum ada admin." : "Belum ada pengguna lain yang mendaftar."}
              </li>
            )}
            {data.pengguna.map((u) => {
              const buka = terbuka === u.id;
              return (
                <li key={u.id} className="border-b border-line last:border-b-0">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3 lg:p-4">
                    <div className="min-w-0 flex-1 basis-60">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-bold">{u.nama || "(tanpa nama)"}</span>
                        {u.isAdmin && <Lencana>Admin</Lencana>}
                        {u.diblokir && <Lencana bahaya>Diblokir</Lencana>}
                        {u.paket && <Lencana>{u.paket.nama}</Lencana>}
                        {u.belumKonfirmasi && <Lencana>Belum konfirmasi</Lencana>}
                      </div>
                      <div className="truncate text-sm text-muted">{u.email}</div>
                      {u.sekolah && <div className="truncate text-sm text-ink-soft">{u.sekolah}</div>}
                    </div>
                    <div className="text-sm text-ink-soft lg:w-56">
                      <div>
                        Daftar: {tanggal(u.dibuat)} <span className="font-mono text-xs uppercase">({u.provider})</span>
                      </div>
                      <div>Masuk: {tanggal(u.terakhirMasuk)}</div>
                    </div>
                    <div className="font-mono text-sm lg:w-28">
                      {u.pemakaian}/{u.batas}
                      <div className="text-[11px] text-muted uppercase">
                        {data.penagihanAktif ? `paket ${u.paket?.nama ?? "bawaan"}` : u.kuotaHarian === null ? "kuota umum" : "kuota khusus"}
                        {u.bonus > 0 ? ` +${u.bonus} bonus` : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-expanded={buka}
                      onClick={() => setTerbuka(buka ? null : u.id)}
                      className={btn}
                    >
                      {buka ? "Tutup" : "Kelola"}
                    </button>
                  </div>
                  {buka && (
                    <Kelola
                      u={u}
                      kuotaUmum={data.kuotaLogin}
                      penagihanAktif={data.penagihanAktif}
                      sendiri={u.id === sayaId}
                      onPaketBerubah={() => setRev((x) => x + 1)}
                      onSelesai={() => {
                        setTerbuka(null);
                        setRev((x) => x + 1);
                      }}
                    />
                  )}
                </li>
              );
            })}
          </ul>

          {jumlahHalaman > 1 && (
            <div className="flex items-center gap-3">
              <button type="button" disabled={halaman <= 1} onClick={() => setHalaman((h) => h - 1)} className={btn}>
                ← Sebelumnya
              </button>
              <span className="font-mono text-xs uppercase">
                Hal. {halaman}/{jumlahHalaman}
              </span>
              <button type="button" disabled={halaman >= jumlahHalaman} onClick={() => setHalaman((h) => h + 1)} className={btn}>
                Berikutnya →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
