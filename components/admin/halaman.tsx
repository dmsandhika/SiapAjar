import type { ReactNode } from "react";

/** Judul dan pengantar halaman admin, seragam di semua halaman. */
export function JudulHalaman({ judul, pengantar }: { judul: string; pengantar?: string }) {
  return (
    <header className="flex flex-col gap-1.5">
      <h2 className="text-[30px] leading-none font-black font-stretch-[70%] uppercase lg:text-4xl">{judul}</h2>
      {pengantar && <p className="max-w-[640px] text-[14.5px] leading-snug text-ink-soft">{pengantar}</p>}
    </header>
  );
}

export function Galat({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex gap-2 text-sm text-redpen-text">
      <span className="font-mono font-semibold">!</span>
      {children}
    </p>
  );
}
