"use client";

import { useState } from "react";
import { EMAIL_RE, MINAT } from "@/lib/daftar-tunggu";
import { useAuth } from "@/lib/supabase/auth-store";

type Status = "diam" | "kirim" | "selesai";

/** Pengunjung memilih fitur yang ditunggu dan meninggalkan email untuk dikabari saat siap. */
export function DaftarTunggu() {
  const auth = useAuth();
  const emailAkun = auth.status === "in" ? auth.user.email : "";
  const [diisi, setDiisi] = useState<string | null>(null);
  const email = diisi ?? emailAkun;
  const [pilih, setPilih] = useState<string[]>([]);
  const [status, setStatus] = useState<Status>("diam");
  const [galat, setGalat] = useState<string | null>(null);

  const ganti = (kunci: string) =>
    setPilih((p) => (p.includes(kunci) ? p.filter((k) => k !== kunci) : [...p, kunci]));

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    if (status === "kirim") return;
    if (!EMAIL_RE.test(email.trim())) {
      setGalat("Tulis alamat email yang benar, misalnya nama@sekolah.sch.id.");
      return;
    }
    setGalat(null);
    setStatus("kirim");
    try {
      const res = await fetch("/api/daftar-tunggu", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim(), minat: pilih }),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (res.ok && json?.ok) {
        setStatus("selesai");
        return;
      }
      setGalat(json?.error ?? "Belum bisa menyimpan. Coba lagi sebentar lagi.");
    } catch {
      setGalat("Koneksi bermasalah. Coba lagi.");
    }
    setStatus("diam");
  }

  if (status === "selesai") {
    return (
      <div role="status" className="rounded-[22px] border-2 border-pen bg-[#F5F7FE] p-6 md:p-8">
        <p className="text-[22px] leading-snug font-extrabold tracking-[-0.02em]">Terima kasih, Anda sudah tercatat.</p>
        <p className="mt-2 text-[15px] leading-[1.55] text-ink-soft md:text-[17px]">
          Kami kabari lewat email begitu fitur yang Anda pilih siap dicoba. Tidak ada email lain di luar itu.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={kirim} noValidate>
      <fieldset>
        <legend className="sr-only">Fitur yang Anda tunggu</legend>
        <div className="grid gap-2.5 md:grid-cols-2 md:gap-3 lg:grid-cols-3">
          {MINAT.map((m) => (
            <label
              key={m.kunci}
              className="flex cursor-pointer gap-3 rounded-[18px] border-2 border-[#E3E5EA] bg-white p-4 transition-colors has-checked:border-pen has-checked:bg-[#F5F7FE] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-pen md:p-5"
            >
              <input
                type="checkbox"
                checked={pilih.includes(m.kunci)}
                onChange={() => ganti(m.kunci)}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-[6px] border-2 border-bubble text-transparent peer-checked:border-pen peer-checked:bg-pen peer-checked:text-white"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-base leading-tight font-bold md:text-[17px]">{m.nama}</span>
                <span className="text-[14px] leading-[1.5] text-ink-soft">{m.isi}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-5 flex flex-wrap items-start gap-3 md:mt-7">
        <div className="min-w-0 flex-[1_1_280px]">
          <label htmlFor="email-tunggu" className="mb-1.5 block text-sm font-semibold">
            Email untuk dikabari
          </label>
          <input
            id="email-tunggu"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setDiisi(e.target.value)}
            placeholder="nama@sekolah.sch.id"
            aria-invalid={galat ? true : undefined}
            aria-describedby={galat ? "galat-tunggu" : undefined}
            className="h-[52px] w-full rounded-full border-2 border-[#D5D8E0] bg-white px-5 text-base focus:border-pen focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={status === "kirim"}
          aria-busy={status === "kirim"}
          className="mt-0 h-[52px] cursor-pointer rounded-full bg-pen px-7 text-base font-bold text-white hover:bg-pen-dark disabled:opacity-60 md:mt-[29px]"
        >
          {status === "kirim" ? "Menyimpan…" : "Kabari saya"}
        </button>
      </div>
      {galat && (
        <p id="galat-tunggu" role="alert" className="mt-3 text-sm font-semibold text-redpen-text">
          {galat}
        </p>
      )}
      <p className="mt-3 text-[13.5px] leading-snug text-muted">
        Pilihan fitur boleh dikosongkan. Email hanya dipakai untuk mengabari fitur ini, tanpa iklan.
      </p>
    </form>
  );
}
