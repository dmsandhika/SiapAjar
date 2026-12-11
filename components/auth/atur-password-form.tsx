"use client";

import Link from "next/link";
import { useState } from "react";
import { notif } from "@/lib/notif";
import { supabaseConfig } from "@/lib/supabase/config";
import { updatePassword, useAuth } from "@/lib/supabase/auth-store";
import { Field, inputCls, primaryBtn } from "./field";

const MIN_PASSWORD = 8;

/** Tujuan tautan "lupa password": sesi pemulihan sudah dibuat oleh /auth/callback. */
export function AturPasswordForm() {
  const auth = useAuth();
  const [password, setPassword] = useState("");
  const [ulang, setUlang] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selesai, setSelesai] = useState(false);

  if (!supabaseConfig()) return <p className="text-muted">Fitur akun belum aktif di situs ini.</p>;
  if (auth.status === "loading") return null;

  if (auth.status === "out") {
    return (
      <p className="text-sm leading-relaxed">
        Tautan ini sudah tidak berlaku atau dibuka di browser lain.{" "}
        <Link href="/masuk" className="font-semibold">
          Minta tautan baru lewat halaman masuk
        </Link>
        .
      </p>
    );
  }

  if (selesai) {
    return (
      <div className="flex flex-col gap-3">
        <p role="status" className="border-[1.5px] border-ink bg-pen-tint p-3 text-sm">
          Password berhasil diubah.
        </p>
        <Link href="/soal" className="font-semibold">
          Lanjut membuat soal →
        </Link>
      </div>
    );
  }

  async function submit() {
    setError(null);
    if (password.length < MIN_PASSWORD) return setError(`Password minimal ${MIN_PASSWORD} karakter.`);
    if (password !== ulang) return setError("Kedua password tidak sama.");
    setBusy(true);
    const r = await updatePassword(password);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    notif.sukses("Password berhasil diubah.");
    setSelesai(true);
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className="flex flex-col"
    >
      <Field id="pw1" label="Password baru" hint={`minimal ${MIN_PASSWORD} karakter`}>
        <input id="pw1" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className={inputCls} />
      </Field>
      <Field id="pw2" label="Ulangi password">
        <input id="pw2" type="password" value={ulang} onChange={(e) => setUlang(e.target.value)} autoComplete="new-password" className={inputCls} />
      </Field>
      {error && (
        <p role="alert" className="mt-3 flex gap-2 text-sm text-redpen-text">
          <span className="font-mono font-semibold">!</span>
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} aria-busy={busy} className={`${primaryBtn} mt-4`}>
        {busy ? "Menyimpan…" : "Simpan password"}
        <span aria-hidden="true">→</span>
      </button>
    </form>
  );
}
