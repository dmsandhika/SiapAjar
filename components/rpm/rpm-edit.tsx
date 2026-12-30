"use client";

import { useEffect, useRef, useState } from "react";
import { BATAS_EDIT, terapkanEdit, usulanDari, type UsulanEdit } from "@/lib/rpm/edit";
import { CP_MAKS, NAMA_TAHAP } from "@/lib/rpm/fase";
import { menitPertemuan, type RpmDokumen } from "@/lib/rpm/schemas";

const fieldCls = "w-full border-[1.5px] border-ink bg-white px-2.5 py-2 text-[15px] leading-normal outline-none focus:border-pen";
const labelCls = "font-mono text-xs font-semibold uppercase";
const aksiCls = "h-10 cursor-pointer border-[1.5px] border-ink bg-paper px-4 font-mono text-xs font-semibold uppercase hover:bg-pen-tint disabled:cursor-not-allowed disabled:opacity-70";
const judulBagian = "mt-6 mb-1 border-b-[1.5px] border-ink pb-1 font-mono text-xs font-semibold tracking-[0.5px] uppercase";

function Isian({
  id, label, value, onChange, maks, boleh, baris = 2, petunjuk,
}: {
  id: string; label: string; value: string; onChange: (v: string) => void; maks: number; boleh?: boolean; baris?: number; petunjuk?: string;
}) {
  const rows = Math.min(12, Math.max(baris, Math.ceil(value.length / 70)));
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className={labelCls}>
        {label} {boleh && <span className="font-normal text-muted normal-case">boleh kosong</span>}
      </label>
      <textarea id={id} rows={rows} maxLength={maks} value={value} onChange={(e) => onChange(e.target.value)} className={fieldCls} />
      {petunjuk && <p className="text-xs leading-snug text-muted">{petunjuk}</p>}
    </div>
  );
}

/**
 * Edit manual seluruh teks RPM. Struktur (jumlah pertemuan dan langkah, tujuan, asesmen) tetap; yang diubah teks dan
 * waktu. Pemeriksaan dan penyaringan dilakukan `terapkanEdit`, fungsi yang sama dengan yang dipakai server.
 */
export function RpmEdit({
  hasil,
  dimensiDipilih,
  onSimpan,
  onBatal,
}: {
  hasil: RpmDokumen;
  /** Dimensi yang dipilih guru di form saat RPM dibuat (untuk peringatan mutu). */
  dimensiDipilih: readonly string[];
  onSimpan: (baru: RpmDokumen) => void;
  onBatal: () => void;
}) {
  const [u, setU] = useState<UsulanEdit>(() => usulanDari(hasil));
  const [metode, setMetode] = useState(() => hasil.praktik.metode.join(", "));
  // Waktu diketik sebagai teks supaya kolom bisa dikosongkan sementara; diperiksa saat menyimpan.
  const [waktu, setWaktu] = useState<string[][]>(() => hasil.pertemuan.map((p) => p.langkah.map((l) => String(l.durasiMenit))));
  const [galat, setGalat] = useState<string | null>(null);
  const galatRef = useRef<HTMLParagraphElement>(null);
  // Form panjang: pesan galat di atas, jadi gulir ke sana agar langsung terlihat.
  useEffect(() => {
    if (galat) galatRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [galat]);

  const ubah = (f: (d: UsulanEdit) => void) => {
    setU((lama) => {
      const baru = structuredClone(lama);
      f(baru);
      return baru;
    });
    setGalat(null);
  };

  function simpan() {
    const usulan: UsulanEdit = {
      ...u,
      praktik: { ...u.praktik, metode: metode.split(",") },
      pertemuan: u.pertemuan.map((p, i) => ({
        langkah: p.langkah.map((l, k) => ({ ...l, durasiMenit: /^\d{1,4}$/.test(waktu[i][k].trim()) ? Number(waktu[i][k].trim()) : Number.NaN })),
      })),
    };
    const r = terapkanEdit(hasil, usulan, dimensiDipilih);
    if (!r.ok) return setGalat(r.galat);
    onSimpan(r.hasil);
  }

  const alokasi = menitPertemuan(hasil.identitas);
  const tombol = (
    <div className="flex gap-2">
      <button type="submit" className={`${aksiCls} bg-pen text-white hover:bg-pen-dark`}>Simpan perubahan</button>
      <button type="button" onClick={onBatal} className={aksiCls}>Batal</button>
    </div>
  );
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        simpan();
      }}
      className="flex flex-col gap-3 bg-pen-tint/40 p-5 ring-1 ring-line lg:p-6 xl:p-9"
    >
      <div>
        <h3 className="text-[22px] leading-none font-black font-stretch-[70%] uppercase">Edit RPM</h3>
        <p className="mt-1.5 text-[13.5px] leading-snug text-ink-soft">
          Ubah teks sesuai kebutuhan kelas Anda. Jumlah pertemuan, langkah, dan tujuan tetap seperti hasil awal. Perubahan baru berlaku setelah Anda menekan Simpan.
        </p>
      </div>
      {galat && (
        <p ref={galatRef} role="alert" className="flex gap-2 border-[1.5px] border-redpen bg-white p-3 text-sm font-semibold text-redpen-text">
          <span className="font-mono">!</span>
          {galat}
        </p>
      )}
      {tombol}

      <h4 className={judulBagian}>A. Identifikasi</h4>
      <Isian id="e-cp" label="Capaian Pembelajaran" value={u.capaianPembelajaran} onChange={(v) => ubah((d) => (d.capaianPembelajaran = v))} maks={CP_MAKS} baris={4} />
      <Isian id="e-aa-s" label="Asesmen awal: strategi" value={u.asesmenAwal.strategi} onChange={(v) => ubah((d) => (d.asesmenAwal.strategi = v))} maks={BATAS_EDIT.asesmenAwal} />
      <Isian id="e-aa-t" label="Asesmen awal: tindak lanjut" value={u.asesmenAwal.tindakLanjut} onChange={(v) => ubah((d) => (d.asesmenAwal.tindakLanjut = v))} maks={BATAS_EDIT.asesmenAwal} />
      {hasil.dimensi.map((d, i) => (
        <Isian key={d.dimensi} id={`e-dim-${i}`} label={`Dimensi: ${d.dimensi}`} value={u.dimensi[i].alasan} onChange={(v) => ubah((x) => (x.dimensi[i].alasan = v))} maks={BATAS_EDIT.alasanDimensi} />
      ))}

      <h4 className={judulBagian}>B. Desain pembelajaran</h4>
      {hasil.tujuan.map((t, i) => (
        <Isian key={t.id} id={`e-tp-${i}`} label={`Tujuan ${t.id}`} value={u.tujuan[i].rumusan} onChange={(v) => ubah((x) => (x.tujuan[i].rumusan = v))} maks={BATAS_EDIT.tujuan} />
      ))}
      <Isian id="e-model" label="Model pembelajaran" value={u.praktik.model} onChange={(v) => ubah((x) => (x.praktik.model = v))} maks={BATAS_EDIT.model} baris={1} />
      <div className="flex flex-col gap-1">
        <label htmlFor="e-metode" className={labelCls}>Metode</label>
        <input id="e-metode" value={metode} onChange={(e) => { setMetode(e.target.value); setGalat(null); }} className="h-10 w-full border-[1.5px] border-ink bg-white px-2.5 text-[15px] outline-none focus:border-pen" />
        <p className="text-xs leading-snug text-muted">Pisahkan dengan koma, paling banyak {BATAS_EDIT.metodeMaks} metode.</p>
      </div>
      <Isian id="e-alasan" label="Alasan pemilihan" value={u.praktik.alasan} onChange={(v) => ubah((x) => (x.praktik.alasan = v))} maks={BATAS_EDIT.alasanPraktik} />
      <Isian id="e-fisik" label="Ruang fisik" value={u.lingkungan.ruangFisik} onChange={(v) => ubah((x) => (x.lingkungan.ruangFisik = v))} maks={BATAS_EDIT.lingkungan} />
      <Isian id="e-virtual" label="Ruang virtual" boleh value={u.lingkungan.ruangVirtual} onChange={(v) => ubah((x) => (x.lingkungan.ruangVirtual = v))} maks={BATAS_EDIT.lingkungan} />
      <Isian id="e-budaya" label="Budaya belajar" value={u.lingkungan.budayaBelajar} onChange={(v) => ubah((x) => (x.lingkungan.budayaBelajar = v))} maks={BATAS_EDIT.lingkungan} />
      <Isian id="e-mitra" label="Kemitraan pembelajaran" boleh value={u.kemitraan} onChange={(v) => ubah((x) => (x.kemitraan = v))} maks={BATAS_EDIT.kemitraan} />
      <Isian id="e-digital" label="Pemanfaatan digital" boleh value={u.digital} onChange={(v) => ubah((x) => (x.digital = v))} maks={BATAS_EDIT.kemitraan} />

      <h4 className={judulBagian}>C. Pengalaman belajar</h4>
      {hasil.pertemuan.map((p, i) => {
        const total = waktu[i].reduce((a, w) => a + (/^\d{1,4}$/.test(w.trim()) ? Number(w.trim()) : 0), 0);
        return (
          <fieldset key={p.pertemuan} className="flex flex-col gap-3 border-[1.5px] border-ink bg-white p-3.5">
            <legend className="px-1 text-[15px] font-bold">
              Pertemuan {p.pertemuan} <span className="font-normal text-muted">· Tujuan {p.tujuan.join(", ")}</span>
            </legend>
            {p.langkah.map((l, k) => (
              <div key={k} className="flex flex-col gap-2 border-b border-line pb-3 last:border-b-0 last:pb-0">
                <div className="flex items-end justify-between gap-3">
                  <h5 className="text-[14.5px] font-bold">
                    Langkah {k + 1} · {NAMA_TAHAP[l.tahap]}
                    {l.pengalaman && <span className="ml-1.5 text-xs font-normal text-muted italic">{l.pengalaman}</span>}
                  </h5>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <label htmlFor={`e-w-${i}-${k}`} className={labelCls}>Menit</label>
                    <input
                      id={`e-w-${i}-${k}`}
                      inputMode="numeric"
                      value={waktu[i][k]}
                      onChange={(e) => {
                        const v = e.target.value.replace(/\D/g, "").slice(0, 4);
                        setWaktu((w) => w.map((baris, a) => (a === i ? baris.map((x, b) => (b === k ? v : x)) : baris)));
                        setGalat(null);
                      }}
                      className="h-9 w-16 border-[1.5px] border-ink bg-white px-2 text-center text-[15px] font-semibold outline-none focus:border-pen"
                    />
                  </div>
                </div>
                <Isian id={`e-g-${i}-${k}`} label="Kegiatan guru" value={u.pertemuan[i].langkah[k].kegiatanGuru} onChange={(v) => ubah((x) => (x.pertemuan[i].langkah[k].kegiatanGuru = v))} maks={BATAS_EDIT.langkah} baris={3} />
                <Isian id={`e-m-${i}-${k}`} label="Kegiatan murid" value={u.pertemuan[i].langkah[k].kegiatanMurid} onChange={(v) => ubah((x) => (x.pertemuan[i].langkah[k].kegiatanMurid = v))} maks={BATAS_EDIT.langkah} baris={3} />
              </div>
            ))}
            <p role="status" className={`font-mono text-xs font-semibold ${total === alokasi ? "text-muted" : "text-redpen-text"}`}>
              Jumlah waktu: {total} dari {alokasi} menit{total === alokasi ? "" : total > alokasi ? ` (kelebihan ${total - alokasi})` : ` (kurang ${alokasi - total})`}
            </p>
          </fieldset>
        );
      })}

      <h4 className={judulBagian}>D. Asesmen</h4>
      {hasil.asesmen.map((a, i) => (
        <fieldset key={i} className="flex flex-col gap-3 border-[1.5px] border-ink bg-white p-3.5">
          <legend className="px-1 text-[15px] font-bold">
            Asesmen {a.waktu} <span className="font-normal text-muted">· {a.fungsi} pembelajaran</span>
          </legend>
          <Isian id={`e-tk-${i}`} label="Teknik" value={u.asesmen[i].teknik} onChange={(v) => ubah((x) => (x.asesmen[i].teknik = v))} maks={BATAS_EDIT.teknik} baris={1} />
          <Isian id={`e-in-${i}`} label="Instrumen" value={u.asesmen[i].instrumen} onChange={(v) => ubah((x) => (x.asesmen[i].instrumen = v))} maks={BATAS_EDIT.instrumen} baris={1} />
          {a.kriteria.map((_, k) => (
            <div key={k} className="flex flex-col gap-2 border-t border-line pt-3">
              <h5 className="text-[14.5px] font-bold">Rubrik baris {k + 1}</h5>
              <Isian id={`e-ka-${i}-${k}`} label="Aspek" value={u.asesmen[i].kriteria[k].aspek} onChange={(v) => ubah((x) => (x.asesmen[i].kriteria[k].aspek = v))} maks={BATAS_EDIT.aspek} baris={1} />
              <Isian id={`e-kp-${i}-${k}`} label="Perlu bimbingan" value={u.asesmen[i].kriteria[k].perluBimbingan} onChange={(v) => ubah((x) => (x.asesmen[i].kriteria[k].perluBimbingan = v))} maks={BATAS_EDIT.tingkat} baris={1} />
              <Isian id={`e-kc-${i}-${k}`} label="Cukup" value={u.asesmen[i].kriteria[k].cukup} onChange={(v) => ubah((x) => (x.asesmen[i].kriteria[k].cukup = v))} maks={BATAS_EDIT.tingkat} baris={1} />
              <Isian id={`e-kb-${i}-${k}`} label="Baik" value={u.asesmen[i].kriteria[k].baik} onChange={(v) => ubah((x) => (x.asesmen[i].kriteria[k].baik = v))} maks={BATAS_EDIT.tingkat} baris={1} />
              <Isian id={`e-ks-${i}-${k}`} label="Sangat baik" value={u.asesmen[i].kriteria[k].sangatBaik} onChange={(v) => ubah((x) => (x.asesmen[i].kriteria[k].sangatBaik = v))} maks={BATAS_EDIT.tingkat} baris={1} />
            </div>
          ))}
        </fieldset>
      ))}

      <div className="mt-2 border-t-[1.5px] border-ink pt-3">{tombol}</div>
    </form>
  );
}
