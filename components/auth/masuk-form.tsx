"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { notif } from "@/lib/notif";
import { usePengaturanPublik } from "@/lib/pengaturan-client";
import { emailAuthEnabled, supabaseConfig } from "@/lib/supabase/config";
import {
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from "@/lib/supabase/auth-store";
import { CatatanUndangan } from "@/components/referral/catatan-undangan";
import { Field, inputCls, primaryBtn } from "./field";
import { GoogleLogo } from "./google-logo";

type Mode = "masuk" | "daftar" | "lupa";
const MIN_PASSWORD = 8;
const TUTUP_INFO = "Pendaftaran akun baru sedang ditutup. Pengguna yang sudah punya akun tetap bisa masuk.";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Hanya path internal agar parameter `next` tidak bisa dipakai untuk membuka situs lain. */
const amanNext = (raw: string | null) => (raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/beranda");

export function MasukForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = amanNext(params.get("next"));

  const [mode, setMode] = useState<Mode>("masuk");
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [lihat, setLihat] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { pendaftaranDibuka } = usePengaturanPublik();
  const [info, setInfo] = useState<string | null>(
    params.get("gagal") === "ditutup"
      ? TUTUP_INFO
      : params.get("gagal")
      ? "Tautan sudah tidak berlaku atau dibuka di perangkat lain. Jika Anda baru mendaftar, emailnya mungkin sudah terkonfirmasi: coba masuk dengan email dan password Anda."
      : null,
  );

  if (!supabaseConfig()) {
    return <p className="text-muted">Fitur akun belum aktif di situs ini.</p>;
  }

  // Tanpa SMTP: hanya Google. Form email disembunyikan sampai NEXT_PUBLIC_AUTH_EMAIL=1.
  if (!emailAuthEnabled()) {
    return (
      <div className="flex flex-col gap-4">
        <CatatanUndangan />
        {(info || !pendaftaranDibuka) && (
          <p role="status" className="border-[1.5px] border-ink bg-pen-tint p-3 text-sm leading-snug">
            {info ?? TUTUP_INFO}
          </p>
        )}
        <button
          type="button"
          onClick={() => void signInWithGoogle(next)}
          className="flex h-[52px] w-full cursor-pointer items-center justify-center gap-3 border-[1.5px] border-ink bg-white text-base font-bold text-ink hover:bg-pen-tint"
        >
          <GoogleLogo />
          Masuk dengan Google
        </button>
        <p className="text-[13px] leading-snug text-muted">
          Akun bersifat opsional. Tanpa akun pun Anda tetap bisa membuat soal.{" "}
          <Link href="/privasi">Privasi</Link>
        </p>
      </div>
    );
  }

  // Saat pendaftaran ditutup: tab Daftar disembunyikan dan mode daftar tidak bisa dipakai.
  const modeAktif: Mode = !pendaftaranDibuka && mode === "daftar" ? "masuk" : mode;

  function pindah(m: Mode) {
    setMode(m);
    setError(null);
    setInfo(null);
  }

  async function submit() {
    setError(null);
    setInfo(null);
    const em = email.trim();
    if (!EMAIL_RE.test(em)) return setError("Isi alamat email yang benar.");
    if (modeAktif !== "lupa" && password.length < MIN_PASSWORD)
      return setError(`Password minimal ${MIN_PASSWORD} karakter.`);

    setBusy(true);
    try {
      if (modeAktif === "lupa") {
        const r = await sendPasswordReset(em);
        if (!r.ok) return setError(r.error);
        notif.info("Permintaan diterima. Cek kotak masuk dan folder spam.");
        return setInfo("Jika email itu terdaftar, tautan untuk mengatur ulang password sudah dikirim. Cek kotak masuk dan folder spam.");
      }
      if (modeAktif === "daftar") {
        const r = await signUpWithEmail({ email: em, password, nama: nama.trim(), next });
        if (!r.ok) return setError(r.error);
        if (r.needsConfirm) {
          notif.info("Email konfirmasi terkirim. Cek kotak masuk dan folder spam.");
          setInfo(`Kami mengirim tautan konfirmasi ke ${em}. Buka emailnya (cek juga folder spam), lalu klik tautan itu untuk mengaktifkan akun.`);
          return;
        }
        notif.sukses("Akun berhasil dibuat.");
        return router.replace(next);
      }
      const r = await signInWithEmail(em, password);
      if (!r.ok) return setError(r.error);
      notif.sukses("Berhasil masuk.");
      router.replace(next);
    } finally {
      setBusy(false);
    }
  }

  const judul = modeAktif === "lupa" ? "Atur ulang password" : modeAktif === "daftar" ? "Buat akun" : "Masuk";
  const tombol =
    modeAktif === "lupa" ? "Kirim tautan" : modeAktif === "daftar" ? "Daftar" : "Masuk";

  return (
    <div className="flex flex-col">
      {modeAktif !== "lupa" && <CatatanUndangan />}
      {modeAktif !== "lupa" && (
        <div role="tablist" aria-label="Masuk atau daftar" className={`mb-2 grid border-[1.5px] border-ink ${pendaftaranDibuka ? "grid-cols-2" : "grid-cols-1"}`}>
          {(pendaftaranDibuka ? (["masuk", "daftar"] as const) : (["masuk"] as const)).map((m, i) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={modeAktif === m}
              onClick={() => pindah(m)}
              className={`h-11 cursor-pointer text-base font-bold ${i ? "border-l-[1.5px] border-ink" : ""} ${
                modeAktif === m ? "bg-ink text-white" : "bg-paper text-ink hover:bg-pen-tint"
              }`}
            >
              {m === "masuk" ? "Masuk" : "Daftar"}
            </button>
          ))}
        </div>
      )}

      {!pendaftaranDibuka && modeAktif !== "lupa" && !info && (
        <p role="status" className="mt-3 border-[1.5px] border-ink bg-pen-tint p-3 text-sm leading-snug">
          {TUTUP_INFO}
        </p>
      )}

      <h2 className="mt-3 mb-1 text-2xl font-black font-stretch-[70%] uppercase">{judul}</h2>
      {modeAktif === "lupa" && (
        <p className="text-sm text-muted">Masukkan email akun Anda. Kami kirim tautan untuk membuat password baru.</p>
      )}

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className="flex flex-col"
      >
        {modeAktif === "daftar" && (
          <Field id="nama" label="Nama" hint="opsional">
            <input
              id="nama"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              maxLength={80}
              autoComplete="name"
              placeholder="Nama Anda"
              className={inputCls}
            />
          </Field>
        )}
        <Field id="email" label="Email">
          <input
            id="email"
            type="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            placeholder="nama@sekolah.sch.id"
            className={inputCls}
          />
        </Field>
        {modeAktif !== "lupa" && (
          <Field id="password" label="Password" hint={modeAktif === "daftar" ? `minimal ${MIN_PASSWORD} karakter` : undefined}>
            <div className="flex items-center gap-2 border-b-2 border-ink focus-within:border-pen">
              <input
                id="password"
                type={lihat ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={modeAktif === "daftar" ? "new-password" : "current-password"}
                className="h-11 w-full min-w-0 border-0 bg-transparent p-0 text-lg font-semibold text-ink outline-none"
              />
              <button
                type="button"
                onClick={() => setLihat((v) => !v)}
                aria-pressed={lihat}
                className="h-11 shrink-0 cursor-pointer px-1 text-sm font-semibold text-pen hover:text-pen-dark"
              >
                {lihat ? "Sembunyikan" : "Tampilkan"}
              </button>
            </div>
          </Field>
        )}

        {error && (
          <p role="alert" className="mt-3 flex gap-2 text-sm text-redpen-text">
            <span className="font-mono font-semibold">!</span>
            {error}
          </p>
        )}
        {info && (
          <p role="status" className="mt-3 border-[1.5px] border-ink bg-pen-tint p-3 text-sm leading-snug">
            {info}
          </p>
        )}

        <button type="submit" disabled={busy} aria-busy={busy} className={`${primaryBtn} mt-4`}>
          {busy ? "Memproses…" : tombol}
          <span aria-hidden="true">→</span>
        </button>
      </form>

      {modeAktif === "masuk" && (
        <button
          type="button"
          onClick={() => pindah("lupa")}
          className="mt-3 cursor-pointer self-start text-sm font-semibold text-pen underline hover:text-pen-dark"
        >
          Lupa password?
        </button>
      )}
      {modeAktif === "lupa" && (
        <button
          type="button"
          onClick={() => pindah("masuk")}
          className="mt-3 cursor-pointer self-start text-sm font-semibold text-pen underline hover:text-pen-dark"
        >
          ← Kembali ke masuk
        </button>
      )}

      {modeAktif !== "lupa" && (
        <>
          <div className="my-5 flex items-center gap-3 font-mono text-xs text-muted uppercase">
            <span className="h-px flex-1 bg-line" />
            atau
            <span className="h-px flex-1 bg-line" />
          </div>
          <button
            type="button"
            onClick={() => void signInWithGoogle(next)}
            className="flex h-[52px] w-full cursor-pointer items-center justify-center gap-3 border-[1.5px] border-ink bg-white text-base font-bold text-ink hover:bg-pen-tint"
          >
            <GoogleLogo />
            Lanjutkan dengan Google
          </button>
        </>
      )}

      <p className="mt-6 text-[13px] leading-snug text-muted">
        Akun bersifat opsional. Tanpa akun pun Anda tetap bisa membuat soal.{" "}
        <Link href="/privasi">Privasi</Link>
      </p>
    </div>
  );
}
