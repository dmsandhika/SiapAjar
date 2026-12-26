"use client";

import { useEffect, useRef, useState } from "react";
import { bacaNotifDariUrl, notif, useNotif, type KonfirmasiAktif, type Toast } from "@/lib/notif";

const TAMPIL_MS = { sukses: 5000, info: 5000, galat: 9000 } as const;
const LABEL = { sukses: "Berhasil", info: "Info", galat: "Gagal" } as const;
const IKON = { sukses: "✓", info: "i", galat: "!" } as const;

function ToastItem({ toast }: { toast: Toast }) {
  const [jeda, setJeda] = useState(false);
  const [keluar, setKeluar] = useState(false);

  // Hilang otomatis; berhenti selama kursor/fokus ada di atasnya.
  useEffect(() => {
    if (jeda || keluar) return;
    const t = setTimeout(() => setKeluar(true), TAMPIL_MS[toast.jenis]);
    return () => clearTimeout(t);
  }, [jeda, keluar, toast.jenis]);

  // Setelah animasi keluar selesai, baru dilepas dari daftar.
  useEffect(() => {
    if (!keluar) return;
    const t = setTimeout(() => notif.tutup(toast.id), 140);
    return () => clearTimeout(t);
  }, [keluar, toast.id]);

  const galat = toast.jenis === "galat";
  return (
    <div
      role={galat ? "alert" : "status"}
      onMouseEnter={() => setJeda(true)}
      onMouseLeave={() => setJeda(false)}
      onFocus={() => setJeda(true)}
      onBlur={() => setJeda(false)}
      className={`${keluar ? "toast-out" : "toast-in"} pointer-events-auto flex items-start gap-3 border-[1.5px] border-l-[6px] border-ink bg-paper py-3 pr-2 pl-3 ${
        galat ? "border-l-redpen" : "border-l-pen"
      }`}
    >
      <span
        aria-hidden="true"
        className={`mt-0.5 flex size-5 shrink-0 items-center justify-center font-mono text-xs font-bold text-white ${
          galat ? "bg-redpen-text" : "bg-pen"
        }`}
      >
        {IKON[toast.jenis]}
      </span>
      <p className="min-w-0 flex-1 text-sm leading-snug text-ink">
        <span className="sr-only">{LABEL[toast.jenis]}: </span>
        {toast.teks}
      </p>
      <button
        type="button"
        aria-label="Tutup pemberitahuan"
        onClick={() => setKeluar(true)}
        className="size-8 shrink-0 cursor-pointer text-lg leading-none text-muted hover:bg-desk hover:text-ink"
      >
        ×
      </button>
    </div>
  );
}

function DialogKonfirmasi({ k }: { k: KonfirmasiAktif }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sebelumnya = document.activeElement as HTMLElement | null;
    el.showModal();
    return () => {
      if (el.open) el.close();
      sebelumnya?.focus?.(); // kembalikan fokus ke tombol yang membukanya
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="konfirmasi-judul"
      aria-describedby={k.isi ? "konfirmasi-isi" : undefined}
      onCancel={(e) => {
        e.preventDefault(); // Esc: tutup lewat state kita sendiri
        k.selesai(false);
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) k.selesai(false); // klik di luar kotak
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-[420px] border-2 border-ink bg-paper p-0 text-ink backdrop:bg-ink/50"
    >
      <div className="flex flex-col gap-3 p-5">
        <h2 id="konfirmasi-judul" className="text-2xl leading-none font-black font-stretch-[70%] uppercase">
          {k.judul}
        </h2>
        {k.isi && (
          <p id="konfirmasi-isi" className="text-[15px] leading-relaxed text-ink-soft">
            {k.isi}
          </p>
        )}
        <div className="mt-2 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={() => k.selesai(false)}
            className="h-11 cursor-pointer border-[1.5px] border-ink bg-paper px-4 text-base font-bold text-ink hover:bg-pen-tint"
          >
            {k.batal}
          </button>
          <button
            type="button"
            onClick={() => k.selesai(true)}
            className={`h-11 cursor-pointer border-[1.5px] px-4 text-base font-bold text-white ${
              k.bahaya
                ? "border-redpen-text bg-redpen-text hover:bg-ink hover:border-ink"
                : "border-pen bg-pen hover:bg-pen-dark hover:border-pen-dark"
            }`}
          >
            {k.ya}
          </button>
        </div>
      </div>
    </dialog>
  );
}

/** Dipasang sekali di layout: menampilkan toast dan dialog konfirmasi, dan membaca `?notif=`. */
export function NotifHost() {
  const { toasts, konfirmasi } = useNotif();

  useEffect(() => {
    bacaNotifDariUrl();
  }, []);

  return (
    <>
      {/* Atas di HP (bawah layar dipakai tombol aksi), kanan bawah di desktop. */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-0 z-50 flex flex-col gap-2 p-3 lg:inset-x-auto lg:top-auto lg:right-6 lg:bottom-6 lg:w-[400px] lg:p-0"
      >
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} />
        ))}
      </div>
      {konfirmasi && <DialogKonfirmasi k={konfirmasi} />}
    </>
  );
}
