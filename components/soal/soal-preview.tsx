"use client";

import { useState } from "react";
import { buildKisiKisi, isHots, NAMA_LEVEL } from "@/lib/kisi-kisi";
import { notif } from "@/lib/notif";
import { hanyaRumus } from "@/lib/rumus";
import { SoalEdit } from "./soal-edit";
import { TeksSoal } from "./teks-soal";
import { SoalLoading } from "./soal-loading";
import type { SoalItem, SoalOutput, VarianSoal } from "@/lib/schemas";

const TABS = [
  { id: "soal", label: "Soal" },
  { id: "kunci", label: "Kunci" },
  { id: "kisi", label: "Kisi-kisi" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const LETTERS = ["A", "B", "C", "D"];

function LevelBadge({ level }: { level: SoalItem["level"] }) {
  return isHots(level) ? (
    <span className="bg-redpen px-1.5 py-[3px] font-mono text-[11px] font-semibold text-white">
      {level} HOTS
    </span>
  ) : (
    <span className="border border-bubble px-1.5 py-0.5 font-mono text-[11px] font-semibold text-muted uppercase">
      {level} {NAMA_LEVEL[level]}
    </span>
  );
}

const aksiCls =
  "h-9 cursor-pointer border-[1.5px] border-ink bg-paper px-3 font-mono text-xs font-semibold uppercase hover:bg-pen-tint disabled:cursor-not-allowed disabled:opacity-50";

type Aksi = {
  /** Ganti dengan soal baru dari AI; null bila gagal. */
  ganti: (s: SoalItem, arahan: string) => Promise<SoalItem | null>;
  /** Terapkan soal hasil ganti/edit. */
  ubah: (lama: SoalItem, baru: SoalItem) => void;
  /** Ada soal yang sedang diganti: tombol lain dinonaktifkan. */
  sibuk: boolean;
  setSibuk: (b: boolean) => void;
  /** Tersedia bila nomor ini baru saja diubah. */
  urungkan: (() => void) | null;
};

function SoalCard({ s, aksi }: { s: SoalItem; aksi: Aksi }) {
  const [mode, setMode] = useState<"lihat" | "ganti" | "edit">("lihat");
  const [arahan, setArahan] = useState("");
  const [mengganti, setMengganti] = useState(false);

  async function jalankanGanti() {
    setMengganti(true);
    aksi.setSibuk(true);
    const baru = await aksi.ganti(s, arahan);
    setMengganti(false);
    aksi.setSibuk(false);
    if (baru) {
      aksi.ubah(s, baru);
      setMode("lihat");
      setArahan("");
    }
  }

  if (mode === "edit") {
    return (
      <SoalEdit
        s={s}
        onSimpan={(baru) => {
          aksi.ubah(s, baru);
          setMode("lihat");
        }}
        onBatal={() => setMode("lihat")}
      />
    );
  }

  return (
    <article className="border-b border-line pt-4 pb-[18px]" aria-busy={mengganti}>
      <div className="mb-2 flex items-center gap-2.5">
        <span className="text-[26px] leading-none font-black font-stretch-[70%]">
          {String(s.nomor).padStart(2, "0")}
        </span>
        <LevelBadge level={s.level} />
      </div>
      <p className="mb-3 text-base leading-normal whitespace-pre-line">
        <TeksSoal teks={s.pertanyaan} />
      </p>
      {s.jenis === "pilihan_ganda" && s.opsi ? (
        <ol className="grid list-none gap-2.5 p-0 text-[15px] sm:grid-cols-2">
          {s.opsi.map((teks, i) => {
            const kunci = LETTERS[i] === s.jawaban;
            return (
              <li
                key={i}
                className={`flex ${hanyaRumus(teks) ? "items-center" : "items-start"} gap-[9px] ${kunci ? "font-bold" : ""}`}
              >
                <span
                  aria-label={kunci ? `Kunci jawaban ${LETTERS[i]}` : undefined}
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold ${
                    kunci
                      ? "bg-ink text-white"
                      : "border-[1.5px] border-bubble text-muted"
                  }`}
                >
                  {LETTERS[i]}
                </span>
                <span className="min-w-0 pt-px"><TeksSoal teks={teks} kiri /></span>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="font-mono text-xs text-muted uppercase">
          {s.jenis === "isian" ? "Isian singkat" : "Esai"}
        </p>
      )}

      {mode === "ganti" ? (
        <div className="mt-4 flex flex-col gap-2.5 border-[1.5px] border-ink bg-paper p-3">
          <label htmlFor={`arahan-${s.nomor}`} className="font-mono text-xs font-semibold uppercase">
            Arahan untuk soal baru (opsional)
          </label>
          <input
            id={`arahan-${s.nomor}`}
            value={arahan}
            maxLength={200}
            disabled={mengganti}
            onChange={(e) => setArahan(e.target.value)}
            placeholder="mis. lebih mudah, pakai contoh sehari-hari"
            className="h-10 w-full border-[1.5px] border-ink bg-white px-2.5 text-[15px] outline-none focus:border-pen"
          />
          <div className="flex gap-2">
            <button type="button" onClick={() => void jalankanGanti()} disabled={mengganti} className={`${aksiCls} bg-pen text-white hover:bg-pen-dark`}>
              {mengganti ? "Membuat ulang…" : "Buat ulang soal ini"}
            </button>
            <button type="button" onClick={() => setMode("lihat")} disabled={mengganti} className={aksiCls}>
              Batal
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setMode("ganti")} disabled={aksi.sibuk} className={aksiCls}>
            Ganti
          </button>
          <button type="button" onClick={() => setMode("edit")} disabled={aksi.sibuk} className={aksiCls}>
            Edit
          </button>
          {aksi.urungkan && (
            <button type="button" onClick={aksi.urungkan} disabled={aksi.sibuk} className="h-9 cursor-pointer px-1 text-sm font-semibold text-pen underline hover:text-pen-dark">
              Urungkan perubahan
            </button>
          )}
        </div>
      )}
    </article>
  );
}

function KunciList({ soal }: { soal: SoalItem[] }) {
  return (
    <ol className="list-none p-0">
      {soal.map((s) => (
        <li
          key={s.nomor}
          className="grid grid-cols-[44px_1fr] gap-x-3 border-b border-line py-3.5"
        >
          <span className="text-[26px] leading-none font-black font-stretch-[70%]">
            {String(s.nomor).padStart(2, "0")}
          </span>
          <div className="flex flex-col gap-1.5">
            <p className="text-[15px] font-bold">
              {s.jenis === "pilihan_ganda" ? `Jawaban: ${s.jawaban}` : s.jawaban}
            </p>
            <p className="text-sm leading-normal whitespace-pre-line text-ink-soft"><TeksSoal teks={s.pembahasan} /></p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function KisiKisiTable({ soal }: { soal: SoalItem[] }) {
  const rows = buildKisiKisi(soal);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] border-collapse text-sm">
        <thead>
          <tr className="border-y-[1.5px] border-ink text-left font-mono text-[11.5px] tracking-[0.5px] text-muted uppercase">
            <th className="py-2.5 pr-3 font-semibold">Indikator</th>
            <th className="w-20 py-2.5 pr-3 font-semibold">Level</th>
            <th className="w-28 py-2.5 font-semibold">Nomor soal</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.indikator}|${r.level}`} className="border-b border-line align-top">
              <td className="py-3 pr-3">{r.indikator}</td>
              <td
                className={`py-3 pr-3 font-mono text-xs font-semibold ${
                  isHots(r.level) ? "text-redpen-text" : "text-muted"
                }`}
              >
                {r.level}
              </td>
              <td className="py-3 font-mono text-xs">{r.nomor.join(", ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export type LoadingInfo = {
  judul: string;
  meta: string;
  topik: string;
  total: number;
  etaSec: number;
};

export function SoalPreview({
  result,
  meta,
  loading,
  onNext,
  onGanti,
  onUbah,
  onTurunkan,
}: {
  result: SoalOutput | null;
  meta: string;
  /** Minta AI membuat ulang satu soal. Mengembalikan soal baru, atau null jika gagal (pesan sudah ditampilkan). */
  onGanti: (s: SoalItem, arahan: string) => Promise<SoalItem | null>;
  /** Soal nomor tertentu diubah (edit atau ganti); `nomor` tetap. */
  onUbah: (baru: SoalItem) => void;
  /** Lanjut ke langkah kop dan unduh. */
  onNext: () => void;
  /** Isi form dengan soal remedial atau pengayaan turunan dari dokumen ini. */
  onTurunkan: (varian: VarianSoal) => void;
  /** Diisi selama soal dibuat: menggantikan pratinjau dengan animasi memuat. */
  loading: LoadingInfo | null;
}) {
  const [tab, setTab] = useState<TabId>("soal");
  const [sibuk, setSibuk] = useState(false);
  // Satu tingkat urungkan: soal sebelum perubahan terakhir.
  const [lama, setLama] = useState<SoalItem | null>(null);

  if (loading) return <SoalLoading {...loading} />;

  if (!result) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 py-16 text-center lg:min-h-[480px]">
        <span aria-hidden="true" className="font-mono text-sm text-bubble">
          — — —
        </span>
        <p className="max-w-[280px] text-[15px] leading-normal text-muted">
          Pratinjau soal akan muncul di sini setelah form diisi dan dibuat.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="border-b border-line bg-paper px-5 py-2.5 font-mono text-[11.5px] text-muted uppercase lg:px-7">
        {result.judul} · {meta}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-paper px-5 py-2.5 lg:mx-7 lg:mt-4 lg:max-w-[760px] lg:border lg:bg-white">
        <p className="mr-auto text-[13px] leading-snug text-ink-soft">Dari soal ini, buat set lain untuk murid yang belum tuntas atau yang sudah menguasai:</p>
        <button type="button" onClick={() => onTurunkan("remedial")} className={aksiCls}>Buat remedial</button>
        <button type="button" onClick={() => onTurunkan("pengayaan")} className={aksiCls}>Buat pengayaan</button>
      </div>

      <div
        role="tablist"
        aria-label="Bagian dokumen"
        className="grid grid-cols-3 border-b-[1.5px] border-ink bg-paper lg:flex lg:w-fit lg:border-[1.5px] lg:m-4 lg:ml-7"
      >
        {TABS.map((t, i) => {
          const on = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={on}
              aria-controls={`panel-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`h-[46px] cursor-pointer text-[15px] font-stretch-[75%] tracking-[0.4px] uppercase lg:h-10 lg:px-4 lg:text-sm ${
                i ? "border-l border-line lg:border-l-[1.5px] lg:border-ink" : ""
              } ${on ? "bg-ink font-extrabold text-white" : "font-bold text-ink"}`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`panel-${tab}`}
        aria-labelledby={`tab-${tab}`}
        className="flex-1 bg-paper px-5 pb-40 lg:mx-7 lg:mb-8 lg:max-w-[760px] lg:bg-white lg:px-10 lg:pt-4 lg:pb-8 lg:ring-1 lg:ring-line"
      >
        {tab === "soal" &&
          result.soal.map((s) => (
            <SoalCard
              key={s.nomor}
              s={s}
              aksi={{
                ganti: onGanti,
                ubah: (sebelum, baru) => {
                  setLama(sebelum);
                  onUbah(baru);
                  notif.sukses(`Soal ${String(baru.nomor).padStart(2, "0")} diperbarui.`);
                },
                sibuk,
                setSibuk,
                urungkan:
                  lama?.nomor === s.nomor
                    ? () => {
                        onUbah(lama);
                        setLama(null);
                      }
                    : null,
              }}
            />
          ))}
        {tab === "kunci" && <KunciList soal={result.soal} />}
        {tab === "kisi" && <KisiKisiTable soal={result.soal} />}

        <p className="mt-5 flex gap-2 text-[13px] text-redpen-text">
          <span className="font-mono font-semibold">!</span>
          Periksa kembali sebelum dipakai di kelas.
        </p>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t-[1.5px] border-ink bg-paper px-5 pt-3 pb-5 lg:static lg:mx-7 lg:mb-8 lg:max-w-[760px] lg:border-0 lg:bg-transparent lg:p-0">
        <button
          type="button"
          onClick={onNext}
          className="flex h-[54px] w-full cursor-pointer items-center justify-between bg-pen px-[18px] text-[19px] font-extrabold font-stretch-[75%] tracking-[0.3px] text-white uppercase hover:bg-pen-dark lg:h-[52px] lg:text-lg"
        >
          Lanjut ke unduh
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}
