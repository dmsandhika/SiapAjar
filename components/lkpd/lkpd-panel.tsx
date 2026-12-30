"use client";

import { useState } from "react";
import { usePakaiKop } from "@/components/rpm/pakai-kop";
import { useHak } from "@/lib/hak-client";
import { HAK_BETA } from "@/lib/hak-schemas";
import { segarkanKuota } from "@/lib/kuota-client";
import type { LkpdDokumen } from "@/lib/lkpd/schemas";
import { notif } from "@/lib/notif";
import type { RpmDokumen } from "@/lib/rpm/schemas";
import { kopSchema } from "@/lib/schemas";

type Format = "docx" | "pdf";
const NAMA_FORMAT: Record<Format, string> = { docx: "Word", pdf: "PDF" };

const labelCls = "font-mono text-[11.5px] font-semibold tracking-[0.5px] uppercase";
const inputCls = "h-10 w-full min-w-0 border-0 bg-transparent p-0 text-[17px] font-semibold text-ink outline-none placeholder:font-normal placeholder:text-bubble focus-visible:bg-pen-tint";
const aksiCls = "h-10 cursor-pointer border-[1.5px] border-ink bg-paper px-4 font-mono text-xs font-semibold uppercase hover:bg-pen-tint disabled:cursor-not-allowed disabled:opacity-70";
const judulBagian = "mb-2 border-b-[1.5px] border-ink pb-1 font-mono text-xs font-semibold tracking-[0.5px] uppercase";
const subjudul = "mt-4 mb-1 text-[15px] font-bold";

/**
 * Halaman LKPD: pilih pertemuan dari RPM, buat (satu panggilan AI per pertemuan), lihat, lalu unduh.
 * Daftar LKPD disimpan oleh pemanggil supaya tetap ada saat guru kembali ke RPM.
 */
export function LkpdPanel({
  rpm,
  rpmId,
  daftar,
  onTambah,
  onBack,
}: {
  rpm: RpmDokumen;
  /** Id RPM di Riwayat; null bila RPM tidak tersimpan (LKPD pun tidak bisa disimpan di akun). */
  rpmId: string | null;
  daftar: LkpdDokumen[];
  onTambah: (l: LkpdDokumen) => void;
  onBack: () => void;
}) {
  const hak = useHak();
  const fitur = hak ?? HAK_BETA;
  const { kop, set } = usePakaiKop();
  const [aktif, setAktif] = useState<number | null>(daftar[0]?.identitas.pertemuan ?? null);
  const [membuat, setMembuat] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [kunci, setKunci] = useState(true);
  const [busy, setBusy] = useState<Format | null>(null);
  const [errorUnduh, setErrorUnduh] = useState<string | null>(null);

  const lkpd = daftar.find((l) => l.identitas.pertemuan === aktif) ?? null;
  const sudah = (ke: number) => daftar.some((l) => l.identitas.pertemuan === ke);

  async function buat(ke: number) {
    if (membuat !== null) return;
    setError(null);
    setMembuat(ke);
    try {
      const res = await fetch("/api/lkpd", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ hasil: rpm, pertemuan: ke, rpmId }),
        signal: AbortSignal.timeout(65_000),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: LkpdDokumen; error?: string; tersimpan?: boolean } | null;
      if (!res.ok || !json?.ok || !json.data) {
        setError(json?.error ?? "Gagal membuat LKPD. Coba lagi.");
        return;
      }
      onTambah(json.data);
      setAktif(ke);
      if (!rpmId) notif.info(`LKPD pertemuan ${ke} sudah jadi. RPM ini belum tersimpan di Riwayat, jadi LKPD-nya hanya ada di tab ini. Unduh sebelum menutup halaman.`);
      else if (json.tersimpan) notif.sukses(`LKPD pertemuan ${ke} sudah jadi dan tersimpan bersama RPM di Riwayat.`);
      else notif.info(`LKPD pertemuan ${ke} sudah jadi, tetapi belum tersimpan di Riwayat. Unduh dulu supaya aman.`);
    } catch (e) {
      const habis = e instanceof DOMException && (e.name === "TimeoutError" || e.name === "AbortError");
      setError(habis ? "Pembuatan LKPD terlalu lama. Coba lagi." : "Tidak bisa terhubung ke server. Periksa koneksi Anda.");
    } finally {
      setMembuat(null);
      segarkanKuota();
    }
  }

  async function unduh(format: Format) {
    if (!lkpd) return;
    setErrorUnduh(null);
    if (format === "pdf" && !fitur.bolehPdf) return;
    const parsed = kopSchema.safeParse(kop);
    if (!parsed.success) {
      setErrorUnduh(parsed.error.issues[0]?.message ?? "Data kop belum lengkap.");
      return;
    }
    setBusy(format);
    try {
      const data = { kop: parsed.data, hasil: lkpd, kunci, merek: fitur.footerMerek };
      if (format === "pdf") {
        const { downloadLkpdPdf } = await import("@/lib/pdf/lkpd-pdf");
        await downloadLkpdPdf(data);
      } else {
        const { downloadLkpdDocx } = await import("@/lib/docx/lkpd-docx");
        await downloadLkpdDocx(data);
      }
      notif.sukses(`File ${NAMA_FORMAT[format]} LKPD sudah diunduh.`);
    } catch {
      setErrorUnduh(`Gagal membuat dokumen ${NAMA_FORMAT[format]}. Coba lagi.`);
      notif.galat(`Gagal membuat dokumen ${NAMA_FORMAT[format]}. Coba lagi.`);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center justify-between gap-3 border-b-[1.5px] border-ink bg-paper px-5 py-3 lg:px-8">
        <div className="min-w-0">
          <h2 className="truncate text-[20px] font-black font-stretch-[70%] uppercase">LKPD {rpm.identitas.mapel}</h2>
          <p className="truncate font-mono text-xs text-muted">Lembar kerja murid, satu per pertemuan</p>
        </div>
        <button type="button" onClick={onBack} className="hidden shrink-0 cursor-pointer text-sm font-semibold text-pen hover:text-pen-dark lg:block">← Kembali ke RPM</button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pt-5 pb-16 lg:px-8">
        <div className="mx-auto flex max-w-[860px] flex-col gap-4">
          <section aria-labelledby="lkpd-pilih" className="border border-line bg-white p-4">
            <h3 id="lkpd-pilih" className="mb-1 font-mono text-xs font-semibold tracking-[0.5px] uppercase">Pilih pertemuan</h3>
            <p className="mb-3 text-[13.5px] leading-snug text-ink-soft">
              LKPD dibuat dari kegiatan murid pada pertemuan itu. Satu LKPD memakai satu jatah LKPD (jatahnya mengikuti jatah RPM Anda). LKPD tersimpan bersama RPM ini di Riwayat; membuat ulang menimpa yang lama.
            </p>
            <ul className="flex flex-col gap-2">
              {rpm.pertemuan.map((p) => {
                const ada = sudah(p.pertemuan);
                const sibuk = membuat === p.pertemuan;
                return (
                  <li key={p.pertemuan} className={`flex flex-wrap items-center justify-between gap-2 border-[1.5px] px-3 py-2 ${aktif === p.pertemuan ? "border-ink bg-pen-tint" : "border-line"}`}>
                    <div className="min-w-0">
                      <p className="text-[15px] font-bold">Pertemuan {p.pertemuan}</p>
                      <p className="font-mono text-xs text-muted">{p.tujuan.length > 0 ? `Tujuan ${p.tujuan.join(", ")}` : "Semua tujuan"}{ada ? " · sudah dibuat" : ""}</p>
                    </div>
                    <div className="flex gap-2">
                      {ada && (
                        <button type="button" onClick={() => setAktif(p.pertemuan)} className={aksiCls}>Lihat</button>
                      )}
                      <button
                        type="button"
                        onClick={() => void buat(p.pertemuan)}
                        disabled={membuat !== null}
                        aria-busy={sibuk}
                        className={`${aksiCls} ${ada ? "" : "bg-pen text-white hover:bg-pen-dark"}`}
                      >
                        {sibuk ? "Menyusun…" : ada ? "Buat ulang" : "Buat LKPD"}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            {membuat !== null && <p role="status" className="mt-3 font-mono text-xs text-muted">Menyusun LKPD pertemuan {membuat}… biasanya 10 sampai 25 detik.</p>}
            {error && (
              <p role="alert" className="mt-3 flex gap-2 text-sm text-redpen-text">
                <span className="font-mono font-semibold">!</span>
                {error}
              </p>
            )}
          </section>

          {lkpd && (
            <>
              <article aria-label={`LKPD pertemuan ${lkpd.identitas.pertemuan}`} className="bg-white p-5 font-print ring-1 ring-line lg:p-6 xl:p-9">
                <header className="mb-4 text-center">
                  <h3 className="text-[17px] font-bold tracking-wide uppercase">Lembar Kerja Peserta Didik (LKPD)</h3>
                  <p className="text-[15px]">{lkpd.identitas.mapel} · Kelas {lkpd.identitas.kelas} ({lkpd.identitas.jenjang}) · Pertemuan {lkpd.identitas.pertemuan}</p>
                </header>
                <p className="mb-1 text-[13px] text-muted">Nama: ______________________ &nbsp; Kelas/No. absen: ________ &nbsp; Tanggal: ____________</p>
                <h4 className="my-3 text-center text-[20px] font-bold">{lkpd.judul}</h4>

                {lkpd.tujuan.length > 0 && (
                  <>
                    <h5 className={judulBagian}>Tujuan pembelajaran</h5>
                    {lkpd.tujuan.map((t) => <p key={t.id} className="text-[15px] leading-snug"><b>{t.id}.</b> {t.rumusan}</p>)}
                  </>
                )}
                <h5 className={`${judulBagian} mt-4`}>Petunjuk pengerjaan</h5>
                <ol className="list-decimal pl-5 text-[15px] leading-snug">{lkpd.petunjuk.map((p) => <li key={p}>{p}</li>)}</ol>
                {lkpd.alatBahan.length > 0 && (
                  <>
                    <h5 className={`${judulBagian} mt-4`}>Alat dan bahan</h5>
                    <ul className="list-disc pl-5 text-[15px] leading-snug">{lkpd.alatBahan.map((a) => <li key={a}>{a}</li>)}</ul>
                  </>
                )}

                {lkpd.kegiatan.map((k, ki) => (
                  <section key={k.judul + ki}>
                    <h5 className={`${judulBagian} mt-5`}>Kegiatan {ki + 1}: {k.judul}</h5>
                    {k.pengantar && <p className="mb-1 text-[15px] leading-snug whitespace-pre-line">{k.pengantar}</p>}
                    <ol className="flex flex-col gap-3 text-[15px] leading-snug">
                      {k.tugas.map((t, ti) => (
                        <li key={ti} className="flex gap-2">
                          <b className="shrink-0">{ki + 1}.{ti + 1}</b>
                          <div className="min-w-0 flex-1">
                            <p className="whitespace-pre-line">{t.teks}</p>
                            <div aria-hidden="true" className="mt-1 flex flex-col">
                              {Array.from({ length: Math.min(t.baris, 3) }, (_, n) => <span key={n} className="h-5 border-b border-dotted border-ink" />)}
                            </div>
                            {t.baris > 3 && <p className="mt-0.5 font-mono text-[11px] text-muted">+ {t.baris - 3} baris lagi di dokumen</p>}
                          </div>
                        </li>
                      ))}
                    </ol>
                  </section>
                ))}

                <h5 className={`${judulBagian} mt-5`}>Refleksi</h5>
                <ol className="list-decimal pl-5 text-[15px] leading-snug">{lkpd.refleksi.map((r) => <li key={r}>{r}</li>)}</ol>
              </article>

              <details className="border border-line bg-white p-4">
                <summary className="cursor-pointer font-mono text-xs font-semibold tracking-[0.5px] uppercase">Kunci jawaban (hanya untuk guru)</summary>
                <div className="mt-2 text-[14px] leading-snug">
                  {lkpd.kegiatan.map((k, ki) => (
                    <div key={k.judul + ki}>
                      <p className={subjudul}>Kegiatan {ki + 1}: {k.judul}</p>
                      <ul className="flex flex-col gap-1">{k.tugas.map((t, ti) => <li key={ti}><b>{ki + 1}.{ti + 1}</b> {t.kunci}</li>)}</ul>
                    </div>
                  ))}
                </div>
              </details>

              <form
                noValidate
                onSubmit={(e) => { e.preventDefault(); void unduh("docx"); }}
                aria-label="Unduh LKPD"
                className="flex flex-col border-[1.5px] border-ink bg-paper px-5 pb-5"
              >
                <h3 className="pt-4 pb-1 font-mono text-xs font-semibold tracking-[0.5px] uppercase">Unduh LKPD pertemuan {lkpd.identitas.pertemuan}</h3>
                <div className="flex flex-col gap-1 border-b border-line pt-2 pb-3">
                  <label htmlFor="lkpd-sekolah" className={labelCls}>Nama sekolah</label>
                  <input id="lkpd-sekolah" value={kop.sekolah} onChange={(e) => { set("sekolah", e.target.value); setErrorUnduh(null); }} maxLength={100} autoComplete="organization" placeholder="Contoh: SMA Negeri 1 Contoh" className={inputCls} />
                </div>
                <div className="flex flex-col gap-1 border-b border-line pt-3 pb-3">
                  <label htmlFor="lkpd-guru" className={labelCls}>Nama guru</label>
                  <input id="lkpd-guru" value={kop.guru} onChange={(e) => { set("guru", e.target.value); setErrorUnduh(null); }} maxLength={80} autoComplete="name" placeholder="Nama dan gelar" className={inputCls} />
                </div>
                <label className="flex cursor-pointer items-start gap-2 border-b border-line py-3 text-[14.5px] leading-snug">
                  <input type="checkbox" checked={kunci} onChange={(e) => setKunci(e.target.checked)} className="mt-1 size-4 accent-[var(--color-pen)]" />
                  <span>Sertakan kunci jawaban <span className="text-muted">(di halaman terakhir, terpisah dari lembar murid)</span></span>
                </label>
                {errorUnduh && <p role="alert" className="mt-3 flex gap-2 text-sm text-redpen-text"><span className="font-mono font-semibold">!</span>{errorUnduh}</p>}
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <button type="submit" disabled={busy !== null} aria-busy={busy === "docx"} className="flex h-12 flex-1 cursor-pointer items-center justify-between bg-pen px-4 text-base font-extrabold text-white uppercase hover:bg-pen-dark disabled:cursor-not-allowed disabled:opacity-70">
                    <span>{busy === "docx" ? "Menyiapkan…" : "Unduh Word"}</span>
                    <span className="font-mono text-xs font-medium normal-case">.docx</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void unduh("pdf")}
                    disabled={busy !== null || !fitur.bolehPdf}
                    aria-busy={busy === "pdf"}
                    className="flex h-12 flex-1 cursor-pointer items-center justify-between border-[1.5px] border-ink bg-paper px-4 text-base font-extrabold uppercase hover:bg-pen-tint disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span>{busy === "pdf" ? "Menyiapkan…" : "Unduh PDF"}</span>
                    <span className="font-mono text-xs font-medium text-muted normal-case">{!fitur.bolehPdf ? `paket ${hak?.naikKe.pdf ?? "berbayar"}` : ".pdf"}</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
