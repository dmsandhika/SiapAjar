"use client";

import Link from "next/link";
import type { RingkasanAdmin } from "@/lib/admin-schemas";
import { tanggal } from "./admin-api";
import { Galat, JudulHalaman } from "./halaman";
import { NAMA_AKSI } from "./log-tab";
import { useMuat } from "./use-muat";

const label = "font-mono text-xs font-semibold tracking-[0.5px] text-muted uppercase";
const angka = "text-[40px] leading-none font-black font-stretch-[70%] lg:text-[48px]";

function Sel({ judul, nilai, catatan, className = "" }: { judul: string; nilai: number; catatan: string; className?: string }) {
  return (
    <div className={`flex flex-col gap-2 p-4 lg:p-5 ${className}`}>
      <span className={label}>{judul}</span>
      <span className={angka}>{nilai}</span>
      <span className="text-[13px] leading-snug text-ink-soft">{catatan}</span>
    </div>
  );
}

function Status({ href, nama, nilai, bahaya }: { href: string; nama: string; nilai: string; bahaya?: boolean }) {
  return (
    <li className="border-b border-line last:border-b-0">
      <Link href={href} className="flex items-baseline justify-between gap-3 px-3 py-2.5 text-sm text-ink hover:bg-pen-tint hover:text-ink">
        <span>{nama}</span>
        <span className={`font-mono text-xs font-semibold uppercase ${bahaya ? "text-redpen-text" : ""}`}>{nilai} →</span>
      </Link>
    </li>
  );
}

/** Halaman utama panel admin: angka penting, status pengaturan, dan aktivitas terbaru. */
export function Ringkasan() {
  const r = useMuat<RingkasanAdmin>("/api/admin/ringkasan");
  if (!r) return <p className="text-sm text-muted">Memuat…</p>;
  if (!r.ok) return <Galat>{r.error}</Galat>;
  const d = r.data;
  const guru = d.pengguna.total - d.pengguna.admin;

  return (
    <>
      <JudulHalaman judul="Ringkasan" pengantar="Gambaran singkat pemakaian SiapAjar dan hal yang perlu diperhatikan." />

      <section aria-label="Angka penting" className="grid grid-cols-2 border-[1.5px] border-ink bg-white lg:grid-cols-4">
        <Sel
          judul="Guru terdaftar"
          nilai={guru}
          catatan={`+${d.pengguna.baru7} dalam 7 hari · ${d.pengguna.admin} admin`}
          className="border-r-[1.5px] border-b-[1.5px] border-ink lg:border-b-0"
        />
        <Sel
          judul="Aktif 7 hari"
          nilai={d.pengguna.aktif7}
          catatan="Akun yang masuk dalam 7 hari terakhir"
          className="border-b-[1.5px] border-ink lg:border-r-[1.5px] lg:border-b-0"
        />
        <Sel
          judul="Soal dibuat 7 hari"
          nilai={d.soal.dibuat7}
          catatan={`${d.soal.tersimpan} soal tersimpan di Riwayat`}
          className="border-r-[1.5px] border-ink"
        />
        <Sel judul="Undangan aktif" nilai={d.referral.aktif} catatan={`dari ${d.referral.undangan} teman yang bergabung`} />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="status-judul">
          <h3 id="status-judul" className={`${label} mb-2`}>
            Status dan pengaturan
          </h3>
          <ul className="border-[1.5px] border-ink bg-white">
            <Status
              href="/admin/pengaturan"
              nama="Pendaftaran akun baru"
              nilai={d.status.pendaftaranDibuka ? "Terbuka" : "Ditutup"}
              bahaya={!d.status.pendaftaranDibuka}
            />
            <Status href="/admin/pengaturan" nama="Kuota per 7 hari" nilai={`Tamu ${d.status.kuotaTamu} · Login ${d.status.kuotaLogin}`} />
            <Status href="/admin/tunggu" nama="Daftar tunggu fitur baru" nilai={`${d.daftarTunggu} email`} />
            <Status href="/admin/referral" nama="Referral" nilai={d.status.referralAktif ? "Nyala" : "Mati"} />
            <Status href="/admin/pengaturan" nama="Banner pengumuman" nilai={d.status.bannerAktif ? "Tampil" : "Mati"} />
            <Status
              href="/admin/pengguna"
              nama="Akun diblokir"
              nilai={String(d.pengguna.diblokir)}
              bahaya={d.pengguna.diblokir > 0}
            />
            <Status href="/admin/pengguna" nama="Email belum dikonfirmasi" nilai={String(d.pengguna.belumKonfirmasi)} />
          </ul>
        </section>

        <section aria-labelledby="baru-judul">
          <h3 id="baru-judul" className={`${label} mb-2`}>
            Pendaftar terbaru
          </h3>
          {d.pendaftarTerbaru.length === 0 ? (
            <p className="text-sm text-muted">Belum ada pendaftar.</p>
          ) : (
            <ul className="border-[1.5px] border-ink bg-white">
              {d.pendaftarTerbaru.map((u) => (
                <li key={u.id} className="flex items-baseline justify-between gap-3 border-b border-line px-3 py-2.5 text-sm last:border-b-0">
                  <span className="min-w-0 truncate">
                    <b>{u.nama || u.email}</b> <span className="text-muted">{u.nama ? u.email : ""}</span>
                  </span>
                  <span className="shrink-0 text-xs text-muted">{tanggal(u.dibuat)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section aria-labelledby="log-judul">
        <div className="mb-2 flex items-baseline justify-between">
          <h3 id="log-judul" className={label}>
            Aktivitas admin terbaru
          </h3>
          <Link href="/admin/log" className="text-sm font-semibold text-pen underline hover:text-pen-dark">
            Lihat semua
          </Link>
        </div>
        {d.logTerbaru.length === 0 ? (
          <p className="text-sm text-muted">Belum ada tindakan admin yang tercatat.</p>
        ) : (
          <ul className="border-[1.5px] border-ink bg-white">
            {d.logTerbaru.map((l) => (
              <li key={l.id} className="flex flex-wrap gap-x-4 gap-y-1 border-b border-line px-3 py-2.5 text-sm last:border-b-0">
                <span className="w-44 shrink-0 font-mono text-xs text-muted">{tanggal(l.waktu)}</span>
                <span className="font-bold">{NAMA_AKSI[l.aksi] ?? l.aksi}</span>
                {l.targetEmail && <span className="text-ink-soft">{l.targetEmail}</span>}
                <span className="ml-auto text-xs text-muted">oleh {l.adminEmail}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
