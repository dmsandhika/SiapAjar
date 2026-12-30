"use client";

import { useEffect, useRef, useState } from "react";
import { PilihTtd } from "@/components/soal/pilih-ttd";
import { useHak } from "@/lib/hak-client";
import { HAK_BETA } from "@/lib/hak-schemas";
import { muatDaftar, muatLokal } from "@/lib/kop-tersimpan";
import { notif } from "@/lib/notif";
import type { RpmDokumen } from "@/lib/rpm/schemas";
import { kopSchema, type Kop } from "@/lib/schemas";
import { getBrowserClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/supabase/auth-store";
import { muatTtd, simpanTtd, type JenisTtd } from "@/lib/tanda-tangan";

type Format = "docx" | "pdf";
const NAMA_FORMAT: Record<Format, string> = { docx: "Word", pdf: "PDF" };

const KOSONG: Kop = { sekolah: "", guru: "", nip: "", kepsek: "" };
const labelCls = "font-mono text-[11.5px] font-semibold tracking-[0.5px] uppercase";
const inputCls = "h-10 w-full min-w-0 border-0 bg-transparent p-0 text-[17px] font-semibold text-ink outline-none placeholder:font-normal placeholder:text-bubble focus-visible:bg-pen-tint";

export function RpmUnduh({ hasil, onBack }: { hasil: RpmDokumen; onBack: () => void }) {
  const auth = useAuth();
  const hak = useHak();
  const fitur = hak ?? HAK_BETA;
  const userId = auth.status === "in" ? auth.user.id : null;
  // Panel ini hanya dirender di klien setelah guru menekan "Lanjut ke unduh". Isian awal dari profil kop tersimpan.
  const [kop, setKop] = useState<Kop>(() => {
    const p = muatLokal()[0];
    return p ? { sekolah: p.sekolah, guru: p.guru, nip: p.nip, kepsek: p.kepsek } : KOSONG;
  });
  const [ttd, setTtd] = useState<JenisTtd[]>(muatTtd);
  const [busy, setBusy] = useState<Format | null>(null);
  const [error, setError] = useState<string | null>(null);
  const disentuh = useRef(false);

  // Sudah masuk: profil kop dari akun mengisi form, selama belum diubah.
  useEffect(() => {
    if (!userId) return;
    let batal = false;
    void muatDaftar(getBrowserClient(), userId).then((h) => {
      const p = h.daftar[0];
      if (batal || disentuh.current || !p) return;
      setKop({ sekolah: p.sekolah, guru: p.guru, nip: p.nip, kepsek: p.kepsek });
    });
    return () => {
      batal = true;
    };
  }, [userId]);

  const set = (k: keyof Kop, v: string) => {
    disentuh.current = true;
    setKop((p) => ({ ...p, [k]: v }));
    setError(null);
  };

  async function unduh(format: Format) {
    setError(null);
    if (format === "pdf" && !fitur.bolehPdf) return;
    const parsed = kopSchema.safeParse(kop);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Data kop belum lengkap.");
      return;
    }
    setBusy(format);
    try {
      // Library dokumen baru dimuat saat dibutuhkan agar halaman awal tetap ringan.
      const data = { kop: parsed.data, hasil, merek: fitur.footerMerek, ttd };
      if (format === "pdf") {
        const { downloadRpmPdf } = await import("@/lib/pdf/rpm-pdf");
        await downloadRpmPdf(data);
      } else {
        const { downloadRpmDocx } = await import("@/lib/docx/rpm-docx");
        await downloadRpmDocx(data);
      }
      simpanTtd(ttd);
      notif.sukses(`File ${NAMA_FORMAT[format]} RPM sudah diunduh.`);
    } catch {
      setError(`Gagal membuat dokumen ${NAMA_FORMAT[format]}. Coba lagi.`);
      notif.galat(`Gagal membuat dokumen ${NAMA_FORMAT[format]}. Coba lagi.`);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-1 flex-col lg:items-center lg:px-8 lg:py-10">
      <div className="flex w-full flex-1 flex-col bg-paper lg:max-w-[520px] lg:flex-none lg:border-[1.5px] lg:border-ink">
        <div className="hidden items-center justify-between border-b-[1.5px] border-ink px-5 py-3 lg:flex">
          <h2 className="text-[22px] font-black font-stretch-[70%] uppercase">Kop dan unduh</h2>
          <button type="button" onClick={onBack} className="cursor-pointer text-sm font-semibold text-pen hover:text-pen-dark">← Kembali ke pratinjau</button>
        </div>
        <form noValidate onSubmit={(e) => { e.preventDefault(); void unduh("docx"); }} className="flex flex-col px-5 pb-40 lg:pb-5">
          <div className="flex flex-col gap-1 border-b border-line pt-3.5 pb-3">
            <label htmlFor="rpm-sekolah" className={labelCls}>Nama sekolah</label>
            <input id="rpm-sekolah" value={kop.sekolah} onChange={(e) => set("sekolah", e.target.value)} maxLength={100} autoComplete="organization" placeholder="Contoh: SMP Negeri 1 Contoh" className={inputCls} />
          </div>
          <div className="grid grid-cols-[1.4fr_1fr] gap-x-3 border-b border-line">
            <div className="flex flex-col gap-1 pt-3.5 pb-3">
              <label htmlFor="rpm-guru" className={labelCls}>Nama guru</label>
              <input id="rpm-guru" value={kop.guru} onChange={(e) => set("guru", e.target.value)} maxLength={80} autoComplete="name" placeholder="Nama dan gelar" className={`${inputCls} !text-[15px]`} />
            </div>
            <div className="flex flex-col gap-1 pt-3.5 pb-3">
              <label htmlFor="rpm-nip" className={labelCls}>NIP <span className="font-normal text-muted">opsional</span></label>
              <input id="rpm-nip" value={kop.nip} onChange={(e) => set("nip", e.target.value.replace(/[^\d ]/g, ""))} inputMode="numeric" maxLength={30} placeholder="18 digit" className={`${inputCls} !text-[15px]`} />
            </div>
          </div>
          {ttd.includes("kepsek") && (
            <div className="flex flex-col gap-1 border-b border-line pt-3.5 pb-3">
              <label htmlFor="rpm-kepsek" className={labelCls}>Kepala sekolah <span className="font-normal text-muted">untuk tanda tangan</span></label>
              <input id="rpm-kepsek" value={kop.kepsek} onChange={(e) => set("kepsek", e.target.value)} maxLength={80} placeholder="Nama dan gelar (boleh dikosongkan)" className={inputCls} />
            </div>
          )}
          <PilihTtd ttd={ttd} onChange={setTtd} />
          {error && <p role="alert" className="mt-3 flex gap-2 text-sm text-redpen-text"><span className="font-mono font-semibold">!</span>{error}</p>}
          <div className="fixed inset-x-0 bottom-0 z-10 flex flex-col gap-2 border-t-[1.5px] border-ink bg-paper px-5 pt-3 pb-5 lg:static lg:mt-4 lg:border-t-0 lg:bg-transparent lg:p-0">
            <button type="submit" disabled={busy !== null} aria-busy={busy === "docx"} className="flex h-[54px] cursor-pointer items-center justify-between bg-pen px-[18px] text-[19px] font-extrabold font-stretch-[75%] tracking-[0.3px] text-white uppercase hover:bg-pen-dark disabled:cursor-wait disabled:opacity-70">
              <span className="whitespace-nowrap">{busy === "docx" ? "Menyiapkan…" : "Unduh Word"}</span>
              <span className="font-mono text-xs font-medium tracking-normal text-[#d9e0fa] normal-case">.docx</span>
            </button>
            <button
              type="button"
              onClick={() => void unduh("pdf")}
              disabled={busy !== null || !fitur.bolehPdf}
              aria-busy={busy === "pdf"}
              className="flex h-[46px] cursor-pointer items-center justify-between border-[1.5px] border-ink bg-paper px-[18px] text-base font-extrabold font-stretch-[75%] tracking-[0.3px] text-ink uppercase hover:bg-pen-tint disabled:cursor-not-allowed disabled:opacity-70"
            >
              <span className="whitespace-nowrap">{busy === "pdf" ? "Menyiapkan…" : "Unduh PDF"}</span>
              <span className="font-mono text-xs font-medium tracking-normal whitespace-nowrap text-muted normal-case">
                {!fitur.bolehPdf ? `paket ${hak?.naikKe.pdf ?? "berbayar"}` : ".pdf"}
              </span>
            </button>
            <span className="text-[12.5px] leading-snug text-muted">Catatan dan peringatan AI hanya tampil di layar, tidak ikut dicetak. Word bisa Anda sunting lagi, PDF siap cetak.</span>
          </div>
        </form>
      </div>
    </div>
  );
}
