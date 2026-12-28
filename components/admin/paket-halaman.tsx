"use client";

import { useState } from "react";
import { Field, inputCls, labelCls, primaryBtn } from "@/components/auth/field";
import type { Pengaturan } from "@/lib/admin-schemas";
import { JUMLAH_MAX } from "@/lib/data/mapel";
import { konfirmasi, notif } from "@/lib/notif";
import {
  HARGA_MAKS,
  KEUNGGULAN_MAKS,
  paketInputSchema,
  rupiah,
  type DaftarPaketAdmin,
  type Paket,
  type PaketInput,
} from "@/lib/paket-schemas";
import { adminFetch } from "./admin-api";
import { Galat, JudulHalaman } from "./halaman";
import { useMuat } from "./use-muat";

const PENGANTAR =
  "Paket yang ditawarkan ke guru: harga, jatah bulanan, dan fitur. Paket baru berlaku bagi pengguna setelah penagihan dinyalakan; selama mati, semua pengguna memakai kuota beta dan semua fitur terbuka.";

const KOSONG: PaketInput = {
  id: "", nama: "", deskripsi: "", urutan: 10, aktif: true, hargaBulan: 0, hargaSemester: 0,
  kuotaSoal: 10, kuotaRpm: 0, maksSoal: 20, bolehPdf: false, bolehPaketAb: false, maksKop: 1, footerMerek: false, bolehReferral: false, keunggulan: [],
};

export function PaketHalaman() {
  const r = useMuat<DaftarPaketAdmin>("/api/admin/paket");
  return (
    <>
      <JudulHalaman judul="Paket" pengantar={PENGANTAR} />
      {!r ? (
        <p className="text-sm text-muted">Memuat…</p>
      ) : !r.ok ? (
        <Galat>{r.error}</Galat>
      ) : (
        <Daftar awal={r.data} />
      )}
    </>
  );
}

/** Saklar "Penagihan aktif": nyala = jatah dan fitur mengikuti paket pengguna. */
function SaklarPenagihan({ tabelSiap }: { tabelSiap: boolean }) {
  const r = useMuat<Pengaturan>("/api/admin/settings");
  const [baru, setBaru] = useState<Pengaturan | null>(null);
  const [busy, setBusy] = useState(false);
  const p = baru ?? (r?.ok ? r.data : null);
  if (!r) return null;
  if (!p) return <Galat>{r.ok ? "" : r.error}</Galat>;

  async function ubah(nyala: boolean) {
    if (!p) return;
    const ya = await konfirmasi(
      nyala
        ? {
            judul: "Nyalakan penagihan?",
            isi: "Jatah soal dan fitur (PDF, Paket A/B, profil kop, footer) langsung mengikuti paket masing-masing pengguna. Akun tanpa paket memakai paket bawaan, dan kuota khusus per akun tidak dipakai lagi. Halaman beli belum tersedia: pengguna hanya bisa naik paket lewat Beri paket dari admin.",
            ya: "Ya, nyalakan",
            bahaya: true,
          }
        : { judul: "Matikan penagihan?", isi: "Semua pengguna kembali memakai kuota beta dan semua fitur terbuka.", ya: "Ya, matikan" },
    );
    if (!ya) return;
    setBusy(true);
    const res = await adminFetch<Pengaturan>("/api/admin/settings", { method: "PUT", body: JSON.stringify({ ...p, penagihanAktif: nyala }) });
    setBusy(false);
    if (!res.ok) return void notif.galat(res.error);
    setBaru(res.data);
    notif.sukses(nyala ? "Penagihan dinyalakan. Berlaku dalam sekitar 30 detik." : "Penagihan dimatikan.");
  }

  return (
    <div className="flex items-start justify-between gap-4 border-[1.5px] border-ink bg-white p-4">
      <div>
        <label htmlFor="penagihan" className={labelCls}>Penagihan aktif</label>
        <p className="mt-1 text-sm text-muted">
          {p.penagihanAktif
            ? "Nyala: jatah dan fitur mengikuti paket. Kuota beta dan kuota khusus per akun tidak dipakai."
            : "Mati: semua pengguna memakai kuota beta dan semua fitur terbuka."}
          {!tabelSiap && " Tabel paket belum ada, jalankan SQL-nya dulu."}
        </p>
      </div>
      <button
        id="penagihan"
        type="button"
        role="switch"
        aria-checked={p.penagihanAktif}
        disabled={busy || (!tabelSiap && !p.penagihanAktif)}
        onClick={() => void ubah(!p.penagihanAktif)}
        className={`h-9 w-20 shrink-0 cursor-pointer border-[1.5px] border-ink text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50 ${p.penagihanAktif ? "bg-pen text-white" : "bg-paper text-ink"}`}
      >
        {p.penagihanAktif ? "NYALA" : "MATI"}
      </button>
    </div>
  );
}

function Daftar({ awal }: { awal: DaftarPaketAdmin }) {
  const [data, setData] = useState(awal);
  // id paket yang sedang diubah; "" = form paket baru; null = tidak ada form.
  const [edit, setEdit] = useState<string | null>(null);

  const terima = (d: DaftarPaketAdmin) => {
    setData(d);
    setEdit(null);
  };

  async function hapus(p: Paket) {
    const ya = await konfirmasi({
      judul: `Hapus paket ${p.nama}?`,
      isi: "Paket ini hilang dari daftar. Pengguna yang sudah membelinya tidak boleh terdampak, jadi hapus hanya paket yang belum pernah dijual.",
      ya: "Ya, hapus",
      bahaya: true,
    });
    if (!ya) return;
    const r = await adminFetch<DaftarPaketAdmin>(`/api/admin/paket?id=${encodeURIComponent(p.id)}`, { method: "DELETE" });
    if (!r.ok) return void notif.galat(r.error);
    terima(r.data);
    notif.sukses("Paket dihapus.");
  }

  return (
    <div className="flex max-w-[720px] flex-col gap-4">
      <SaklarPenagihan tabelSiap={data.tabelSiap} />
      {!data.tabelSiap && (
        <p role="alert" className="flex gap-2 border-[1.5px] border-ink bg-pen-tint p-3 text-sm">
          <span className="font-mono font-semibold">!</span>
          Tabel paket belum ada di database, jadi yang tampil adalah isian awal dan belum bisa disimpan. Jalankan SQL paket di Supabase dulu.
        </p>
      )}

      <ul className="flex flex-col gap-3">
        {data.paket.map((p) => (
          <li key={p.id} className="border-[1.5px] border-ink bg-white">
            {edit === p.id ? (
              <FormPaket awal={p} baru={false} onSelesai={terima} onBatal={() => setEdit(null)} />
            ) : (
              <Ringkasan p={p} onUbah={() => setEdit(p.id)} onHapus={() => void hapus(p)} />
            )}
          </li>
        ))}
      </ul>

      {edit === "" ? (
        <div className="border-[1.5px] border-ink bg-white">
          <FormPaket awal={KOSONG} baru onSelesai={terima} onBatal={() => setEdit(null)} />
        </div>
      ) : (
        <button
          type="button"
          disabled={!data.tabelSiap}
          onClick={() => setEdit("")}
          className="h-11 w-fit cursor-pointer border-[1.5px] border-ink bg-paper px-4 text-sm font-bold text-ink hover:bg-pen-tint disabled:cursor-not-allowed disabled:opacity-50"
        >
          + Tambah paket
        </button>
      )}
    </div>
  );
}

// Paket berbayar dengan harga 0 berarti periode itu tidak dijual (bukan gratis).
const harga = (p: Paket, v: number) => (p.bawaan ? "Gratis" : v === 0 ? "Tidak dijual" : rupiah(v));

const lencana = "border px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase";

function Ringkasan({ p, onUbah, onHapus }: { p: Paket; onUbah: () => void; onHapus: () => void }) {
  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 className="text-2xl font-black font-stretch-[70%] uppercase">{p.nama}</h3>
        <span className="font-mono text-xs text-muted">{p.id}</span>
        {p.bawaan && <span className={`${lencana} border-ink`}>Bawaan akun tanpa langganan</span>}
        {!p.aktif && <span className={`${lencana} border-bubble text-muted`}>Nonaktif</span>}
      </div>
      {p.deskripsi && <p className="text-sm text-ink-soft">{p.deskripsi}</p>}
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
        {[
          ["Per bulan", harga(p, p.hargaBulan)],
          ["Per semester", harga(p, p.hargaSemester)],
          ["Soal / bulan", String(p.kuotaSoal)],
          ["RPM / bulan", String(p.kuotaRpm)],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className={`${labelCls} text-muted`}>{k}</dt>
            <dd className="font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="text-[13px] text-muted">
        {[p.bolehPdf ? "PDF" : "tanpa PDF", p.bolehPaketAb ? "Paket A/B" : "tanpa Paket A/B", `maks ${p.maksSoal} soal`, `${p.maksKop} profil kop`, p.bolehReferral ? "referral" : "tanpa referral", p.footerMerek ? "footer SiapAjar" : "dokumen bersih"].join(" · ")}
      </p>
      <div className="flex items-center gap-5">
        <button type="button" onClick={onUbah} className="h-9 cursor-pointer border-[1.5px] border-ink bg-paper px-3 text-sm font-bold hover:bg-pen-tint">
          Ubah
        </button>
        {!p.bawaan && (
          <button type="button" onClick={onHapus} className="cursor-pointer text-[13px] font-semibold text-redpen-text underline">
            Hapus
          </button>
        )}
      </div>
    </div>
  );
}

function Saklar({ id, label, nyala, onChange, nonaktif }: { id: string; label: string; nyala: boolean; onChange: (v: boolean) => void; nonaktif?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line py-3">
      <label htmlFor={id} className={labelCls}>{label}</label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={nyala}
        disabled={nonaktif}
        onClick={() => onChange(!nyala)}
        className={`h-9 w-20 shrink-0 cursor-pointer border-[1.5px] border-ink text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50 ${nyala ? "bg-pen text-white" : "bg-paper text-ink"}`}
      >
        {nyala ? "YA" : "TIDAK"}
      </button>
    </div>
  );
}

function FormPaket({ awal, baru, onSelesai, onBatal }: { awal: PaketInput & { bawaan?: boolean }; baru: boolean; onSelesai: (d: DaftarPaketAdmin) => void; onBatal: () => void }) {
  const [p, setP] = useState<PaketInput>(awal);
  const [baris, setBaris] = useState(awal.keunggulan.join("\n"));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bawaan = awal.bawaan === true;
  const ubah = (patch: Partial<PaketInput>) => {
    setP((x) => ({ ...x, ...patch }));
    setError(null);
  };
  const angka = (v: string, maks: number) => Math.min(maks, Number(v.replace(/\D/g, "")) || 0);
  const num = (id: keyof PaketInput, label: string, hint: string | undefined, maks: number, nonaktif = false) => (
    <Field id={`p-${id}`} label={label} hint={hint}>
      <input
        id={`p-${id}`}
        inputMode="numeric"
        disabled={nonaktif}
        value={String(p[id])}
        onChange={(e) => ubah({ [id]: angka(e.target.value, maks) })}
        onFocus={(e) => e.currentTarget.select()}
        className={`${inputCls} disabled:opacity-50`}
      />
    </Field>
  );

  async function simpan() {
    const keunggulan = baris.split("\n").map((s) => s.trim()).filter(Boolean);
    const cek = paketInputSchema.safeParse({ ...p, keunggulan });
    if (!cek.success) return setError(cek.error.issues[0]?.message ?? "Isian tidak valid.");
    setBusy(true);
    const r = await adminFetch<DaftarPaketAdmin>("/api/admin/paket", { method: baru ? "POST" : "PUT", body: JSON.stringify(cek.data) });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    onSelesai(r.data);
    notif.sukses(baru ? "Paket ditambahkan." : "Paket tersimpan.");
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void simpan();
      }}
      className="flex flex-col p-4"
    >
      <h3 className="mb-1 text-2xl font-black font-stretch-[70%] uppercase">{baru ? "Paket baru" : `Ubah ${awal.nama}`}</h3>
      {baru && (
        <Field id="p-id" label="ID paket" hint="huruf kecil, angka, tanda -; tidak bisa diubah nanti">
          <input id="p-id" value={p.id} onChange={(e) => ubah({ id: e.target.value.toLowerCase() })} placeholder="mis. sekolah" autoComplete="off" className={inputCls} />
        </Field>
      )}
      <Field id="p-nama" label="Nama paket">
        <input id="p-nama" value={p.nama} maxLength={40} onChange={(e) => ubah({ nama: e.target.value })} className={inputCls} />
      </Field>
      <Field id="p-deskripsi" label="Deskripsi singkat" hint={`${p.deskripsi.length}/200`}>
        <input id="p-deskripsi" value={p.deskripsi} maxLength={200} onChange={(e) => ubah({ deskripsi: e.target.value })} className={inputCls} />
      </Field>
      {num("hargaBulan", "Harga per bulan", bawaan ? "paket bawaan selalu gratis" : "rupiah", HARGA_MAKS, bawaan)}
      {num("hargaSemester", "Harga per semester", bawaan ? undefined : "rupiah, 0 = tidak dijual per semester", HARGA_MAKS, bawaan)}
      {num("kuotaSoal", "Jatah soal", "pembuatan soal per bulan", 1000)}
      {num("kuotaRpm", "Jatah RPM", "per bulan, 0 = tanpa RPM", 1000)}
      {num("maksSoal", "Maks. soal per dokumen", `5–${JUMLAH_MAX}; selama penagihan mati selalu ${JUMLAH_MAX}`, JUMLAH_MAX)}
      {num("maksKop", "Profil kop", "jumlah profil yang boleh disimpan (1–20)", 20)}
      <Saklar id="p-pdf" label="Unduh PDF" nyala={p.bolehPdf} onChange={(v) => ubah({ bolehPdf: v })} />
      <Saklar id="p-ab" label="Paket soal A dan B" nyala={p.bolehPaketAb} onChange={(v) => ubah({ bolehPaketAb: v })} />
      <Saklar id="p-footer" label="Footer “Dibuat dengan SiapAjar” di Word" nyala={p.footerMerek} onChange={(v) => ubah({ footerMerek: v })} />
      <Saklar id="p-referral" label="Boleh memakai referral (membagikan tautan undangan)" nyala={p.bolehReferral} onChange={(v) => ubah({ bolehReferral: v })} />
      <Saklar id="p-aktif" label="Ditawarkan untuk dibeli" nyala={bawaan ? true : p.aktif} nonaktif={bawaan} onChange={(v) => ubah({ aktif: v })} />
      {num("urutan", "Urutan tampil", "angka kecil tampil lebih dulu", 1000)}
      <Field id="p-keunggulan" label="Keunggulan" hint={`satu per baris, maks ${KEUNGGULAN_MAKS}; tampil di halaman pilih paket`}>
        <textarea
          id="p-keunggulan"
          rows={5}
          value={baris}
          onChange={(e) => {
            setBaris(e.target.value);
            setError(null);
          }}
          className="w-full min-w-0 resize-y border-0 border-b-2 border-ink bg-transparent p-0 py-1 text-base font-semibold text-ink outline-none focus:border-pen"
        />
      </Field>
      {error && (
        <p role="alert" className="mt-3 flex gap-2 text-sm text-redpen-text">
          <span className="font-mono font-semibold">!</span>
          {error}
        </p>
      )}
      <div className="mt-4 flex items-center gap-4">
        <button type="submit" disabled={busy} aria-busy={busy} className={`${primaryBtn} max-w-[260px]`}>
          {busy ? "Menyimpan…" : "Simpan paket"}
          <span aria-hidden="true">→</span>
        </button>
        <button type="button" onClick={onBatal} className="cursor-pointer text-sm font-semibold underline">
          Batal
        </button>
      </div>
    </form>
  );
}
