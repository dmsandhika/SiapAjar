"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { notif } from "@/lib/notif";
import { useAuth } from "@/lib/supabase/auth-store";

type Pengaturan = { bonusPengundang: number; bonusMaks: number; diskonDiundang: number };
type Data =
  | { terbuka: true; kode: string; bergabung: number; temanAktif: number; bonus: { dariPengundang: number; total: number }; pengaturan: Pengaturan }
  | { terbuka: false; syarat: string | null; pengaturan: Pengaturan };

const labelCls = "font-mono text-xs font-semibold tracking-[0.5px] text-muted uppercase";
const aksiCls =
  "inline-flex h-10 cursor-pointer items-center border-[1.5px] border-ink bg-paper px-4 text-sm font-bold text-ink hover:bg-pen-tint hover:text-ink";

/** Dashboard: tautan undangan pribadi dan ringkasan bonus. Tersembunyi bila referral dimatikan admin. */
export function UndangTeman() {
  const masuk = useAuth().status === "in";
  const [data, setData] = useState<Data | null>(null);

  useEffect(() => {
    if (!masuk) return;
    let batal = false;
    fetch("/api/referral", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: ({ aktif: boolean } & Partial<Data>) | null) => {
        if (!batal && d?.aktif && typeof d.terbuka === "boolean") setData(d as Data);
      })
      .catch(() => {});
    return () => {
      batal = true;
    };
  }, [masuk]);

  if (!masuk || !data) return null;

  const { pengaturan: p } = data;
  // Paket tanpa referral (mis. Gratis): kartu tetap tampil supaya pengguna tahu fiturnya ada dan paket mana yang membukanya.
  if (!data.terbuka) {
    return (
      <section aria-labelledby="undang-judul" className="border-b-[1.5px] border-ink px-5 py-5 lg:px-10 lg:py-7">
        <h2 id="undang-judul" className={labelCls}>
          Undang teman guru
        </h2>
        <p className="mt-2 max-w-[640px] text-[14.5px] leading-snug text-ink-soft">
          Referral terbuka mulai paket <b>{data.syarat ?? "berbayar"}</b>. Pemegang paket itu bisa mengajak teman guru: setiap teman yang aktif
          menambah <b>+{p.bonusPengundang} jatah soal</b> (maksimal +{p.bonusMaks}), dan teman Anda mendapat <b>diskon {p.diskonDiundang}%</b> untuk
          pembelian pertamanya.{" "}
          <Link href="/paket" className="font-semibold text-pen underline hover:text-pen-dark">
            Lihat paket
          </Link>
        </p>
      </section>
    );
  }
  const tautan = `${window.location.origin}/?ref=${data.kode}`;
  const pesan = `Saya pakai SiapAjar untuk membuat soal ujian dan RPM, siap unduh jadi Word. Coba juga: ${tautan}`;

  async function salin() {
    try {
      await navigator.clipboard.writeText(tautan);
      notif.sukses("Tautan undangan disalin.");
    } catch {
      notif.info(`Salin tautan ini: ${tautan}`);
    }
  }

  return (
    <section aria-labelledby="undang-judul" className="border-b-[1.5px] border-ink px-5 py-5 lg:px-10 lg:py-7">
      <h2 id="undang-judul" className={labelCls}>
        Undang teman guru
      </h2>
      <p className="mt-2 max-w-[640px] text-[14.5px] leading-snug text-ink-soft">
        Setiap teman yang mendaftar lewat tautan Anda dan membuat soal pertamanya menambah{" "}
        <b>+{p.bonusPengundang} jatah soal</b> untuk Anda (maksimal +{p.bonusMaks}). Teman Anda mendapat{" "}
        <b>diskon {p.diskonDiundang}%</b> untuk pembelian paket pertamanya.
      </p>
      <div className="mt-3 flex flex-wrap items-stretch gap-2">
        <input
          readOnly
          value={tautan}
          aria-label="Tautan undangan Anda"
          onFocus={(e) => e.currentTarget.select()}
          className="h-10 min-w-0 flex-1 basis-64 border-[1.5px] border-ink bg-white px-3 font-mono text-sm outline-none focus:border-pen"
        />
        <button type="button" onClick={() => void salin()} className={aksiCls}>
          Salin tautan
        </button>
        <a href={`https://wa.me/?text=${encodeURIComponent(pesan)}`} target="_blank" rel="noopener noreferrer" className={aksiCls}>
          Bagikan lewat WhatsApp
        </a>
      </div>
      <p className="mt-3 font-mono text-xs text-muted uppercase">
        {data.bergabung} teman bergabung · {data.temanAktif} sudah membuat soal · jatah tambahan +{data.bonus.total}
      </p>
    </section>
  );
}
