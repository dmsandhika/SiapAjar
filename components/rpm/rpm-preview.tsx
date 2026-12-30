"use client";

import { useEffect, useState } from "react";
import { notif } from "@/lib/notif";
import { NAMA_TAHAP } from "@/lib/rpm/fase";
import type { RpmDokumen } from "@/lib/rpm/schemas";
import { RpmEdit } from "./rpm-edit";
import { SumberRpm } from "./sumber-rpm";

const TAHAPAN = [
  "Membaca CP dan merumuskan tujuan pembelajaran…",
  "Memilih dimensi profil dan praktik pedagogis…",
  "Menyusun langkah pembelajaran tiap pertemuan…",
  "Menyusun asesmen dan rubrik…",
  "Memeriksa durasi dan kelengkapan…",
];

export function RpmLoading({ info }: { info: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setI((n) => Math.min(n + 1, TAHAPAN.length - 1)), 7000);
    return () => window.clearInterval(t);
  }, []);
  return (
    <div role="status" aria-live="polite" className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <div aria-hidden="true" className="h-1.5 w-56 overflow-hidden bg-line">
        <div className="h-full w-full animate-pulse bg-pen" />
      </div>
      <p className="text-lg font-bold">Menyusun RPM</p>
      <p className="text-sm text-ink-soft">{TAHAPAN[i]}</p>
      <p className="font-mono text-xs text-muted">{info}</p>
    </div>
  );
}

const judulBagian = "mb-2 border-b-[1.5px] border-ink pb-1 font-mono text-xs font-semibold tracking-[0.5px] uppercase";
const subjudul = "mt-4 mb-1 text-[15px] font-bold";

function Baris({ label, isi }: { label: string; isi: string }) {
  if (!isi) return null;
  return (
    <p className="text-[15px] leading-snug">
      <span className="font-bold">{label}: </span>
      <span className="whitespace-pre-line">{isi}</span>
    </p>
  );
}

export function RpmPreview({
  hasil,
  meta,
  tersimpan,
  dimensiDipilih,
  onUbah,
  onNext,
  jumlahLkpd,
  onLkpd,
}: {
  hasil: RpmDokumen;
  meta: string;
  tersimpan: boolean | null;
  /** Dimensi yang dipilih guru di form (untuk menghitung ulang peringatan setelah edit). */
  dimensiDipilih: readonly string[];
  /** RPM hasil edit; pemanggil menyimpannya (layar, sementara, Riwayat). */
  onUbah: (baru: RpmDokumen) => void;
  onNext: () => void;
  /** Jumlah LKPD yang sudah dibuat dari RPM ini, dan pembuka halaman LKPD. */
  jumlahLkpd: number;
  onLkpd: () => void;
}) {
  const { identitas: i } = hasil;
  const [edit, setEdit] = useState(false);
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center justify-between gap-3 border-b-[1.5px] border-ink bg-paper px-5 py-3 lg:px-8">
        <div className="min-w-0">
          <h2 className="truncate text-[20px] font-black font-stretch-[70%] uppercase">RPM {i.mapel}</h2>
          <p className="truncate font-mono text-xs text-muted">
            {meta}
            {tersimpan === true ? " · Tersimpan di Riwayat" : tersimpan === false ? " · Belum tersimpan di Riwayat" : ""}
          </p>
        </div>
        <button type="button" onClick={onNext} disabled={edit} className="hidden h-11 shrink-0 cursor-pointer items-center bg-pen px-5 text-[15px] font-extrabold text-white uppercase hover:bg-pen-dark disabled:cursor-not-allowed disabled:opacity-50 lg:flex">
          Lanjut ke unduh →
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pt-5 pb-40 lg:px-8 lg:pb-10">
        <div className="mx-auto flex max-w-[860px] flex-col gap-4">
          {hasil.peringatan.length > 0 && (
            <section aria-labelledby="rpm-periksa" className="border-[1.5px] border-redpen bg-white p-4">
              <h3 id="rpm-periksa" className="mb-1.5 font-mono text-xs font-semibold tracking-[0.5px] text-redpen-text uppercase">Perlu Anda periksa</h3>
              <ul className="flex list-disc flex-col gap-1 pl-5 text-[14px] leading-snug">
                {hasil.peringatan.map((p) => <li key={p}>{p}</li>)}
              </ul>
            </section>
          )}
          {hasil.catatan.length > 0 && (
            <section aria-labelledby="rpm-catatan" className="border border-line bg-white p-4">
              <h3 id="rpm-catatan" className="mb-1.5 font-mono text-xs font-semibold tracking-[0.5px] text-muted uppercase">Catatan AI untuk Anda (tidak ikut dicetak)</h3>
              <ul className="flex list-disc flex-col gap-1 pl-5 text-[14px] leading-snug">
                {hasil.catatan.map((c) => <li key={c}>{c}</li>)}
              </ul>
            </section>
          )}

          {edit ? (
            <RpmEdit
              hasil={hasil}
              dimensiDipilih={dimensiDipilih}
              onBatal={() => setEdit(false)}
              onSimpan={(baru) => {
                onUbah(baru);
                setEdit(false);
                notif.sukses("RPM diperbarui.");
                window.scrollTo({ top: 0, behavior: "instant" });
              }}
            />
          ) : (
            <>
          <div className="flex items-center justify-between gap-3 border border-line bg-white px-4 py-2.5">
            <p className="text-[13.5px] leading-snug text-ink-soft">Ada yang ingin disesuaikan? Teks RPM bisa Anda edit sebelum diunduh.</p>
            <button type="button" onClick={() => setEdit(true)} className="h-9 shrink-0 cursor-pointer border-[1.5px] border-ink bg-paper px-3 font-mono text-xs font-semibold uppercase hover:bg-pen-tint">
              Edit RPM
            </button>
          </div>
          <div className="flex items-center justify-between gap-3 border border-line bg-white px-4 py-2.5">
            <p className="text-[13.5px] leading-snug text-ink-soft">
              Butuh lembar kerja untuk murid? LKPD dibuat per pertemuan dari RPM ini{jumlahLkpd > 0 ? ` (${jumlahLkpd} sudah dibuat)` : ""}.
            </p>
            <button type="button" onClick={onLkpd} className="h-9 shrink-0 cursor-pointer border-[1.5px] border-ink bg-paper px-3 font-mono text-xs font-semibold uppercase hover:bg-pen-tint">
              Buat LKPD
            </button>
          </div>
          <article className="bg-white p-5 font-print ring-1 ring-line lg:p-6 xl:p-9">
            <header className="mb-5 text-center">
              <h3 className="text-[19px] font-bold tracking-wide uppercase">Rencana Pembelajaran Mendalam</h3>
              <p className="text-[15px]">{i.mapel} · Fase {i.fase} · Kelas {i.kelas} ({i.jenjang})</p>
              <p className="text-[14px] text-ink-soft">Semester {i.semester} · {i.tahunAjaran} · {i.jumlahPertemuan} pertemuan × {i.jpPerPertemuan} JP × {i.menitPerJp} menit</p>
            </header>

            <h4 className={judulBagian}>A. Identifikasi</h4>
            <h5 className={subjudul}>Capaian Pembelajaran</h5>
            <p className="text-[15px] leading-snug whitespace-pre-line">{hasil.capaianPembelajaran}</p>
            <h5 className={subjudul}>Asesmen awal</h5>
            <Baris label="Strategi" isi={hasil.asesmenAwal.strategi} />
            <Baris label="Tindak lanjut" isi={hasil.asesmenAwal.tindakLanjut} />
            <h5 className={subjudul}>Dimensi profil lulusan</h5>
            <ul className="flex list-disc flex-col gap-1 pl-5 text-[15px] leading-snug">
              {hasil.dimensi.map((d) => <li key={d.dimensi}><span className="font-bold">{d.dimensi}.</span> {d.alasan}</li>)}
            </ul>

            <h4 className={`${judulBagian} mt-7`}>B. Desain pembelajaran</h4>
            <h5 className={subjudul}>Tujuan pembelajaran</h5>
            <ul className="flex flex-col gap-1 text-[15px] leading-snug">
              {hasil.tujuan.map((t) => <li key={t.id}><span className="font-bold">{t.id}.</span> {t.rumusan}</li>)}
            </ul>
            <h5 className={subjudul}>Praktik pedagogis</h5>
            <Baris label="Model" isi={hasil.praktik.model} />
            <Baris label="Metode" isi={hasil.praktik.metode.join(", ")} />
            <Baris label="Alasan pemilihan" isi={hasil.praktik.alasan} />
            <h5 className={subjudul}>Lingkungan pembelajaran</h5>
            <Baris label="Ruang fisik" isi={hasil.lingkungan.ruangFisik} />
            <Baris label="Ruang virtual" isi={hasil.lingkungan.ruangVirtual} />
            <Baris label="Budaya belajar" isi={hasil.lingkungan.budayaBelajar} />
            {hasil.kemitraan && (<><h5 className={subjudul}>Kemitraan pembelajaran</h5><p className="text-[15px] leading-snug">{hasil.kemitraan}</p></>)}
            {hasil.digital && (<><h5 className={subjudul}>Pemanfaatan digital</h5><p className="text-[15px] leading-snug">{hasil.digital}</p></>)}

            <h4 className={`${judulBagian} mt-7`}>C. Pengalaman belajar</h4>
            {hasil.pertemuan.map((p) => (
              <section key={p.pertemuan} className="mt-3">
                <h5 className="mb-1.5 text-[15px] font-bold">Pertemuan {p.pertemuan} <span className="font-normal text-muted">· Tujuan {p.tujuan.join(", ")}</span></h5>
                <div className="overflow-x-auto">
                  <table className="w-full table-fixed border-collapse text-[13.5px] leading-snug break-words">
                    <thead>
                      <tr className="bg-desk text-left">
                        <th className="w-[24%] border border-ink p-1.5">Tahap · waktu</th>
                        <th className="border border-ink p-1.5">Kegiatan guru</th>
                        <th className="border border-ink p-1.5">Kegiatan murid</th>
                      </tr>
                    </thead>
                    <tbody>
                      {p.langkah.map((l, k) => (
                        <tr key={k} className="align-top">
                          <td className="border border-ink p-1.5">
                            <b>{NAMA_TAHAP[l.tahap]}</b>
                            <div className="font-mono text-[12px] text-muted">{l.durasiMenit} menit</div>
                            {l.pengalaman && <div className="text-[12px] italic">Pengalaman: {l.pengalaman}</div>}
                            {l.prinsip.length > 0 && <div className="text-[12px] italic">Prinsip: {l.prinsip.join(", ")}</div>}
                          </td>
                          <td className="border border-ink p-1.5 whitespace-pre-line">{l.kegiatanGuru}</td>
                          <td className="border border-ink p-1.5 whitespace-pre-line">{l.kegiatanMurid}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}

            <h4 className={`${judulBagian} mt-7`}>D. Asesmen</h4>
            {hasil.asesmen.map((a, k) => (
              <section key={k} className="mt-3 text-[14.5px] leading-snug">
                <h5 className="font-bold">Asesmen {a.waktu} <span className="font-normal text-muted">· {a.fungsi} pembelajaran · Tujuan {a.tujuan.join(", ") || "-"}</span></h5>
                <Baris label="Teknik" isi={a.teknik} />
                <Baris label="Instrumen" isi={a.instrumen} />
                {a.kriteria.length > 0 && (
                  <div className="mt-1.5 overflow-x-auto">
                    <table className="w-full table-fixed border-collapse text-[12.5px] leading-snug break-words">
                      <thead>
                        <tr className="bg-desk text-left"><th className="border border-ink p-1.5">Aspek</th><th className="border border-ink p-1.5">Perlu bimbingan</th><th className="border border-ink p-1.5">Cukup</th><th className="border border-ink p-1.5">Baik</th><th className="border border-ink p-1.5">Sangat baik</th></tr>
                      </thead>
                      <tbody>
                        {a.kriteria.map((r, j) => (
                          <tr key={j} className="align-top"><td className="border border-ink p-1.5">{r.aspek}</td><td className="border border-ink p-1.5">{r.perluBimbingan}</td><td className="border border-ink p-1.5">{r.cukup}</td><td className="border border-ink p-1.5">{r.baik}</td><td className="border border-ink p-1.5">{r.sangatBaik}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            ))}
          </article>
            </>
          )}

          <SumberRpm terbuka />
        </div>
      </div>

      <div className={`fixed inset-x-0 bottom-0 z-10 border-t-[1.5px] border-ink bg-paper px-5 pt-3 pb-5 lg:hidden ${edit ? "hidden" : ""}`}>
        <button type="button" onClick={onNext} className="flex h-[54px] w-full cursor-pointer items-center justify-between bg-pen px-[18px] text-[19px] font-extrabold font-stretch-[75%] tracking-[0.3px] text-white uppercase hover:bg-pen-dark">
          Lanjut ke unduh <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}
