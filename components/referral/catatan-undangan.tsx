"use client";

import { usePengaturanPublik } from "@/lib/pengaturan-client";
import { useAdaUndangan } from "./referral-host";

/** Di halaman masuk/daftar: tanda bahwa pengunjung datang lewat tautan undangan teman. */
export function CatatanUndangan() {
  const ada = useAdaUndangan();
  const { referralAktif, pendaftaranDibuka, diskonDiundang } = usePengaturanPublik();
  if (!ada || !referralAktif || !pendaftaranDibuka) return null;
  return (
    <p role="note" className="mb-3 border-[1.5px] border-ink bg-pen-tint p-3 text-sm leading-snug">
      <b>Anda diundang teman.</b> Daftar akun baru dan dapatkan{diskonDiundang > 0 ? ` diskon ${diskonDiundang}%` : " penawaran"} untuk
      pembelian paket pertama Anda.
    </p>
  );
}
