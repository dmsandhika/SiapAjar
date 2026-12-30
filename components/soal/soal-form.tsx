"use client";

import { useMapelTersimpan } from "./mapel-tersimpan";
import type { HakKlien } from "@/lib/hak-schemas";
import { NAMA_VARIAN, totalKomposisi, type Komposisi, type VarianSoal } from "@/lib/schemas";
import {
  HOTS_PILIHAN,
  JENIS_SOAL,
  JENJANG,
  CATATAN_MAX,
  JUMLAH_MAX,
  KOMPOSISI_DEFAULT,
  MAPEL_BUTUH_KONTEKS,
  MAPEL_LAIN,
  KELAS_PER_JENJANG,
  MAPEL_PER_JENJANG,
  type Jenjang,
  type JenisSoal,
} from "@/lib/data/mapel";

export type FormState = {
  jenjang: Jenjang;
  kelas: string;
  /** Pilihan di dropdown; "MAPEL_LAIN" berarti nama diambil dari `mapelLain`. */
  mapel: string;
  mapelLain: string;
  topik: string;
  /** Konteks opsional untuk AI (kompetensi keahlian, materi yang diajarkan, dsb.). */
  catatan: string;
  komposisi: Komposisi;
  hotsPersen: (typeof HOTS_PILIHAN)[number];
  waktu: string;
  /** Terisi bila form dipakai membuat soal remedial/pengayaan dari ujian yang sudah ada. */
  varian?: VarianSoal;
  /** Indikator ujian asal, dikirim ke AI sebagai konteks. */
  dasar?: string[];
};

export const INITIAL_FORM: FormState = {
  jenjang: "SMP",
  kelas: "8",
  mapel: MAPEL_PER_JENJANG.SMP[0],
  mapelLain: "",
  topik: "",
  catatan: "",
  komposisi: { ...KOMPOSISI_DEFAULT },
  hotsPersen: 30,
  waktu: "60",
};

const labelCls =
  "font-mono text-xs font-semibold tracking-[0.5px] uppercase";
const underlineCls =
  "h-[46px] w-full border-0 border-b-2 border-ink bg-transparent p-0 text-lg font-semibold text-ink outline-none focus:border-pen";
const bubbleCls =
  "size-[22px] shrink-0 appearance-none rounded-full border-[1.8px] border-bubble checked:border-ink checked:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pen";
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
  hak,
  onBatalVarian,
}: {
  value: FormState;
  onChange: (next: FormState) => void;
  onSubmit: () => void;
  loading: boolean;
  error: string | null;
  hasResult: boolean;
  /** Hak paket pengguna; null selama belum terambil (server tetap menegakkan batasnya). */
  hak: HakKlien | null;
  /** Keluar dari mode remedial/pengayaan (kembali membuat ujian biasa). */
  onBatalVarian: () => void;
}) {
  const maks = Math.min(JUMLAH_MAX, hak?.maksSoal ?? JUMLAH_MAX);
  const set = <K extends keyof FormState>(key: K, v: FormState[K]) =>
    onChange({ ...value, [key]: v });

  function pickJenjang(j: Jenjang) {
    const mapelList = MAPEL_PER_JENJANG[j];
    onChange({
      ...value,
      jenjang: j,
      kelas: KELAS_PER_JENJANG[j][0],
      mapel:
        mapelList.includes(value.mapel) || value.mapel === MAPEL_LAIN
          ? value.mapel
          : mapelList[0],
    });
  }

  const total = totalKomposisi(value.komposisi);
  const mapelTersimpan = useMapelTersimpan();

  function setJumlah(j: JenisSoal, n: number) {
    const lain = total - value.komposisi[j];
    // Tidak boleh melewati batas total per dokumen.
    const baru = Math.max(0, Math.min(n, maks - lain));
    set("komposisi", { ...value.komposisi, [j]: baru });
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
      {value.varian && (
        <div role="note" className="mt-4 flex flex-col gap-1.5 border-[1.5px] border-ink bg-pen-tint p-3">
          <p className="font-mono text-xs font-semibold tracking-[0.5px] uppercase">Mode soal {NAMA_VARIAN[value.varian]}</p>
          <p className="text-[14px] leading-snug">
            {value.varian === "remedial"
              ? "Soal dibuat lebih mudah dan bertahap, dari indikator ujian yang sama."
              : "Soal dibuat lebih menantang, dari indikator ujian yang sama."}{" "}
            Jumlah, waktu, dan isian lain sudah disesuaikan; ubah bila perlu.
          </p>
          <button type="button" onClick={onBatalVarian} className="w-fit cursor-pointer text-sm font-semibold text-pen underline hover:text-pen-dark">
            Batalkan, kembali ke ujian biasa
          </button>
        </div>
      )}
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
            <option value={MAPEL_LAIN}>{MAPEL_LAIN}</option>
          </select>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-1 text-lg"
          >
            ⌄
          </span>
        </div>
        {MAPEL_BUTUH_KONTEKS.includes(value.mapel) && (
          <span className="text-[13px] text-muted">
            Isi mapel ini berbeda tiap program keahlian. Tulis kompetensi keahliannya (misalnya TJKT, Akuntansi, atau Tata Boga) di kolom catatan paling bawah.
          </span>
        )}
        {value.mapel === MAPEL_LAIN && (
          <div className="flex flex-col gap-1">
            <label htmlFor="mapel-lain" className="text-[13px] text-muted">
              Tulis nama mata pelajarannya
            </label>
            <input
              id="mapel-lain"
              type="text"
              list="mapel-tersimpan"
              value={value.mapelLain}
              onChange={(e) => set("mapelLain", e.target.value)}
              maxLength={80}
              autoComplete="off"
              placeholder="Contoh: Teknik Komputer dan Jaringan"
              className={`${underlineCls} placeholder:font-normal placeholder:text-bubble ${
                value.mapelLain ? "border-pen text-pen" : ""
              }`}
            />
            <datalist id="mapel-tersimpan">
              {mapelTersimpan.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
            <span className="text-[13px] text-muted">
              Mapel kejuruan atau lokal? Tambahkan konteksnya di kolom catatan paling bawah.
            </span>
          </div>
        )}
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
        <legend className={`${labelCls} float-left mb-1 w-full`}>
          <span className="text-muted">D.</span> Jumlah soal per jenis
        </legend>
        <p className="clear-both mb-1 text-[13px] text-muted">
          Isi 0 untuk jenis yang tidak dipakai.
        </p>
        <div className="flex flex-col">
          {JENIS_SOAL.map(({ value: v, label }) => {
            const n = value.komposisi[v];
            return (
              <div
                key={v}
                role="group"
                aria-label={`Jumlah ${label}`}
                className="flex items-center justify-between border-b border-line py-1 last:border-b-0"
              >
                <span className="text-base font-semibold">{label}</span>
                <div className="flex items-center">
                  <button
                    type="button"
                    aria-label={`Kurangi ${label}`}
                    disabled={n <= 0}
                    onClick={() => setJumlah(v, n - 1)}
                    className="size-11 cursor-pointer text-2xl hover:bg-pen-tint disabled:cursor-not-allowed disabled:text-bubble disabled:hover:bg-transparent"
                  >
                    −
                  </button>
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label={`Banyak ${label}`}
                    value={n}
                    onChange={(e) =>
                      setJumlah(v, Number(e.target.value.replace(/\D/g, "").slice(0, 2)) || 0)
                    }
                    onFocus={(e) => e.currentTarget.select()}
                    className={`h-11 w-14 border-0 border-b-2 bg-transparent p-0 text-center text-[24px] font-extrabold font-stretch-[75%] outline-none focus:border-pen ${
                      n > 0 ? "border-ink" : "border-line text-muted"
                    }`}
                  />
                  <button
                    type="button"
                    aria-label={`Tambah ${label}`}
                    disabled={total >= maks}
                    onClick={() => setJumlah(v, n + 1)}
                    className="size-11 cursor-pointer text-2xl hover:bg-pen-tint disabled:cursor-not-allowed disabled:text-bubble disabled:hover:bg-transparent"
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <p
          aria-live="polite"
          className="mt-1 flex items-baseline justify-between font-mono text-xs font-semibold uppercase"
        >
          <span>Total</span>
          <span className={total === 0 ? "text-redpen-text" : ""}>
            {total} soal{total >= maks ? " (maks.)" : ""}
          </span>
        </p>
        {maks < JUMLAH_MAX && (
          <p className="mt-1.5 text-[13px] text-muted">
            {hak?.paketNama ? `Paket ${hak.paketNama}` : "Akun Anda"}: maksimal {maks} soal per dokumen.
            {hak?.naikKe.soal ? ` Naik ke paket ${hak.naikKe.soal} untuk lebih banyak.` : ""}
          </p>
        )}
      </fieldset>

      <div className="flex flex-col gap-1.5 border-b border-line py-4">
        <span id="hots-label" className={labelCls}>
          <span className="text-muted">E.</span> Porsi HOTS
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
        <p className="text-[13px] leading-[1.45] text-muted">
          HOTS: soal level C4–C6, yaitu menganalisis, menilai, mencipta.
        </p>
      </div>

      <div className="flex flex-col gap-2 pt-4">
        <label htmlFor="waktu" className={labelCls}>
          <span className="text-muted">F.</span> Waktu mengerjakan{" "}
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

      <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
        <label htmlFor="catatan" className={labelCls}>
          <span className="text-muted">G.</span> Catatan untuk AI{" "}
          <span className="font-normal text-muted normal-case">(opsional)</span>
        </label>
        <textarea
          id="catatan"
          value={value.catatan}
          onChange={(e) => set("catatan", e.target.value.slice(0, CATATAN_MAX))}
          rows={3}
          maxLength={CATATAN_MAX}
          placeholder="Contoh: kompetensi keahlian TKJ; fokus konfigurasi router dan IP address; sesuai modul yang saya ajarkan."
          className="w-full resize-y border-0 border-b-2 border-ink bg-transparent p-0 py-1 text-base leading-snug text-ink outline-none placeholder:text-bubble focus:border-pen"
        />
        <span className="text-right font-mono text-[11.5px] text-muted">
          {value.catatan.length}/{CATATAN_MAX}
        </span>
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
            : value.varian
              ? `Buat ${total} soal ${value.varian}`
              : hasResult
                ? `Buat ulang ${total} soal`
                : `Buat ${total} soal`}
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
