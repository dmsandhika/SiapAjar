"use client";

import { useState } from "react";
import { Field, inputCls, labelCls, primaryBtn } from "@/components/auth/field";
import { konfirmasi, notif } from "@/lib/notif";
import {
  AWALAN_KUNCI,
  kunciBayarSchema,
  MODE_BAYAR,
  NAMA_MODE,
  type HasilUji,
  type ModeBayar,
  type StatusKunci,
} from "@/lib/pembayaran-schemas";
import { adminFetch } from "./admin-api";
import { Galat, JudulHalaman } from "./halaman";
import { useMuat } from "./use-muat";

type Isian = { clientKey: string; serverKey: string; hapus: boolean };

const PENGANTAR =
  "Kunci Midtrans untuk pembayaran paket. Isi kunci Sandbox untuk uji coba dan kunci Production untuk uang asli, lalu pilih mode yang dipakai aplikasi. Server key hanya disimpan di server dan tidak pernah ditampilkan lagi.";

export function PembayaranHalaman() {
  const r = useMuat<StatusKunci>("/api/admin/pembayaran");
  return (
    <>
      <JudulHalaman judul="Pembayaran" pengantar={PENGANTAR} />
      {!r ? (
        <p className="text-sm text-muted">Memuat…</p>
      ) : !r.ok ? (
        <Galat>{r.error}</Galat>
      ) : (
        <FormKunci awal={r.data} />
      )}
    </>
  );
}

function FormKunci({ awal }: { awal: StatusKunci }) {
  const [status, setStatus] = useState(awal);
  const [mode, setMode] = useState<ModeBayar>(awal.mode);
  const [isian, setIsian] = useState<Record<ModeBayar, Isian>>({
    sandbox: { clientKey: awal.sandbox.clientKey, serverKey: "", hapus: false },
    production: { clientKey: awal.production.clientKey, serverKey: "", hapus: false },
  });
  const [busy, setBusy] = useState(false);
  const [uji, setUji] = useState<ModeBayar | null>(null);
  const [hasilUji, setHasilUji] = useState<Partial<Record<ModeBayar, HasilUji>>>({});
  const [error, setError] = useState<string | null>(null);

  const ubah = (m: ModeBayar, patch: Partial<Isian>) => {
    setIsian((x) => ({ ...x, [m]: { ...x[m], ...patch } }));
    setHasilUji((h) => ({ ...h, [m]: undefined }));
    setError(null);
  };

  async function simpan() {
    setError(null);
    const cek = kunciBayarSchema.safeParse({ mode, ...isian });
    if (!cek.success) return setError(cek.error.issues[0]?.message ?? "Isian tidak valid.");
    if (mode === "production") {
      const p = isian.production;
      const serverAda = !p.hapus && (p.serverKey !== "" || status.production.serverKeyTerisi);
      if (!serverAda || p.clientKey === "") {
        return setError("Isi client key dan server key Production dulu sebelum memakai mode Production.");
      }
    }
    if (mode === "production" && status.mode !== "production") {
      const ya = await konfirmasi({
        judul: "Pakai mode Production?",
        isi: "Pembayaran berikutnya memakai kunci Production dan uang asli. Pastikan kunci sudah benar dan sudah Anda uji.",
        ya: "Ya, pakai Production",
        bahaya: true,
      });
      if (!ya) return;
    }
    setBusy(true);
    const res = await adminFetch<StatusKunci>("/api/admin/pembayaran", { method: "PUT", body: JSON.stringify(cek.data) });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setStatus(res.data);
    setMode(res.data.mode);
    setIsian({
      sandbox: { clientKey: res.data.sandbox.clientKey, serverKey: "", hapus: false },
      production: { clientKey: res.data.production.clientKey, serverKey: "", hapus: false },
    });
    notif.sukses("Pengaturan pembayaran tersimpan.");
  }

  async function ujiKoneksi(m: ModeBayar) {
    setUji(m);
    const res = await adminFetch<HasilUji>("/api/admin/pembayaran/uji", { method: "POST", body: JSON.stringify({ mode: m }) });
    setUji(null);
    setHasilUji((h) => ({ ...h, [m]: res.ok ? res.data : { ok: false, pesan: res.error } }));
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void simpan();
      }}
      className="flex max-w-[640px] flex-col"
    >
      <h3 className="mb-1 text-2xl font-black font-stretch-[70%] uppercase">Mode aktif</h3>
      <p className="mb-3 text-sm text-muted">Mode yang dipakai aplikasi untuk membuat dan memeriksa pembayaran.</p>
      <div role="radiogroup" aria-label="Mode pembayaran" className="grid grid-cols-2 border-[1.5px] border-ink">
        {MODE_BAYAR.map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={mode === m}
            onClick={() => {
              setMode(m);
              setError(null);
            }}
            className={`flex cursor-pointer flex-col items-start gap-0.5 px-4 py-3 text-left first:border-r-[1.5px] first:border-ink ${
              mode === m ? "bg-ink text-white" : "bg-paper text-ink hover:bg-pen-tint"
            }`}
          >
            <span className="text-base font-bold">{NAMA_MODE[m]}</span>
            <span className={`text-[12.5px] ${mode === m ? "text-white/80" : "text-muted"}`}>
              {m === "sandbox" ? "Uji coba, tanpa uang asli" : "Uang asli"}
            </span>
          </button>
        ))}
      </div>
      {status.envTersedia && (
        <p className="mt-2 text-[12.5px] text-muted">
          Ada kunci cadangan di env server. Dipakai hanya bila server key mode aktif belum diisi di sini.
        </p>
      )}

      {MODE_BAYAR.map((m) => {
        const s = status[m];
        const i = isian[m];
        const terisi = s.serverKeyTerisi && !i.hapus;
        return (
          <section key={m} className="mt-8 flex flex-col" aria-labelledby={`judul-${m}`}>
            <div className="flex items-baseline justify-between gap-3">
              <h3 id={`judul-${m}`} className="text-2xl font-black font-stretch-[70%] uppercase">
                {NAMA_MODE[m]}
              </h3>
              {mode === m && (
                <span className="border border-ink px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase">Dipakai</span>
              )}
            </div>
            <Field id={`client-${m}`} label="Client key" hint="boleh terlihat">
              <input
                id={`client-${m}`}
                value={i.clientKey}
                onChange={(e) => ubah(m, { clientKey: e.target.value, hapus: false })}
                placeholder={`${AWALAN_KUNCI[m].client}…`}
                autoComplete="off"
                spellCheck={false}
                className={inputCls}
              />
            </Field>
            <Field
              id={`server-${m}`}
              label="Server key"
              hint={terisi ? `terisi, berakhiran ${s.serverKeyAkhir}` : "belum diisi"}
            >
              <input
                id={`server-${m}`}
                type="password"
                value={i.serverKey}
                onChange={(e) => ubah(m, { serverKey: e.target.value, hapus: false })}
                placeholder={terisi ? "Kosongkan bila tidak diubah" : `${AWALAN_KUNCI[m].server}…`}
                autoComplete="new-password"
                spellCheck={false}
                className={inputCls}
              />
            </Field>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
              <button
                type="button"
                disabled={uji !== null || !s.serverKeyTerisi || i.serverKey !== ""}
                onClick={() => void ujiKoneksi(m)}
                className="h-9 cursor-pointer border-[1.5px] border-ink bg-paper px-3 text-sm font-bold text-ink hover:bg-pen-tint disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uji === m ? "Menguji…" : "Uji koneksi"}
              </button>
              {s.serverKeyTerisi && (
                <button
                  type="button"
                  onClick={() => ubah(m, { hapus: !i.hapus, serverKey: "" })}
                  className="cursor-pointer text-[13px] font-semibold text-redpen-text underline"
                >
                  {i.hapus ? "Batal hapus" : "Hapus kunci ini"}
                </button>
              )}
              {i.serverKey !== "" && <span className="text-[12.5px] text-muted">Simpan dulu sebelum menguji.</span>}
              {i.hapus && <span className="text-[12.5px] text-muted">Kunci dihapus saat Anda menyimpan.</span>}
            </div>
            {hasilUji[m] && (
              <p
                role="status"
                className={`mt-2 flex gap-2 text-sm ${hasilUji[m]!.ok ? "text-ink" : "text-redpen-text"}`}
              >
                <span className="font-mono font-semibold">{hasilUji[m]!.ok ? "✓" : "!"}</span>
                {hasilUji[m]!.pesan}
              </p>
            )}
          </section>
        );
      })}

      {error && (
        <p role="alert" className="mt-5 flex gap-2 text-sm text-redpen-text">
          <span className="font-mono font-semibold">!</span>
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} aria-busy={busy} className={`${primaryBtn} mt-6 max-w-[320px]`}>
        {busy ? "Menyimpan…" : "Simpan"}
        <span aria-hidden="true">→</span>
      </button>
      <p className={`${labelCls} mt-3 font-normal text-muted normal-case`}>
        Perubahan mode berlaku dalam sekitar 30 detik di semua server.
      </p>
    </form>
  );
}
