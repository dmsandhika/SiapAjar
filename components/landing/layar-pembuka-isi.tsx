"use client";

import { useEffect, useRef, useState } from "react";
import { BetaTag, Logo } from "@/components/logo";

import { KUNCI_LAYAR } from "./layar-kunci";

const SUDAH = [
  "Buat soal ujian: pilihan ganda, isian, dan esai",
  "Kunci jawaban, pembahasan, dan kisi-kisi otomatis",
  "Paket soal A dan B",
  "Unduh Word dan PDF dengan kop sekolah",
  "Riwayat soal tersimpan di akun",
  "Buat RPM (Rencana Pembelajaran Mendalam), edit, unduh Word atau PDF",
  "LKPD per pertemuan dari RPM",
  "Soal remedial dan pengayaan dari ujian yang sudah jadi",
] as const;

const SEGERA = [
  "Koreksi LJK lewat kamera HP",
  "Analisis butir soal",
  "Deskripsi rapor",
] as const;

function tutupPermanen() {
  try {
    localStorage.setItem(KUNCI_LAYAR, "1");
  } catch {
    // Penyimpanan diblokir: layar tetap menutup, hanya muncul lagi di kunjungan berikutnya.
  }
  document.documentElement.dataset.layar = "tutup";
}

export function LayarPembukaIsi() {
  const [keluar, setKeluar] = useState(false);
  const tombol = useRef<HTMLButtonElement>(null);

  // Navigasi dalam aplikasi tidak menjalankan skrip di <head>, jadi periksa lagi di sini.
  useEffect(() => {
    let sudahTutup = false;
    try {
      sudahTutup = localStorage.getItem(KUNCI_LAYAR) !== null;
    } catch {}
    if (sudahTutup) document.documentElement.dataset.layar = "tutup";
    else tombol.current?.focus({ preventScroll: true });
  }, []);

  function tutup() {
    if (keluar) return;
    setKeluar(true);
    window.setTimeout(tutupPermanen, 220);
  }

  return (
    <div
      className={`layar-pembuka fixed inset-0 z-[100] flex overflow-y-auto overscroll-contain bg-paper transition-opacity duration-200 ${
        keluar ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="layar-judul"
      onKeyDown={(e) => e.key === "Escape" && tutup()}
    >
      <div className="m-auto flex w-full max-w-[600px] flex-col gap-6 px-5 py-10 font-logo md:py-14">
        <div className="flex items-center gap-3">
          <Logo size={34} />
          <BetaTag />
        </div>

        <div className="flex flex-col gap-3">
          <p className="inline-flex w-fit items-center gap-2 rounded-full bg-[#E8ECFB] px-3.5 py-[7px] text-sm font-semibold text-pen">
            <span aria-hidden="true" className="size-2 rounded-full bg-pen" />
            Tahap pengembangan
          </p>
          <h1 id="layar-judul" className="text-[clamp(30px,6vw,46px)] leading-[1.08] font-extrabold tracking-[-0.035em] text-balance">
            Sistem sedang dalam pengembangan.
          </h1>
          <p className="max-w-[520px] text-base leading-[1.55] text-ink-soft md:text-[17px]">
            Kami masih menyempurnakannya. Sebagian fitur sudah bisa dipakai, sisanya menyusul. Silakan coba, dan periksa hasilnya sebelum dipakai di kelas.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-[1.15fr_1fr]">
          <section aria-labelledby="layar-sudah" className="rounded-[20px] border border-[#E3E6EC] bg-white p-5">
            <h2 id="layar-sudah" className="mb-3 text-[15px] font-bold">Sudah bisa dipakai</h2>
            <ul className="flex flex-col gap-2 text-[14.5px] leading-[1.4]">
              {SUDAH.map((t) => (
                <li key={t} className="flex gap-2.5">
                  <span aria-hidden="true" className="font-bold text-pen">✓</span>
                  {t}
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="layar-segera" className="rounded-[20px] border border-[#E3E6EC] bg-white/60 p-5">
            <h2 id="layar-segera" className="mb-3 text-[15px] font-bold text-ink-soft">Menyusul</h2>
            <ul className="flex flex-col gap-2 text-[14.5px] leading-[1.4] text-ink-soft">
              {SEGERA.map((t) => (
                <li key={t} className="flex gap-2.5">
                  <span aria-hidden="true" className="text-muted">•</span>
                  {t}
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Di HP menempel di dasar layar supaya tombol selalu terlihat tanpa menggulir. */}
        <div className="sticky bottom-0 -mx-5 bg-paper px-5 pt-3 pb-4 sm:static sm:mx-0 sm:p-0">
          <button
            ref={tombol}
            type="button"
            onClick={tutup}
            className="inline-flex cursor-pointer items-center justify-center gap-2.5 rounded-full bg-pen px-7 py-[17px] text-[17px] font-bold text-white hover:bg-pen-dark"
          >
            Lihat sistem
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
