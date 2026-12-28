"use client";

import { JENIS_TTD, NAMA_TTD, type JenisTtd } from "@/lib/tanda-tangan";

const labelCls = "font-mono text-[11.5px] font-semibold tracking-[0.5px] uppercase";

/** Pilihan kolom tanda tangan dan nilai di bawah dokumen; tiap kolom bisa dinyalakan atau dimatikan. */
export function PilihTtd({ ttd, onChange }: { ttd: JenisTtd[]; onChange: (t: JenisTtd[]) => void }) {
  return (
    <fieldset className="border-b border-line pt-3.5 pb-3">
      <legend className={`${labelCls} mb-2 p-0`}>Tanda tangan dan nilai</legend>
      <div className="flex flex-wrap gap-2">
        {JENIS_TTD.map((j) => (
          <label
            key={j}
            className="flex h-10 cursor-pointer items-center gap-2 border-[1.5px] border-ink px-3 text-[14.5px] font-bold has-checked:bg-ink has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-pen"
          >
            <input
              type="checkbox"
              checked={ttd.includes(j)}
              onChange={(e) => onChange(JENIS_TTD.filter((x) => (x === j ? e.target.checked : ttd.includes(x))))}
              className="sr-only"
            />
            {NAMA_TTD[j]}
          </label>
        ))}
      </div>
      <p className="mt-2 text-[12.5px] leading-snug text-muted">
        {ttd.length === 0
          ? "Dokumen tanpa kolom tanda tangan atau nilai."
          : `Di bawah dokumen, kiri ke kanan: ${ttd.map((j) => NAMA_TTD[j].toLowerCase()).join(", ")}. Kolom siswa dan orang tua dibiarkan kosong untuk diisi tangan.`}
      </p>
    </fieldset>
  );
}
