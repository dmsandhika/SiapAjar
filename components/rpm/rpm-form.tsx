"use client";

import { JENJANG, KELAS_PER_JENJANG, MAPEL_LAIN, MAPEL_PER_JENJANG, type Jenjang } from "@/lib/data/mapel";
import type { Kuota } from "@/lib/kuota-client";
import type { RpmInput } from "@/lib/rpm/schemas";
import { CP_MAKS, DIMENSI_PROFIL, JP_MAKS, MENIT_JP_AWAL, MODEL_PEMBELAJARAN, PERTEMUAN_MAKS, type DimensiProfil } from "@/lib/rpm/fase";
import { SumberRpm } from "./sumber-rpm";

export type FormRpm = {
  jenjang: Jenjang;
  kelas: string;
  mapel: string;
  mapelLain: string;
  topik: string;
  semester: 1 | 2;
  tahunAjaran: string;
  jumlahPertemuan: number;
  jpPerPertemuan: number;
  menitPerJp: string;
  cp: string;
  kondisiMurid: string;
  sarana: string;
  model: string;
  dimensi: DimensiProfil[];
};

/** Semester dan tahun ajaran berjalan (tahun ajaran baru mulai Juli). */
export function formRpmAwal(sekarang = new Date()): FormRpm {
  const bulan = sekarang.getMonth() + 1;
  const tahun = sekarang.getFullYear();
  const mulai = bulan >= 7 ? tahun : tahun - 1;
  return {
    jenjang: "SMP",
    kelas: KELAS_PER_JENJANG.SMP[0],
    mapel: MAPEL_PER_JENJANG.SMP[0],
    mapelLain: "",
    topik: "",
    semester: bulan >= 7 ? 1 : 2,
    tahunAjaran: `${mulai}/${mulai + 1}`,
    jumlahPertemuan: 1,
    jpPerPertemuan: 2,
    menitPerJp: String(MENIT_JP_AWAL.SMP),
    cp: "",
    kondisiMurid: "",
    sarana: "",
    model: "",
    dimensi: [],
  };
}

/** Isian form dari masukan yang tersimpan (untuk "Buat ulang" setelah membuka RPM dari riwayat). */
export function formDariInput(i: RpmInput): FormRpm {
  const dikenal = MAPEL_PER_JENJANG[i.jenjang].includes(i.mapel);
  return {
    jenjang: i.jenjang,
    kelas: i.kelas,
    mapel: dikenal ? i.mapel : MAPEL_LAIN,
    mapelLain: dikenal ? "" : i.mapel,
    topik: i.topik,
    semester: i.semester,
    tahunAjaran: i.tahunAjaran,
    jumlahPertemuan: i.jumlahPertemuan,
    jpPerPertemuan: i.jpPerPertemuan,
    menitPerJp: String(i.menitPerJp),
    cp: i.capaianPembelajaran,
    kondisiMurid: i.kondisiMurid,
    sarana: i.sarana,
    model: i.model,
    dimensi: [...i.dimensi],
  };
}

const labelCls = "font-mono text-xs font-semibold tracking-[0.5px] uppercase";
const underlineCls = "h-[46px] w-full border-0 border-b-2 border-ink bg-transparent p-0 text-lg font-semibold text-ink outline-none focus:border-pen";
const areaCls = "w-full resize-y border-0 border-b-2 border-ink bg-transparent p-0 py-1 text-base leading-snug text-ink outline-none placeholder:text-bubble focus:border-pen";
const bubbleCls = "size-[22px] shrink-0 appearance-none rounded-full border-[1.8px] border-bubble checked:border-ink checked:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pen";
const optionCls = "flex min-h-11 cursor-pointer items-center gap-2 text-base font-semibold";

function Section({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-2 border-b border-line py-4">{children}</div>;
}

function Angka({ id, label, nilai, min, maks, satuan, onChange }: { id: string; label: string; nilai: number; min: number; maks: number; satuan: string; onChange: (n: number) => void }) {
  return (
    <div className="flex flex-1 flex-col gap-1">
      <span id={id} className={labelCls}>{label}</span>
      <div role="group" aria-labelledby={id} className="flex items-center">
        <button type="button" aria-label={`Kurangi ${label}`} disabled={nilai <= min} onClick={() => onChange(nilai - 1)} className="size-11 cursor-pointer text-2xl hover:bg-pen-tint disabled:cursor-not-allowed disabled:text-bubble disabled:hover:bg-transparent">−</button>
        <output aria-live="polite" className="w-10 text-center text-[24px] font-extrabold font-stretch-[75%]">{nilai}</output>
        <button type="button" aria-label={`Tambah ${label}`} disabled={nilai >= maks} onClick={() => onChange(nilai + 1)} className="size-11 cursor-pointer text-2xl hover:bg-pen-tint disabled:cursor-not-allowed disabled:text-bubble disabled:hover:bg-transparent">+</button>
        <span className="ml-1 text-sm text-muted">{satuan}</span>
      </div>
    </div>
  );
}

export function RpmForm({ value, onChange, onSubmit, loading, error, hasResult, kuota }: { value: FormRpm; onChange: (f: FormRpm) => void; onSubmit: () => void; loading: boolean; error: string | null; hasResult: boolean; kuota: Kuota | null }) {
  const sisa = kuota ? Math.max(0, kuota.rpm.batas - kuota.rpm.terpakai) : null;
  const habis = sisa === 0;
  const set = <K extends keyof FormRpm>(k: K, v: FormRpm[K]) => onChange({ ...value, [k]: v });

  function pilihJenjang(j: Jenjang) {
    const daftar = MAPEL_PER_JENJANG[j];
    onChange({
      ...value,
      jenjang: j,
      kelas: KELAS_PER_JENJANG[j][0],
      mapel: daftar.includes(value.mapel) || value.mapel === MAPEL_LAIN ? value.mapel : daftar[0],
      menitPerJp: String(MENIT_JP_AWAL[j]),
    });
  }
  const totalMenit = value.jpPerPertemuan * (Number(value.menitPerJp) || 0);

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); onSubmit(); }} className="flex flex-col px-5 pb-40 lg:px-7 lg:pb-7">
      <fieldset className="border-0 border-b border-line py-4">
        <legend className={`${labelCls} float-left mb-3 w-full`}><span className="text-muted">A.</span> Jenjang dan kelas</legend>
        <div className="clear-both flex flex-wrap gap-x-[18px]">
          {JENJANG.map((j) => (
            <label key={j} className={optionCls}>
              <input type="radio" name="jenjang" checked={value.jenjang === j} onChange={() => pilihJenjang(j)} className={bubbleCls} />
              {j}
            </label>
          ))}
        </div>
        <div className="flex flex-wrap gap-x-[18px]">
          {KELAS_PER_JENJANG[value.jenjang].map((k) => (
            <label key={k} className={optionCls}>
              <input type="radio" name="kelas" checked={value.kelas === k} onChange={() => set("kelas", k)} className={bubbleCls} />
              Kelas {k}
            </label>
          ))}
        </div>
      </fieldset>

      <Section>
        <label htmlFor="mapel" className={labelCls}><span className="text-muted">B.</span> Mata pelajaran</label>
        <select id="mapel" value={value.mapel} onChange={(e) => set("mapel", e.target.value)} className={`${underlineCls} appearance-none rounded-none`}>
          {MAPEL_PER_JENJANG[value.jenjang].map((m) => <option key={m}>{m}</option>)}
          <option value={MAPEL_LAIN}>{MAPEL_LAIN}</option>
        </select>
        {value.mapel === MAPEL_LAIN && (
          <input aria-label="Nama mata pelajaran" value={value.mapelLain} onChange={(e) => set("mapelLain", e.target.value)} maxLength={80} placeholder="Contoh: Teknik Komputer dan Jaringan" className={`${underlineCls} placeholder:font-normal placeholder:text-bubble`} />
        )}
      </Section>

      <Section>
        <label htmlFor="rpm-topik" className={labelCls}><span className="text-muted">C.</span> Topik atau materi</label>
        <input id="rpm-topik" value={value.topik} onChange={(e) => set("topik", e.target.value)} maxLength={120} autoComplete="off" placeholder="Contoh: Rantai makanan" className={`${underlineCls} placeholder:font-normal placeholder:text-bubble`} />
      </Section>

      <Section>
        <span className={labelCls}><span className="text-muted">D.</span> Waktu</span>
        <div className="flex gap-3">
          <label className="flex flex-1 flex-col gap-1">
            <span className="text-[13px] text-muted">Semester</span>
            <select value={value.semester} onChange={(e) => set("semester", Number(e.target.value) === 2 ? 2 : 1)} className={`${underlineCls} !h-10 !text-base appearance-none rounded-none`}>
              <option value={1}>1 (Ganjil)</option>
              <option value={2}>2 (Genap)</option>
            </select>
          </label>
          <label className="flex flex-1 flex-col gap-1">
            <span className="text-[13px] text-muted">Tahun ajaran</span>
            <input value={value.tahunAjaran} onChange={(e) => set("tahunAjaran", e.target.value)} inputMode="numeric" maxLength={9} placeholder="2026/2027" className={`${underlineCls} !h-10 !text-base`} />
          </label>
        </div>
        <div className="flex flex-wrap gap-x-6">
          <Angka id="lb-pertemuan" label="Pertemuan" nilai={value.jumlahPertemuan} min={1} maks={PERTEMUAN_MAKS} satuan="kali" onChange={(n) => set("jumlahPertemuan", n)} />
          <Angka id="lb-jp" label="JP per pertemuan" nilai={value.jpPerPertemuan} min={1} maks={JP_MAKS} satuan="JP" onChange={(n) => set("jpPerPertemuan", n)} />
        </div>
        <label className="flex flex-col gap-1">
          <span className="text-[13px] text-muted">Menit per JP (awal mengikuti jenjang)</span>
          <input value={value.menitPerJp} onChange={(e) => set("menitPerJp", e.target.value.replace(/\D/g, "").slice(0, 2))} inputMode="numeric" className={`${underlineCls} !h-10 !w-24 !text-base`} />
        </label>
        <p className="font-mono text-[11.5px] text-muted">{totalMenit > 0 ? `${totalMenit} menit tiap pertemuan` : ""}</p>
      </Section>

      <Section>
        <label htmlFor="rpm-cp" className={labelCls}><span className="text-muted">E.</span> Capaian Pembelajaran (CP)</label>
        <textarea id="rpm-cp" value={value.cp} onChange={(e) => set("cp", e.target.value)} rows={5} maxLength={CP_MAKS} placeholder="Tempel teks CP untuk mapel dan fase ini." className={`${areaCls} placeholder:font-normal`} />
        <span className="flex justify-between gap-3 text-[12.5px] leading-snug text-muted">
          <span>Salin dari dokumen CP resmi atau dari modul/ATP sekolah Anda. SiapAjar tidak mengarang CP.</span>
          <span className="font-mono text-[11.5px] whitespace-nowrap">{value.cp.length}/{CP_MAKS}</span>
        </span>
      </Section>

      <details className="border-b border-line py-3">
        <summary className={`${labelCls} cursor-pointer`}><span className="text-muted">F.</span> Pilihan tambahan <span className="font-normal text-muted normal-case">(boleh dilewati)</span></summary>
        <div className="mt-3 flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-[13px] text-muted">Kondisi murid</span>
            <textarea value={value.kondisiMurid} onChange={(e) => set("kondisiMurid", e.target.value)} rows={2} maxLength={300} placeholder="Contoh: sebagian belum lancar membaca" className={areaCls} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[13px] text-muted">Sarana yang tersedia</span>
            <input value={value.sarana} onChange={(e) => set("sarana", e.target.value)} maxLength={200} placeholder="Contoh: proyektor, kebun sekolah" className={`${underlineCls} !h-10 !text-base placeholder:font-normal placeholder:text-bubble`} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[13px] text-muted">Model pembelajaran</span>
            <select value={value.model} onChange={(e) => set("model", e.target.value)} className={`${underlineCls} !h-10 !text-base appearance-none rounded-none`}>
              <option value="">AI yang memilih</option>
              {MODEL_PEMBELAJARAN.map((m) => <option key={m}>{m}</option>)}
            </select>
          </label>
          <fieldset>
            <legend className="mb-1.5 text-[13px] text-muted">Dimensi profil lulusan (maksimal 3, kosong = AI yang memilih)</legend>
            <div className="flex flex-wrap gap-2">
              {DIMENSI_PROFIL.map((d) => {
                const aktif = value.dimensi.includes(d);
                const penuh = !aktif && value.dimensi.length >= 3;
                return (
                  <label key={d} className={`flex h-10 items-center border-[1.5px] border-ink px-3 text-[14px] font-bold has-checked:bg-ink has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-pen ${penuh ? "cursor-not-allowed opacity-40" : "cursor-pointer"}`}>
                    <input type="checkbox" className="sr-only" checked={aktif} disabled={penuh} onChange={(e) => set("dimensi", DIMENSI_PROFIL.filter((x) => (x === d ? e.target.checked : value.dimensi.includes(x))))} />
                    {d.replace(" kepada Tuhan YME", "")}
                  </label>
                );
              })}
            </div>
          </fieldset>
        </div>
      </details>

      <SumberRpm />

      {error && (
        <p role="alert" className="mt-4 flex gap-2 text-sm text-redpen-text"><span className="font-mono font-semibold">!</span>{error}</p>
      )}

      <div className="fixed inset-x-0 bottom-0 z-10 flex flex-col gap-2 border-t-[1.5px] border-ink bg-paper px-5 pt-3 pb-5 lg:static lg:mt-6 lg:border-t-0 lg:bg-transparent lg:p-0">
        <button type="submit" disabled={loading || habis} aria-busy={loading} className="flex h-[54px] cursor-pointer items-center justify-between bg-pen px-[18px] text-[19px] font-extrabold font-stretch-[75%] tracking-[0.3px] text-white uppercase hover:bg-pen-dark disabled:cursor-wait disabled:opacity-70">
          {loading ? "Menyusun RPM…" : hasResult ? "Buat ulang RPM" : "Buat RPM"}
          <span aria-hidden="true">{hasResult ? "↻" : "→"}</span>
        </button>
        <span className="font-mono text-[11.5px] text-muted">
          {loading ? "Sedang disusun, jangan tutup halaman ini" : habis ? "Jatah RPM habis" : "± 30 detik · hasilnya masih bisa diperiksa"}
        </span>
        {kuota && (
          <p role="status" className={`border-[1.5px] px-3 py-2 text-[13px] leading-snug ${habis ? "border-redpen bg-white text-redpen-text" : "border-line bg-white text-ink-soft"}`}>
            {habis ? (
              <>
                <b>Jatah RPM {kuota.periode === "bulan" ? "bulan ini" : "minggu ini"} habis ({kuota.rpm.batas} dari {kuota.rpm.batas}).</b> Terisi lagi {kuota.periode === "bulan" ? "30" : "7"} hari setelah pemakaian pertama.
                {kuota.paketBawaan || kuota.paketNama === null ? " Naik paket untuk jatah lebih banyak." : ""}
              </>
            ) : (
              <>
                Jatah RPM: <b>{sisa} dari {kuota.rpm.batas} tersisa</b> {kuota.periode === "bulan" ? "bulan ini" : "minggu ini"}. Satu kali buat RPM memakai 1 jatah, berapa pun jumlah pertemuannya.
              </>
            )}
          </p>
        )}
      </div>
    </form>
  );
}
