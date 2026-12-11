"use client";

import { usePengaturanPublik } from "@/lib/pengaturan-client";

/** Banner pengumuman dari admin (mis. perawatan). Tidak tampil bila kosong/dimatikan. */
export function Pengumuman() {
  const { banner } = usePengaturanPublik();
  if (!banner) return null;
  return (
    <div
      role="status"
      className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 border-b-[1.5px] border-ink bg-ink px-5 py-2 text-[13px] leading-snug text-white lg:px-8 lg:text-sm"
    >
      <span className="font-mono text-xs font-bold tracking-[0.5px] uppercase">Pengumuman</span>
      <span>{banner}</span>
    </div>
  );
}
