"use client";

import Link from "next/link";
import { useState } from "react";
import { BANNER_MAX, KUOTA_MAX, pengaturanSchema, type Pengaturan } from "@/lib/admin-schemas";
import { Field, inputCls, labelCls, primaryBtn } from "@/components/auth/field";
import { notif } from "@/lib/notif";
import { adminFetch } from "./admin-api";

function Saklar({
  id,
  label,
  deskripsi,
  nyala,
  onChange,
}: {
  id: string;
  label: string;
  deskripsi: string;
  nyala: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line py-3.5">
      <div>
        <label htmlFor={id} className={labelCls}>
          {label}
        </label>
        <p className="mt-1 text-sm text-muted">{deskripsi}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={nyala}
        onClick={() => onChange(!nyala)}
        className={`h-9 w-20 shrink-0 cursor-pointer border-[1.5px] border-ink text-sm font-bold ${
          nyala ? "bg-pen text-white" : "bg-paper text-ink"
        }`}
      >
        {nyala ? "NYALA" : "MATI"}
      </button>
    </div>
  );
}

/**
 * Form pengaturan aplikasi. Dibagi dua halaman (`umum` dan `referral`); keduanya menyimpan
 * seluruh pengaturan, jadi bagian yang tidak tampil tetap memakai nilai terakhir dari server.
 */
export function PengaturanTab({ awal, bagian }: { awal: Pengaturan; bagian: "umum" | "referral" }) {
  const [p, setP] = useState<Pengaturan>(awal);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const angka = (v: string) => (v === "" ? 0 : Number(v.replace(/\D/g, "")) || 0);
  const ubah = (patch: Partial<Pengaturan>) => {
    setP((x) => ({ ...x, ...patch }));
  };

  async function simpan() {
    setError(null);
    const cek = pengaturanSchema.safeParse(p);
    if (!cek.success) return setError(cek.error.issues[0]?.message ?? "Isian tidak valid.");
    setBusy(true);
    const r = await adminFetch<Pengaturan>("/api/admin/settings", { method: "PUT", body: JSON.stringify(cek.data) });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setP(r.data);
    notif.sukses("Pengaturan tersimpan. Berlaku dalam sekitar 30 detik di semua pengguna.");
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
      {bagian === "umum" && (
        <>
      <h2 className="mb-1 text-2xl font-black font-stretch-[70%] uppercase">Kuota pemakaian</h2>
      <p className="mb-2 text-sm text-muted">
        Jumlah permintaan buat soal per 7 hari. Isi 0 untuk menutup. Tamu dihitung per alamat IP, pengguna login per akun (selama penagihan mati).
      </p>
      <Field id="kuotaTamu" label="Tamu (tanpa login)" hint="per 7 hari">
        <input
          id="kuotaTamu"
          inputMode="numeric"
          value={p.kuotaTamu}
          onChange={(e) => ubah({ kuotaTamu: Math.min(KUOTA_MAX, angka(e.target.value)) })}
          onFocus={(e) => e.currentTarget.select()}
          className={inputCls}
        />
      </Field>
      {p.penagihanAktif ? (
        <div className="border-b border-line py-3.5">
          <span className={labelCls}>Pengguna login</span>
          <p className="mt-1 text-sm text-muted">
            Penagihan sedang aktif, jadi jatah pengguna login mengikuti paketnya (per 30 hari) dan angka umum tidak dipakai. Atur jatahnya di{" "}
            <Link href="/admin/paket" className="font-semibold text-pen underline">halaman Paket</Link>.
          </p>
        </div>
      ) : (
        <Field id="kuotaLogin" label="Pengguna login" hint="per 7 hari, bisa ditimpa per akun; dipakai selama penagihan mati">
          <input
            id="kuotaLogin"
            inputMode="numeric"
            value={p.kuotaLogin}
            onChange={(e) => ubah({ kuotaLogin: Math.min(KUOTA_MAX, angka(e.target.value)) })}
            onFocus={(e) => e.currentTarget.select()}
            className={inputCls}
          />
        </Field>
      )}

      <h2 className="mt-8 mb-1 text-2xl font-black font-stretch-[70%] uppercase">Banner pengumuman</h2>
      <Saklar
        id="bannerAktif"
        label="Tampilkan banner"
        deskripsi="Muncul di bagian atas semua halaman, mis. info perawatan."
        nyala={p.bannerAktif}
        onChange={(v) => ubah({ bannerAktif: v })}
      />
      <Field id="bannerTeks" label="Teks banner" hint={`${p.bannerTeks.length}/${BANNER_MAX}`}>
        <input
          id="bannerTeks"
          value={p.bannerTeks}
          maxLength={BANNER_MAX}
          onChange={(e) => ubah({ bannerTeks: e.target.value })}
          placeholder="Mis. Sabtu 20.00-22.00 WIB layanan dalam perawatan."
          className={inputCls}
        />
      </Field>

      <h2 className="mt-8 mb-1 text-2xl font-black font-stretch-[70%] uppercase">Pendaftaran</h2>
      <Saklar
        id="pendaftaranDibuka"
        label="Pendaftaran akun baru"
        deskripsi="Bila mati, akun baru (Google maupun email) ditolak. Pengguna lama tetap bisa masuk."
        nyala={p.pendaftaranDibuka}
        onChange={(v) => ubah({ pendaftaranDibuka: v })}
      />

        </>
      )}
      {bagian === "referral" && (
        <>
      <h2 className="mb-1 text-2xl font-black font-stretch-[70%] uppercase">Pengaturan referral</h2>
      <Saklar
        id="referralAktif"
        label="Referral aktif"
        deskripsi="Pemegang paket yang mengizinkan referral (atur di halaman Paket) mendapat tautan undangan dan tambahan jatah setelah teman yang diundang membuat soal pertamanya. Teman yang diundang mendapat diskon untuk pembelian pertamanya. Bila mati, tautan tidak dipakai, bonus dan diskon tidak dihitung (data undangan tetap tersimpan)."
        nyala={p.referralAktif}
        onChange={(v) => ubah({ referralAktif: v })}
      />
      <Field id="bonusPengundang" label="Bonus untuk pengundang" hint="tambahan jatah soal per periode (minggu selama beta, bulan setelah penagihan), tiap teman aktif">
        <input
          id="bonusPengundang"
          inputMode="numeric"
          value={p.bonusPengundang}
          onChange={(e) => ubah({ bonusPengundang: Math.min(KUOTA_MAX, angka(e.target.value)) })}
          onFocus={(e) => e.currentTarget.select()}
          className={inputCls}
        />
      </Field>
      <Field id="bonusMaks" label="Batas total bonus pengundang" hint="tambahan jatah soal maksimal per periode">
        <input
          id="bonusMaks"
          inputMode="numeric"
          value={p.bonusMaks}
          onChange={(e) => ubah({ bonusMaks: Math.min(KUOTA_MAX, angka(e.target.value)) })}
          onFocus={(e) => e.currentTarget.select()}
          className={inputCls}
        />
      </Field>
      <Field id="diskonDiundang" label="Diskon untuk teman yang diundang" hint="persen, hanya pembelian paket pertama, semua periode (maksimal 90)">
        <input
          id="diskonDiundang"
          inputMode="numeric"
          value={p.diskonDiundang}
          onChange={(e) => ubah({ diskonDiundang: Math.min(90, angka(e.target.value)) })}
          onFocus={(e) => e.currentTarget.select()}
          className={inputCls}
        />
      </Field>

        </>
      )}

      {error && (
        <p role="alert" className="mt-4 flex gap-2 text-sm text-redpen-text">
          <span className="font-mono font-semibold">!</span>
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} aria-busy={busy} className={`${primaryBtn} mt-5 max-w-[320px]`}>
        {busy ? "Menyimpan…" : "Simpan pengaturan"}
        <span aria-hidden="true">→</span>
      </button>
    </form>
  );
}
