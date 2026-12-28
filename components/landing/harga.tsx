"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Gerak } from "@/components/landing/gerak";
import { rupiah } from "@/lib/paket-schemas";
import { butirPaket, type DataPaket, type PaketTampil } from "@/lib/pesanan-schemas";

const tombol =
  "inline-flex w-full items-center justify-center rounded-full px-5 py-3 text-[15px] font-bold transition-colors duration-200";

/** Persen hemat semester dibanding 6x harga bulanan. */
const hemat = (p: PaketTampil) => (p.hargaBulan > 0 && p.hargaSemester > 0 ? Math.round((1 - p.hargaSemester / (p.hargaBulan * 6)) * 100) : 0);

type Muat = { s: "muat" } | { s: "catatan" } | { s: "paket"; paket: PaketTampil[] };

/**
 * Bagian Harga di landing. Halaman landing statis, jadi daftar paket diambil di browser:
 * penagihan nyala = paket dan harga sungguhan; mati atau gagal diambil = catatan "harga belum ditetapkan" (children).
 */
export function Harga({ children }: { children: ReactNode }) {
  const [d, setD] = useState<Muat>({ s: "muat" });

  useEffect(() => {
    let batal = false;
    fetch("/api/paket", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { ok?: boolean; data?: DataPaket } | null) => {
        if (batal) return;
        const data = j?.ok ? j.data : null;
        setD(data?.penagihanAktif && data.paket.length > 0 ? { s: "paket", paket: data.paket } : { s: "catatan" });
      })
      .catch(() => {
        if (!batal) setD({ s: "catatan" });
      });
    return () => {
      batal = true;
    };
  }, []);

  // Selama memuat, sisakan tinggi yang kira-kira sama supaya halaman tidak melompat.
  if (d.s === "muat") return <div aria-hidden="true" className="mt-5 min-h-[260px] md:mt-8" />;
  if (d.s === "catatan") return <>{children}</>;

  return (
    <>
      <div className="mt-5 grid gap-3 md:mt-8 md:grid-cols-2 md:gap-4 lg:grid-cols-3">
        {d.paket.map((p, i) => {
          const sorot = !p.bawaan && i === d.paket.length - 2 && d.paket.length > 2;
          return (
            <Gerak
              key={p.id}
              delay={(i % 3) * 0.08}
              className={`flex flex-col gap-3 rounded-[22px] border-2 p-5 md:p-6 ${sorot ? "border-pen bg-[#F5F7FE]" : "border-[#E3E5EA] bg-white"}`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[22px] leading-tight font-extrabold tracking-[-0.02em]">{p.nama}</h3>
                {sorot && <span className="rounded-full bg-pen px-2.5 py-0.5 text-[12px] font-bold text-white">Terpopuler</span>}
              </div>
              <p className="text-[14.5px] leading-[1.5] text-ink-soft">{p.deskripsi}</p>
              {p.bawaan ? (
                <p className="text-[28px] leading-none font-extrabold tracking-[-0.03em]">Gratis</p>
              ) : (
                <div>
                  {p.hargaBulan > 0 && (
                    <p className="text-[28px] leading-none font-extrabold tracking-[-0.03em]">
                      {rupiah(p.hargaBulan)}
                      <span className="text-[15px] font-semibold tracking-normal text-ink-soft"> /bulan</span>
                    </p>
                  )}
                  {p.hargaSemester > 0 && (
                    <p className="mt-1.5 text-[14px] text-ink-soft">
                      atau {rupiah(p.hargaSemester)} /semester{hemat(p) > 0 ? `, hemat ${hemat(p)}%` : ""}
                    </p>
                  )}
                </div>
              )}
              <ul className="flex flex-col gap-2 text-[14.5px] leading-[1.45]">
                {butirPaket(p).map((k) => (
                  <li key={k} className="flex gap-2.5">
                    <span aria-hidden="true" className="font-bold text-pen">✓</span>
                    {k}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-2">
                {p.bawaan ? (
                  <Link href="/masuk?next=/soal" className={`${tombol} border-2 border-pen text-pen hover:bg-[#F5F7FE]`}>
                    Daftar gratis
                  </Link>
                ) : (
                  <Link href="/paket" className={`${tombol} bg-pen text-white hover:bg-pen-dark hover:text-white`}>
                    Pilih {p.nama}
                  </Link>
                )}
              </div>
            </Gerak>
          );
        })}
      </div>
      <p className="mt-4 text-[13.5px] leading-[1.5] text-ink-soft">
        Bayar lewat QRIS dan metode lain melalui Midtrans. Paket aktif otomatis setelah pembayaran diterima, dan tidak diperpanjang otomatis.
      </p>
    </>
  );
}
