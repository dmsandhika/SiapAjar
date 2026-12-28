import { SUMBER_RPM } from "@/lib/rpm/fase";

/** Dasar penyusunan RPM, dengan tautan ke sumbernya. */
export function SumberRpm({ terbuka = false }: { terbuka?: boolean }) {
  return (
    <details open={terbuka} className="border-t border-line py-3 text-[13.5px] leading-snug text-ink-soft">
      <summary className="cursor-pointer font-mono text-xs font-semibold tracking-[0.5px] text-ink uppercase">Dasar penyusunan RPM</summary>
      <ul className="mt-2.5 flex flex-col gap-2.5">
        {SUMBER_RPM.map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
              {s.nama}
            </a>
            <span className="block text-muted">{s.untuk}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2.5 text-muted">
        Pemeriksaan tambahan (jumlah menit tiap pertemuan, cakupan tujuan, dan peringatan mutu) adalah rancangan SiapAjar, bukan ketentuan pemerintah. Capaian Pembelajaran disalin dari yang Anda isi, tidak dikarang AI. Periksa hasilnya sebelum dipakai.
      </p>
    </details>
  );
}
