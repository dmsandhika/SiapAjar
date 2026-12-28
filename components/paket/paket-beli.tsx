"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { adminFetch, tanggal } from "@/components/admin/admin-api";
import { notif } from "@/lib/notif";
import { rupiah } from "@/lib/paket-schemas";
import { hargaDiskon } from "@/lib/referral-hitung";
import { butirPaket, PERIODE_BELI, type DataPaket, type PaketTampil, type PesananPublik, type PeriodeBeli, type StatusPesanan } from "@/lib/pesanan-schemas";

const labelCls = "font-mono text-xs font-semibold tracking-[0.5px] uppercase";
const NAMA_STATUS: Record<StatusPesanan, string> = { menunggu: "Menunggu pembayaran", lunas: "Lunas", gagal: "Gagal", kedaluwarsa: "Kedaluwarsa" };

/** Persen hemat semester dibanding 6x harga bulanan. */
const hemat = (p: PaketTampil) => (p.hargaBulan > 0 && p.hargaSemester > 0 ? Math.round((1 - p.hargaSemester / (p.hargaBulan * 6)) * 100) : 0);

export function PaketBeli() {
  const [data, setData] = useState<DataPaket | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [periode, setPeriode] = useState<PeriodeBeli>("semester");
  const [beli, setBeli] = useState<string | null>(null);
  const [kembali, setKembali] = useState<{ pesanan: PesananPublik | null; memeriksa: boolean; sinkron: boolean } | null>(null);
  const percobaan = useRef(0);

  const terimaData = useCallback((r: Awaited<ReturnType<typeof adminFetch<DataPaket>>>) => {
    if (r.ok) setData(r.data);
    else setGalat(r.error);
  }, []);

  const terimaStatus = useCallback(
    (r: Awaited<ReturnType<typeof adminFetch<{ pesanan: PesananPublik; sinkron: boolean }>>>) => {
      setKembali({ pesanan: r.ok ? r.data.pesanan : null, memeriksa: false, sinkron: r.ok ? r.data.sinkron : false });
      if (r.ok && r.data.pesanan.status !== "menunggu") void adminFetch<DataPaket>("/api/paket").then(terimaData);
      return r.ok ? r.data.pesanan.status : null;
    },
    [terimaData],
  );

  const urlStatus = (order: string) => `/api/pembayaran/status?order=${encodeURIComponent(order)}`;

  /** Tombol "Periksa sekarang". */
  const periksaManual = (order: string) => {
    setKembali((k) => ({ pesanan: k?.pesanan ?? null, memeriksa: true, sinkron: true }));
    void adminFetch<{ pesanan: PesananPublik; sinkron: boolean }>(urlStatus(order)).then(terimaStatus);
  };

  useEffect(() => {
    let batal = false;
    void adminFetch<DataPaket>("/api/paket").then((r) => !batal && terimaData(r));
    // Midtrans mengembalikan pembeli ke /paket?order=...; periksa statusnya (webhook bisa terlambat beberapa detik).
    const order = new URLSearchParams(window.location.search).get("order");
    if (!order) return () => { batal = true; };
    const ulang = () =>
      adminFetch<{ pesanan: PesananPublik; sinkron: boolean }>(urlStatus(order)).then((r) => {
        if (batal) return;
        const st = terimaStatus(r);
        if (st === "menunggu" && ++percobaan.current < 20) setTimeout(ulang, 4000);
      });
    void ulang();
    return () => {
      batal = true;
    };
  }, [terimaData, terimaStatus]);

  async function beliPaket(p: PaketTampil) {
    setBeli(p.id);
    const r = await adminFetch<{ bayarUrl: string }>("/api/pembayaran/pesan", { method: "POST", body: JSON.stringify({ paketId: p.id, periode }) });
    if (!r.ok) {
      setBeli(null);
      return void notif.galat(r.error);
    }
    window.location.assign(r.data.bayarUrl);
  }

  if (galat) return <p role="alert" className="px-5 py-8 text-[15px] text-ink-soft lg:px-10">{galat}</p>;
  if (!data) return <p role="status" className="px-5 py-8 text-[15px] text-ink-soft lg:px-10">Memuat paket…</p>;

  const bayar = data.paket.filter((p) => !p.bawaan);
  const adaSemester = bayar.some((p) => p.hargaSemester > 0);

  return (
    <div className="flex max-w-[1040px] flex-col gap-6 px-5 py-6 lg:px-10 lg:py-8">
      {kembali && <HasilBayar k={kembali} onCek={periksaManual} />}

      <div className="flex flex-col gap-1 text-[15px] leading-relaxed text-ink-soft">
        {data.saatIni ? (
          <p>
            Paket Anda sekarang: <strong className="text-ink">{data.saatIni.paketNama}</strong>
            {data.saatIni.berakhir ? `, berlaku sampai ${tanggal(data.saatIni.berakhir)}.` : ", tanpa batas waktu."}
          </p>
        ) : data.masuk ? (
          <p>Anda memakai paket Gratis.</p>
        ) : null}
        {!data.penagihanAktif && (
          <p>Selama masa percobaan semua fitur masih terbuka untuk semua pengguna, jadi belum perlu membeli paket.</p>
        )}
      </div>

      {adaSemester && (
        <fieldset className="m-0 w-fit border-0 p-0">
          <legend className={`${labelCls} mb-2 p-0`}>Periode</legend>
          <div className="grid grid-cols-2 border-[1.5px] border-ink">
            {PERIODE_BELI.map((x) => (
              <label
                key={x.id}
                className="flex h-11 cursor-pointer items-center justify-center px-5 text-[15px] font-bold has-checked:bg-ink has-checked:text-white has-focus-visible:outline-2 has-focus-visible:-outline-offset-4 has-focus-visible:outline-pen [&:not(:first-child)]:border-l-[1.5px] [&:not(:first-child)]:border-ink"
              >
                <input type="radio" name="periode" value={x.id} checked={periode === x.id} onChange={() => setPeriode(x.id)} className="sr-only" />
                {x.id === "bulan" ? "Per bulan" : "Per semester"}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data.paket.map((p) => {
          const hargaAsli = periode === "bulan" ? p.hargaBulan : p.hargaSemester;
          const diskon = !p.bawaan && hargaAsli > 0 ? data.diskonPersen : 0;
          const harga = diskon > 0 ? Math.max(1, hargaDiskon(hargaAsli, diskon)) : hargaAsli;
          const saatIni = data.saatIni?.paketId === p.id || (p.bawaan && !data.saatIni);
          return (
            <li key={p.id} data-paket={p.id} className={`flex flex-col gap-3 border-[1.5px] border-ink p-5 ${saatIni ? "bg-pen-tint" : "bg-white"}`}>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-2xl font-black font-stretch-[70%] uppercase">{p.nama}</h2>
                {saatIni && <span className="border border-ink px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase">Paket Anda</span>}
              </div>
              <p className="text-[14px] leading-snug text-ink-soft">{p.deskripsi}</p>
              <p className="font-mono">
                {diskon > 0 && <span className="mr-2 text-sm text-muted line-through">{rupiah(hargaAsli)}</span>}
                <span className="text-2xl font-bold">{p.bawaan ? "Gratis" : harga > 0 ? rupiah(harga) : "—"}</span>
                {!p.bawaan && harga > 0 && <span className="text-sm text-muted"> /{periode === "bulan" ? "bulan" : "semester"}</span>}
              </p>
              {diskon > 0 && <p className="-mt-2 text-[13px] font-semibold text-pen">Diskon undangan {diskon}% untuk pembelian pertama</p>}
              {!p.bawaan && periode === "semester" && hemat(p) > 0 && <p className="-mt-2 text-[13px] font-semibold text-pen">Hemat {hemat(p)}% dibanding bayar bulanan</p>}
              <ul className="flex flex-col gap-1.5 text-[14.5px]">
                {butirPaket(p).map((k) => (
                  <li key={k} className="flex gap-2"><span aria-hidden="true" className="font-mono font-bold text-pen">+</span>{k}</li>
                ))}
              </ul>
              <div className="mt-auto pt-2">
                <Tombol p={p} harga={harga} data={data} sibuk={beli === p.id} lain={beli !== null} saatIni={saatIni} onBeli={() => void beliPaket(p)} />
              </div>
            </li>
          );
        })}
      </ul>

      <p className="text-[13px] leading-relaxed text-muted">
        Pembayaran lewat Midtrans (QRIS dan metode lain yang tersedia). Paket aktif otomatis setelah pembayaran diterima, dan tidak diperpanjang otomatis: setelah masa berlaku habis akun kembali ke paket Gratis.
      </p>

      {data.pesanan.length > 0 && (
        <section aria-labelledby="riwayat-pesanan">
          <h2 id="riwayat-pesanan" className={`${labelCls} mb-2`}>Pesanan terakhir</h2>
          <ul className="border-[1.5px] border-ink bg-white">
            {data.pesanan.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-ink/20 px-4 py-3 text-[14.5px] last:border-b-0">
                <span>
                  <strong>{o.paketNama}</strong> {o.periode === "bulan" ? "1 bulan" : "1 semester"} · {rupiah(o.jumlah)}{o.diskonPersen > 0 ? ` (diskon ${o.diskonPersen}%)` : ""}
                  <span className="block text-[13px] text-muted">{tanggal(o.dibuat)}</span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="font-mono text-xs font-semibold uppercase">{NAMA_STATUS[o.status]}</span>
                  {o.status === "menunggu" && o.bayarUrl && (
                    <a href={o.bayarUrl} className="font-semibold text-pen underline hover:text-pen-dark">Lanjutkan bayar</a>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Tombol({ p, harga, data, sibuk, lain, saatIni, onBeli }: { p: PaketTampil; harga: number; data: DataPaket; sibuk: boolean; lain: boolean; saatIni: boolean; onBeli: () => void }) {
  const dasar = "flex h-11 w-full items-center justify-center border-[1.5px] border-ink px-4 text-[15px] font-bold";
  const mati = `${dasar} cursor-not-allowed bg-paper text-muted`;
  if (p.bawaan) return <span className={mati}>{saatIni ? "Paket Anda sekarang" : "Paket bawaan"}</span>;
  if (harga <= 0) return <span className={mati}>Tidak dijual untuk periode ini</span>;
  if (!data.masuk) {
    return <Link href="/masuk?next=/paket" className={`tekan ${dasar} bg-pen text-white hover:bg-pen-dark hover:text-white`}>Masuk untuk membeli</Link>;
  }
  if (!data.bisaBeli) return <span className={mati}>Belum dibuka</span>;
  if (!data.pembayaranSiap) return <span className={mati}>Pembayaran belum siap</span>;
  return (
    <button type="button" onClick={onBeli} disabled={lain} className={`${dasar} cursor-pointer bg-pen text-white hover:bg-pen-dark disabled:cursor-not-allowed disabled:opacity-60`}>
      {sibuk ? "Membuka pembayaran…" : saatIni ? `Perpanjang ${rupiah(harga)}` : `Beli ${rupiah(harga)}`}
    </button>
  );
}

function HasilBayar({ k, onCek }: { k: { pesanan: PesananPublik | null; memeriksa: boolean; sinkron: boolean }; onCek: (id: string) => void }) {
  const o = k.pesanan;
  const kotak = "flex flex-col gap-2 border-[1.5px] border-ink p-4 text-[15px]";
  if (!o) {
    return <p role={k.memeriksa ? "status" : "alert"} className={`${kotak} bg-white`}>{k.memeriksa ? "Memeriksa pembayaran…" : "Pesanan tidak ditemukan atau belum bisa diperiksa."}</p>;
  }
  if (o.status === "lunas") {
    return <p role="status" className={`${kotak} bg-pen-tint`}><strong>Pembayaran diterima.</strong> Paket {o.paketNama} sudah aktif di akun Anda. Terima kasih!</p>;
  }
  if (o.status === "menunggu") {
    return (
      <div role="status" className={`${kotak} bg-white`}>
        <p><strong>Menunggu pembayaran.</strong> Halaman ini memeriksa otomatis. Jika Anda sudah membayar, status akan berubah dalam beberapa saat.</p>
        {!k.sinkron && <p className="text-[13px] text-muted">Status dari Midtrans belum bisa dibaca saat ini; kami coba lagi sebentar lagi.</p>}
        <div className="flex flex-wrap gap-4">
          <button type="button" disabled={k.memeriksa} onClick={() => onCek(o.id)} className="cursor-pointer text-left font-semibold text-pen underline hover:text-pen-dark disabled:opacity-60">{k.memeriksa ? "Memeriksa…" : "Periksa sekarang"}</button>
          {o.bayarUrl && <a href={o.bayarUrl} className="font-semibold text-pen underline hover:text-pen-dark">Lanjutkan bayar</a>}
        </div>
      </div>
    );
  }
  return <p role="alert" className={`${kotak} bg-white`}><strong>Pembayaran {o.status === "kedaluwarsa" ? "kedaluwarsa" : "tidak berhasil"}.</strong> Tidak ada tagihan yang dikenakan. Silakan pilih paket lagi bila ingin mencoba kembali.</p>;
}
