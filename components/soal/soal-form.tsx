"use client";

import {
  HOTS_PILIHAN,
  JENIS_SOAL,
  JENJANG,
  JUMLAH_MAX,
  JUMLAH_MIN,
  JUMLAH_STEP,
  KELAS_PER_JENJANG,
  MAPEL_PER_JENJANG,
  type Jenjang,
  type JenisSoal,
} from "@/lib/data/mapel";

export type FormState = {
  jenjang: Jenjang;
  kelas: string;
  mapel: string;
  topik: string;
  jenis: JenisSoal[];
  jumlah: number;
  hotsPersen: (typeof HOTS_PILIHAN)[number];
  waktu: string;
};

export const INITIAL_FORM: FormState = {
  jenjang: "SMP",
  kelas: "8",
  mapel: MAPEL_PER_JENJANG.SMP[0],
  topik: "",
  jenis: ["pilihan_ganda", "esai"],
  jumlah: 20,
  hotsPersen: 30,
  waktu: "60",
};

const labelCls =
  "font-mono text-xs font-semibold tracking-[0.5px] uppercase";
const underlineCls =
  "h-[46px] w-full border-0 border-b-2 border-ink bg-transparent p-0 text-lg font-semibold text-ink outline-none focus:border-pen";
const bubbleCls =
  "size-[22px] shrink-0 appearance-none rounded-full border-[1.8px] border-bubble checked:border-ink checked:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pen";
const boxCls =
  "size-[22px] shrink-0 appearance-none border-[1.8px] border-bubble checked:border-pen checked:bg-pen focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pen";
const optionCls =
  "flex min-h-11 cursor-pointer items-center gap-2 text-base font-semibold";

function Section({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 border-b border-line py-4">{children}</div>
  );
}

export function SoalForm({
  value,
  onChange,
  onSubmit,
  loading,
  error,
  hasResult,
}: {
  value: FormState;
  onChange: (next: FormState) => void;
  onSubmit: () => void;
  loading: boolean;
  error: string | null;
  hasResult: boolean;
}) {
  const set = <K extends keyof FormState>(key: K, v: FormState[K]) =>
    onChange({ ...value, [key]: v });

  function pickJenjang(j: Jenjang) {
    const mapelList = MAPEL_PER_JENJANG[j];
    onChange({
      ...value,
      jenjang: j,
      kelas: KELAS_PER_JENJANG[j][0],
      mapel: mapelList.includes(value.mapel) ? value.mapel : mapelList[0],
    });
  }

  function toggleJenis(j: JenisSoal) {
    const on = value.jenis.includes(j);
    set(
      "jenis",
      on ? value.jenis.filter((x) => x !== j) : [...value.jenis, j],
    );
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="flex flex-col px-5 pb-40 lg:px-7 lg:pb-7"
    >
      <fieldset className="border-0 border-b border-line py-4">
        <legend className={`${labelCls} float-left mb-3 w-full`}>
          <span className="text-muted">A.</span> Jenjang dan kelas
        </legend>
        <div className="clear-both flex flex-wrap gap-x-[18px]">
          {JENJANG.map((j) => (
            <label key={j} className={optionCls}>
              <input
                type="radio"
                name="jenjang"
                checked={value.jenjang === j}
                onChange={() => pickJenjang(j)}
                className={bubbleCls}
              />
              {j}
            </label>
          ))}
        </div>
        <div className="flex flex-wrap gap-x-[18px]">
          {KELAS_PER_JENJANG[value.jenjang].map((k) => (
            <label key={k} className={optionCls}>
              <input
                type="radio"
                name="kelas"
                checked={value.kelas === k}
                onChange={() => set("kelas", k)}
                className={bubbleCls}
              />
              Kelas {k}
            </label>
          ))}
        </div>
      </fieldset>

      <Section>
        <label htmlFor="mapel" className={labelCls}>
          <span className="text-muted">B.</span> Mata pelajaran
        </label>
        <div className="relative">
          <select
            id="mapel"
            value={value.mapel}
            onChange={(e) => set("mapel", e.target.value)}
            className={`${underlineCls} appearance-none rounded-none pr-9`}
          >
            {MAPEL_PER_JENJANG[value.jenjang].map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-1 text-lg"
          >
            ⌄
          </span>
        </div>
      </Section>

      <Section>
        <label htmlFor="topik" className={labelCls}>
          <span className="text-muted">C.</span> Topik atau bab
        </label>
        <input
          id="topik"
          type="text"
          value={value.topik}
          onChange={(e) => set("topik", e.target.value)}
          maxLength={120}
          autoComplete="off"
          placeholder="Contoh: Fotosintesis"
          className={`${underlineCls} placeholder:font-normal placeholder:text-bubble ${
            value.topik ? "border-pen text-pen" : ""
          }`}
        />
        <span className="text-[13px] text-muted">
          Tulis seperti judul bab di buku paket.
        </span>
      </Section>

      <fieldset className="border-0 border-b border-line py-4">
        <legend className={`${labelCls} float-left mb-2 w-full`}>
          <span className="text-muted">D.</span> Jenis soal{" "}
          <span className="font-normal text-muted normal-case">
            (boleh lebih dari satu)
          </span>
        </legend>
        <div className="clear-both flex flex-wrap gap-x-[18px]">
          {JENIS_SOAL.map(({ value: v, label }) => (
            <label key={v} className={optionCls}>
              <input
                type="checkbox"
                checked={value.jenis.includes(v)}
                onChange={() => toggleJenis(v)}
                className={boxCls}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-4 pt-4">
        <div className="flex flex-col gap-1.5">
          <span id="jumlah-label" className={labelCls}>
            <span className="text-muted">E.</span> Jumlah
          </span>
          <div
            role="group"
            aria-labelledby="jumlah-label"
            className="flex items-center justify-between border-b-2 border-ink"
          >
            <button
              type="button"
              aria-label={`Kurangi ${JUMLAH_STEP} soal`}
              disabled={value.jumlah <= JUMLAH_MIN}
              onClick={() =>
                set("jumlah", Math.max(JUMLAH_MIN, value.jumlah - JUMLAH_STEP))
              }
              className="size-11 cursor-pointer text-2xl disabled:cursor-not-allowed disabled:text-bubble"
            >
              −
            </button>
            <span
              aria-live="polite"
              className="text-[26px] font-extrabold font-stretch-[75%]"
            >
              {value.jumlah}
            </span>
            <button
              type="button"
              aria-label={`Tambah ${JUMLAH_STEP} soal`}
              disabled={value.jumlah >= JUMLAH_MAX}
              onClick={() =>
                set("jumlah", Math.min(JUMLAH_MAX, value.jumlah + JUMLAH_STEP))
              }
              className="size-11 cursor-pointer text-2xl disabled:cursor-not-allowed disabled:text-bubble"
            >
              +
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span id="hots-label" className={labelCls}>
            <span className="text-muted">F.</span> Porsi HOTS
          </span>
          <div
            role="radiogroup"
            aria-labelledby="hots-label"
            className="grid grid-cols-3 border-[1.5px] border-ink"
          >
            {HOTS_PILIHAN.map((h, i) => (
              <label key={h} className={`relative ${i ? "border-l-[1.5px] border-ink" : ""}`}>
                <input
                  type="radio"
                  name="hots"
                  checked={value.hotsPersen === h}
                  onChange={() => set("hotsPersen", h)}
                  className="peer sr-only"
                />
                <span className="flex h-11 cursor-pointer items-center justify-center text-base font-bold peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-4 peer-focus-visible:outline-pen">
                  {h}%
                </span>
              </label>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-2.5 text-[13px] leading-[1.45] text-muted">
        HOTS: soal level C4–C6, yaitu menganalisis, menilai, mencipta.
      </p>

      <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
        <label htmlFor="waktu" className={labelCls}>
          <span className="text-muted">G.</span> Waktu mengerjakan{" "}
          <span className="font-normal text-muted normal-case">(untuk kop soal)</span>
        </label>
        <div className="flex items-baseline gap-2 border-b-2 border-ink focus-within:border-pen">
          <input
            id="waktu"
            type="text"
            inputMode="numeric"
            value={value.waktu}
            onChange={(e) => set("waktu", e.target.value.replace(/\D/g, "").slice(0, 3))}
            className="h-[46px] w-20 border-0 bg-transparent p-0 text-lg font-semibold outline-none"
          />
          <span className="font-mono text-xs text-muted">MENIT</span>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 flex gap-2 text-sm text-redpen-text"
        >
          <span className="font-mono font-semibold">!</span>
          {error}
        </p>
      )}

      <div className="fixed inset-x-0 bottom-0 z-10 flex flex-col gap-2 border-t-[1.5px] border-ink bg-paper px-5 pt-3 pb-5 lg:static lg:mt-6 lg:border-t-0 lg:bg-transparent lg:p-0">
        <button
          type="submit"
          disabled={loading}
          aria-busy={loading}
          className="flex h-[54px] cursor-pointer items-center justify-between bg-pen px-[18px] text-[19px] font-extrabold font-stretch-[75%] tracking-[0.3px] text-white uppercase hover:bg-pen-dark disabled:cursor-wait disabled:opacity-70 lg:h-[52px] lg:text-lg"
        >
          {loading
            ? "Membuat soal…"
            : hasResult
              ? `Buat ulang ${value.jumlah} soal`
              : `Buat ${value.jumlah} soal`}
          <span aria-hidden="true">{hasResult ? "↻" : "→"}</span>
        </button>
        <span className="font-mono text-[11.5px] text-muted">
          {loading
            ? "Sedang disusun, jangan tutup halaman ini"
            : "± 20 detik · hasilnya masih bisa diperiksa"}
        </span>
      </div>
    </form>
  );
}
