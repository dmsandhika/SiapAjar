"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { TombolMasuk } from "@/components/auth/tombol-masuk";
import { Kerangka } from "@/components/kerangka";
import { BarisRiwayat } from "@/components/riwayat/baris-riwayat";
import { UndangTeman } from "@/components/referral/undang-teman";
import { useHak } from "@/lib/hak-client";
import { useKuota } from "@/lib/kuota-client";
import { useRiwayat } from "@/lib/riwayat-client";
import { useAdminStatus } from "@/lib/supabase/admin-flag";
import { useAuth } from "@/lib/supabase/auth-store";

const labelCls = "font-mono text-xs font-semibold tracking-[0.5px] text-muted uppercase";
const angkaCls = "text-[44px] leading-none font-black font-stretch-[70%] lg:text-[56px]";

function salam(jam: number) {
  if (jam < 11) return "Selamat pagi";
  if (jam < 15) return "Selamat siang";
  if (jam < 18) return "Selamat sore";
  return "Selamat malam";
}

function namaDepan(nama: string) {
  const kata = nama.trim().split(/\s+/)[0] ?? "";
  return kata ? kata[0].toUpperCase() + kata.slice(1) : "Guru";
}

function Sel({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col gap-3 px-5 py-4 lg:px-10 lg:py-6 ${className}`}>
      <span className={labelCls}>{label}</span>
      {children}
    </div>
  );
}

const SEGERA = [
  { judul: "Bank soal pribadi", isi: "Kumpulkan soal terbaik, pakai ulang untuk ujian berikutnya." },
  { judul: "Koreksi LJK lewat kamera", isi: "Foto lembar jawaban siswa, nilai keluar otomatis dari kunci soal Anda." },
];

/** Isi dashboard. Semua data khusus pengguna dimuat di browser, jadi halamannya tetap statis. */
export function Dashboard() {
  const hak = useHak();
  const rpmTerkunci = hak !== null && hak.penagihanAktif && !hak.bolehRpm;
  const auth = useAuth();
  const router = useRouter();
  const statusAdmin = useAdminStatus();
  const kuota = useKuota();
  const { state: riwayat } = useRiwayat(30);

  const masuk = auth.status === "in";

  // Admin punya dashboard sendiri (panel admin), bukan dashboard guru.
  useEffect(() => {
    if (statusAdmin === "admin") router.replace("/admin");
  }, [statusAdmin, router]);
  // Tahan tampilan sampai status admin diketahui, supaya admin tidak melihat dashboard guru sekilas.
  if (masuk && statusAdmin !== "bukan") return <p role="status" className="px-5 py-8 text-sm text-muted lg:px-10">Memuat…</p>;

  const items = riwayat.status === "ok" ? riwayat.items : null;
  const sisa = kuota ? Math.max(0, kuota.batas - kuota.terpakai) : null;
  const sisaRpm = kuota ? Math.max(0, kuota.rpm.batas - kuota.rpm.terpakai) : null;
  const jumlahSoal = items ? items.filter((r) => r.jenis === "soal").length : null;
  const jumlahRpm = items ? items.filter((r) => r.jenis === "rpm").length : null;
  // Salam memakai jam di browser; baru dihitung setelah status login pasti (bukan saat prerender).
  const judul =
    auth.status === "loading"
      ? " "
      : `${salam(new Date().getHours())}, ${masuk ? namaDepan(auth.user.nama) : "Bapak/Ibu Guru"}.`;

  return (
    <>
      <section className="ruled relative py-5 pr-5 pl-14 lg:border-b-[1.5px] lg:border-ink lg:pt-9 lg:pr-10 lg:pb-8 lg:pl-24">
        <span aria-hidden="true" className="absolute inset-y-0 left-10 w-[1.5px] bg-margin lg:left-[72px]" />
        <h1 className="max-w-[900px] min-h-[1em] text-[34px] leading-[1.02] font-black font-stretch-[68%] uppercase tracking-[-0.5px] lg:text-[60px] lg:font-stretch-[66%]">
          {judul}
        </h1>
        <p className="mt-3 max-w-[560px] text-[14.5px] leading-[1.45] text-ink-soft lg:mt-5 lg:text-lg lg:leading-normal">
          {masuk
            ? "Lanjutkan dari soal terakhir, atau buat yang baru. Hasilnya selalu perlu Anda periksa sebelum dipakai di kelas."
            : "Isi topiknya, periksa hasilnya, unduh dokumen Word lengkap dengan kop sekolah dan kolom tanda tangan."}
        </p>
      </section>

      {masuk && !kuota && (
        <section
          aria-hidden="true"
          className="flex min-h-[76px] items-center gap-x-4 border-t-[1.5px] border-ink px-5 py-4 lg:min-h-[81px] lg:border-t-0 lg:border-b-[1.5px] lg:px-10 lg:py-5"
        >
          <span className={labelCls}>Paket Anda</span>
          <Kerangka className="h-9 w-28 lg:h-[42px]" />
          <Kerangka className="hidden h-4 w-56 sm:block" />
        </section>
      )}

      {masuk && kuota?.paketNama && (
        <section
          aria-label="Paket Anda"
          className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t-[1.5px] border-ink px-5 py-4 lg:border-t-0 lg:border-b-[1.5px] lg:px-10 lg:py-5 ${kuota.paketBawaan ? "bg-paper" : "bg-pen-tint"}`}
        >
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className={labelCls}>Paket Anda</span>
            <span className="border-[1.5px] border-ink bg-ink px-3 py-1 text-2xl leading-none font-black font-stretch-[70%] text-paper uppercase lg:text-3xl">
              {kuota.paketNama}
            </span>
            <span className="text-[13.5px] text-ink-soft lg:text-[14.5px]">
              {kuota.paketBawaan
                ? "Paket gratis. Naik paket untuk jatah soal lebih banyak dan fitur lengkap."
                : kuota.paketBerakhir
                  ? `Berlaku sampai ${new Date(kuota.paketBerakhir).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}.`
                  : "Sedang aktif."}
            </span>
          </div>
          <Link
            href="/paket"
            className={`tekan inline-flex h-10 items-center border-[1.5px] border-ink px-4 text-sm font-bold ${kuota.paketBawaan ? "bg-pen text-white hover:bg-pen-dark hover:text-white" : "bg-paper text-ink hover:bg-pen-tint hover:text-ink"}`}
          >
            {kuota.paketBawaan ? "Lihat paket" : "Perpanjang atau ganti paket"}
          </Link>
        </section>
      )}

      {/* Ringkasan */}
      <section aria-label="Ringkasan" className="grid grid-cols-2 border-t-[1.5px] border-ink lg:grid-cols-4 lg:border-t-0 lg:border-b-[1.5px]">
        <Sel label="Kuota pembuatan soal" className="col-span-2 border-b-[1.5px] border-ink lg:col-span-1 lg:border-r-[1.5px] lg:border-b-0">
          {sisa === null ? (
            <span className={`${angkaCls} text-line`} aria-hidden="true">–</span>
          ) : (
            <span className={angkaCls}>
              {sisa}{" "}
              <span className="ml-1 text-lg font-bold font-stretch-[100%] text-muted lg:text-base">
                dari {kuota?.batas} tersisa
              </span>
            </span>
          )}
          <span className="text-[13.5px] text-ink-soft">
            Satu kali buat soal memakai 1 kuota, berapa pun jumlah soalnya. Kuota terisi lagi {kuota?.periode === "bulan" ? "30" : "7"} hari setelah pemakaian pertama.
            {kuota && kuota.bonus > 0 ? ` Sudah termasuk bonus undangan +${kuota.bonus}.` : ""}
          </span>
        </Sel>

        <Sel label="Kuota pembuatan RPM" className="col-span-2 border-b-[1.5px] border-ink lg:col-span-1 lg:border-r-[1.5px] lg:border-b-0">
          {kuota && !kuota.rpm.termasuk ? (
            <>
              <span className={`${angkaCls} text-line`} aria-hidden="true">–</span>
              <span className="text-[13.5px] text-ink-soft">
                Belum termasuk paket {kuota.paketNama ?? "Anda"}.{" "}
                <Link href="/paket" className="font-semibold underline">Lihat paket</Link>
              </span>
            </>
          ) : (
            <>
              {sisaRpm === null ? (
                <span className={`${angkaCls} text-line`} aria-hidden="true">–</span>
              ) : (
                <span className={angkaCls}>
                  {sisaRpm}{" "}
                  <span className="ml-1 text-lg font-bold font-stretch-[100%] text-muted lg:text-base">
                    dari {kuota?.rpm.batas} tersisa
                  </span>
                </span>
              )}
              <span className="text-[13.5px] text-ink-soft">
                Satu kali buat RPM memakai 1 jatah, berapa pun jumlah pertemuannya. Jatah terisi lagi {kuota?.periode === "bulan" ? "30" : "7"} hari setelah pemakaian pertama.
              </span>
            </>
          )}
        </Sel>

        {masuk ? (
          <>
            <Sel label="Soal tersimpan" className="border-r-[1.5px] border-ink">
              <span className={jumlahSoal !== null ? angkaCls : `${angkaCls} text-line`}>{jumlahSoal ?? "–"}</span>
              <span className="text-[13.5px] text-ink-soft">Riwayat menyimpan 30 soal terakhir.</span>
            </Sel>
            <Sel label="RPM tersimpan" className="lg:border-r-0">
              <span className={jumlahRpm !== null ? angkaCls : `${angkaCls} text-line`}>{jumlahRpm ?? "–"}</span>
              <span className="text-[13.5px] text-ink-soft">Riwayat menyimpan 30 RPM terakhir.</span>
            </Sel>
          </>
        ) : (
          <Sel label="Simpan hasil kerja Anda" className="col-span-2">
            <p className="max-w-[520px] text-[14.5px] leading-snug text-ink-soft">
              Dengan akun, soal dan RPM tersimpan otomatis di Riwayat, kop sekolah terisi sendiri, dan kuota mingguan lebih banyak.
            </p>
            {auth.status !== "loading" && (
              <div>
                <TombolMasuk next="/beranda" />
              </div>
            )}
          </Sel>
        )}
      </section>

      {/* Aksi cepat */}
      <nav aria-label="Buat dokumen" className="grid border-t-[1.5px] border-ink lg:border-t-0 lg:grid-cols-2 lg:border-b-[1.5px]">
        <Link
          href="/soal"
          className="group grid grid-cols-[40px_1fr_24px] items-center bg-pen px-5 py-3.5 text-white hover:bg-pen-dark hover:text-white lg:grid-cols-[48px_1fr_28px] lg:px-10 lg:py-7"
        >
          <span className="font-mono text-[13px] font-semibold text-[#b9c6f5] lg:text-sm">01</span>
          <span className="flex flex-col gap-[3px] lg:gap-1">
            <span className="text-[22px] font-extrabold font-stretch-[75%] uppercase lg:text-[32px] lg:font-stretch-[72%]">Buat soal ujian</span>
            <span className="text-[13.5px] text-[#d9e0fa] lg:text-[15px]">Pilihan ganda, isian, esai · kunci jawaban · kisi-kisi</span>
          </span>
          <span aria-hidden="true" className="text-xl transition-transform duration-200 group-hover:translate-x-1 lg:text-2xl">→</span>
        </Link>
        <Link
          href="/rpm"
          className="group grid grid-cols-[40px_1fr_24px] items-center border-b-[1.5px] border-ink px-5 py-3.5 text-ink hover:bg-pen-tint hover:text-ink lg:grid-cols-[48px_1fr_28px] lg:border-b-0 lg:border-l-[1.5px] lg:px-10 lg:py-7"
        >
          <span className="font-mono text-[13px] font-semibold text-muted lg:text-sm">02</span>
          <span className="flex flex-col gap-[3px] lg:gap-1">
            <span className="text-[22px] font-extrabold font-stretch-[75%] uppercase lg:text-[32px] lg:font-stretch-[72%]">Buat RPM</span>
            <span className="text-[13.5px] text-muted lg:text-[15px]">{rpmTerkunci ? `Belum termasuk paket ${hak?.paketNama ?? "Anda"} · lihat paket` : "Rancangan Pembelajaran Mendalam · tempel CP · unduh Word"}</span>
          </span>
          <span aria-hidden="true" className="text-xl transition-transform duration-200 group-hover:translate-x-1 lg:text-2xl">→</span>
        </Link>
      </nav>

      {/* Terakhir dibuat (hanya untuk yang login) */}
      {masuk && riwayat.status !== "galat" && (
        <section aria-labelledby="terakhir-judul" className="border-b-[1.5px] border-ink">
          <div className="flex items-baseline justify-between px-5 pt-4 pb-2 lg:px-10 lg:pt-6">
            <h2 id="terakhir-judul" className={labelCls}>Terakhir dibuat</h2>
            {items && items.length > 0 && (
              <Link href="/riwayat" className="text-sm font-semibold text-pen underline hover:text-pen-dark">
                Lihat semua ({items.length})
              </Link>
            )}
          </div>
          {items === null ? (
            <div role="status" className="border-t border-line">
              <span className="sr-only">Memuat…</span>
              {[0, 1, 2].map((i) => (
                <div key={i} aria-hidden="true" className="flex flex-col gap-2 border-b border-line px-5 py-4 lg:px-10">
                  <Kerangka className="h-5 w-2/3 max-w-[360px]" />
                  <Kerangka className="h-3.5 w-1/2 max-w-[240px]" />
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <p className="px-5 pb-5 text-[14.5px] leading-relaxed text-ink-soft lg:px-10">
              Belum ada dokumen. Soal dan RPM yang Anda buat akan muncul di sini, siap dibuka lagi kapan saja.
            </p>
          ) : (
            <ul className="border-t border-line">
              {items.slice(0, 3).map((item) => (
                <BarisRiwayat key={item.id} item={item} />
              ))}
            </ul>
          )}
        </section>
      )}

      <UndangTeman />

      {/* Segera hadir */}
      <section aria-labelledby="segera-judul" className="px-5 py-5 lg:px-10 lg:py-8">
        <h2 id="segera-judul" className={labelCls}>Sedang disiapkan</h2>
        <ul className="mt-3 grid gap-3 lg:grid-cols-3 lg:gap-5">
          {SEGERA.map((s) => (
            <li key={s.judul} className="border-[1.5px] border-line px-4 py-3.5">
              <span className="text-[15px] font-bold">{s.judul}</span>
              <p className="mt-1 text-[13.5px] leading-snug text-ink-soft">{s.isi}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
