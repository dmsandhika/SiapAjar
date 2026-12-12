"use client";

import { useEffect, useState } from "react";
import { notif } from "@/lib/notif";
import { getBrowserClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/supabase/auth-store";
import { susunPaket, type ModePaket } from "@/lib/paket-ab";
import { kopSchema, type SoalInput, type SoalOutput } from "@/lib/schemas";

// Data kop hanya disimpan di browser guru (localStorage), tidak dikirim ke server.
const STORAGE_KEY = "siapajar:kop:v1";

type KopForm = { sekolah: string; guru: string; nip: string; kepsek: string };
const KOSONG: KopForm = { sekolah: "", guru: "", nip: "", kepsek: "" };

function muatKop(): KopForm {
  if (typeof window === "undefined") return KOSONG;
  try {
    const j = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (!j || typeof j !== "object") return KOSONG;
    const s = (v: unknown) => (typeof v === "string" ? v : "");
    return { sekolah: s(j.sekolah), guru: s(j.guru), nip: s(j.nip), kepsek: s(j.kepsek) };
  } catch {
    return KOSONG;
  }
}

type Format = "docx" | "pdf";
const NAMA_FORMAT: Record<Format, string> = { docx: "Word", pdf: "PDF" };

const labelCls = "font-mono text-[11.5px] font-semibold tracking-[0.5px] uppercase";
const inputCls =
  "h-10 w-full min-w-0 border-0 bg-transparent p-0 text-[17px] font-semibold text-ink outline-none placeholder:font-normal placeholder:text-bubble focus-visible:bg-pen-tint";
const ROMAWI = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export function SoalUnduh({
  input,
  hasil,
  onBack,
}: {
  input: SoalInput;
  hasil: SoalOutput;
  onBack: () => void;
}) {
  // Panel ini hanya dirender di klien setelah guru menekan "Lanjut ke unduh".
  const [kop, setKop] = useState<KopForm>(muatKop);
  const auth = useAuth();
  const userId = auth.status === "in" ? auth.user.id : null;
  const [simpan, setSimpan] = useState(true);
  const [paket, setPaket] = useState<ModePaket>("satu");
  const [busy, setBusy] = useState<Format | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Sudah masuk: kop dari akun mengisi form (hanya jika guru belum mengetik sekolah).
  useEffect(() => {
    const supabase = getBrowserClient();
    if (!userId || !supabase) return;
    let batal = false;
    void supabase
      .from("profiles")
      .select("sekolah, guru, nip, kepsek")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (batal || !data) return;
        setKop((p) => (p.sekolah.trim() ? p : { ...KOSONG, ...data }));
      });
    return () => {
      batal = true;
    };
  }, [userId]);

  const set = (k: keyof KopForm, v: string) => {
    setKop((p) => ({ ...p, [k]: v }));
    setError(null); // pesan lama tidak relevan lagi setelah guru mengetik
  };

  async function unduh(format: Format) {
    setError(null);
    const parsed = kopSchema.safeParse(kop);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Data kop belum lengkap.");
      return;
    }
    setBusy(format);
    try {
      // Library dokumen baru dimuat saat dibutuhkan agar halaman awal tetap ringan.
      const data = { kop: parsed.data, input, hasil, paket };
      if (format === "pdf") {
        const { downloadSoalPdf } = await import("@/lib/pdf/soal-pdf");
        await downloadSoalPdf(data);
      } else {
        const { downloadSoalDocx } = await import("@/lib/docx/soal-docx");
        await downloadSoalDocx(data);
      }
      let akunTersimpan: boolean | null = null; // null = tidak mencoba menyimpan ke akun
      try {
        if (simpan) localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed.data));
        else localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* penyimpanan penuh / diblokir: abaikan, unduhan sudah berhasil */
      }
      // Sudah masuk: simpan juga ke akun (gagal pun tidak mengganggu unduhan).
      const supabase = getBrowserClient();
      if (simpan && userId && supabase) {
        try {
          const { error } = await supabase
            .from("profiles")
            .upsert({ id: userId, ...parsed.data, updated_at: new Date().toISOString() });
          akunTersimpan = !error;
        } catch {
          akunTersimpan = false;
        }
      }
      notif.sukses(
        akunTersimpan === true
          ? `File ${NAMA_FORMAT[format]} sudah diunduh dan kop disimpan di akun Anda.`
          : `File ${NAMA_FORMAT[format]} sudah diunduh.`,
      );
      if (akunTersimpan === false) notif.info("Kop belum tersimpan di akun. Coba unduh lagi nanti.");
    } catch {
      setError(`Gagal membuat dokumen ${NAMA_FORMAT[format]}. Coba lagi.`);
      notif.galat(`Gagal membuat dokumen ${NAMA_FORMAT[format]}. Coba lagi.`);
    } finally {
      setBusy(null);
    }
  }

  const kelasRomawi = ROMAWI[Number(input.kelas)] ?? input.kelas;
  const [s1, s2] = hasil.soal;
  const catatanAb = paket === "ab" ? susunPaket(hasil, "ab").catatan : [];

  return (
    <div className="flex flex-1 flex-col lg:items-center lg:px-8 lg:py-10">
      <div className="flex w-full flex-1 flex-col bg-paper lg:max-w-[520px] lg:flex-none lg:border-[1.5px] lg:border-ink">
        <div className="hidden items-center justify-between border-b-[1.5px] border-ink px-5 py-3 lg:flex">
          <h2 className="text-[22px] font-black font-stretch-[70%] uppercase">Kop dan unduh</h2>
          <button
            type="button"
            onClick={onBack}
            className="cursor-pointer text-sm font-semibold text-pen hover:text-pen-dark"
          >
            ← Kembali ke pratinjau
          </button>
        </div>

        {/* Mini pratinjau halaman pertama, ikut berubah saat kop diisi */}
        <div className="flex h-[148px] justify-center overflow-hidden border-b-[1.5px] border-ink bg-desk pt-[18px]">
          <div
            role="img"
            aria-label="Pratinjau halaman pertama dengan kop sekolah"
            className="h-fit w-[230px] bg-white px-4 py-3.5 font-print ring-1 ring-line"
          >
            <div className="text-center text-[8.5px] leading-tight font-bold tracking-[0.3px] uppercase">
              {kop.sekolah.trim() || "Nama sekolah"}
            </div>
            <div className="mt-0.5 text-center text-[6.5px] leading-tight text-muted uppercase">
              {hasil.judul} · {input.mapel} · Kelas {kelasRomawi}
            </div>
            <div className="mt-1.5 mb-2 h-0.5 border-t-2 border-b-[0.8px] border-ink" />
            <div className="text-[6.5px] leading-normal">1. {s1?.pertanyaan}</div>
            {s2 && <div className="mt-1.5 text-[6.5px] leading-normal">2. {s2.pertanyaan}</div>}
          </div>
        </div>

        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void unduh("docx");
          }}
          className="flex flex-col px-5 pb-52 lg:pb-5"
        >
          <div className="flex flex-col gap-1 border-b border-line pt-3.5 pb-3">
            <label htmlFor="sekolah" className={labelCls}>Nama sekolah</label>
            <input
              id="sekolah"
              value={kop.sekolah}
              onChange={(e) => set("sekolah", e.target.value)}
              maxLength={100}
              autoComplete="organization"
              placeholder="Contoh: SMP Negeri 2 Sleman"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-2 border-b border-line">
            <div className="flex flex-col gap-1 border-r border-line pt-3.5 pr-3 pb-3">
              <label htmlFor="guru" className={labelCls}>Guru</label>
              <input
                id="guru"
                value={kop.guru}
                onChange={(e) => set("guru", e.target.value)}
                maxLength={80}
                autoComplete="name"
                placeholder="Nama dan gelar"
                className={`${inputCls} !text-[15px]`}
              />
            </div>
            <div className="flex flex-col gap-1 pt-3.5 pb-3 pl-3">
              <label htmlFor="nip" className={labelCls}>
                NIP <span className="font-normal text-muted">opsional</span>
              </label>
              <input
                id="nip"
                value={kop.nip}
                onChange={(e) => set("nip", e.target.value.replace(/[^\d ]/g, ""))}
                inputMode="numeric"
                maxLength={30}
                placeholder="18 digit"
                className={`${inputCls} !text-[15px]`}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1 border-b border-line pt-3.5 pb-3">
            <label htmlFor="kepsek" className={labelCls}>
              Kepala sekolah <span className="font-normal text-muted">untuk tanda tangan</span>
            </label>
            <input
              id="kepsek"
              value={kop.kepsek}
              onChange={(e) => set("kepsek", e.target.value)}
              maxLength={80}
              placeholder="Nama dan gelar (boleh dikosongkan)"
              className={inputCls}
            />
          </div>

          <fieldset className="border-b border-line pt-3.5 pb-3">
            <legend className={`${labelCls} mb-2 p-0`}>Paket soal</legend>
            <div className="grid grid-cols-2 border-[1.5px] border-ink">
              {(
                [
                  ["satu", "Satu paket"],
                  ["ab", "Paket A dan B"],
                ] as const
              ).map(([nilai, teks]) => (
                <label
                  key={nilai}
                  className="flex h-11 cursor-pointer items-center justify-center text-[15px] font-bold has-checked:bg-ink has-checked:text-white has-focus-visible:outline-2 has-focus-visible:-outline-offset-4 has-focus-visible:outline-pen [&:not(:first-child)]:border-l-[1.5px] [&:not(:first-child)]:border-ink"
                >
                  <input
                    type="radio"
                    name="paket"
                    value={nilai}
                    checked={paket === nilai}
                    onChange={() => setPaket(nilai)}
                    className="sr-only"
                  />
                  {teks}
                </label>
              ))}
            </div>
            <p className="mt-2 text-[12.5px] leading-snug text-muted">
              {paket === "ab"
                ? "Paket B berisi soal yang sama dengan urutan soal dan pilihan jawaban diacak, lengkap dengan kunci dan kisi-kisinya sendiri. Soal tidak dibuat ulang, jadi tidak memakai jatah."
                : "Satu dokumen: soal, kunci jawaban, dan kisi-kisi."}
            </p>
            {catatanAb.map((c) => (
              <p key={c} className="mt-1 text-[12.5px] leading-snug text-ink-soft">
                {c}
              </p>
            ))}
          </fieldset>

          <label className="flex min-h-[52px] cursor-pointer items-center gap-3 text-[14.5px]">
            <input
              type="checkbox"
              checked={simpan}
              onChange={(e) => setSimpan(e.target.checked)}
              className="size-[22px] shrink-0 appearance-none border-[1.8px] border-bubble checked:border-pen checked:bg-pen focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pen"
            />
            Simpan untuk dokumen berikutnya
          </label>
          <p className="text-[12.5px] leading-snug text-muted">
            {userId
              ? "Disimpan di akun Anda dan di browser ini."
              : "Disimpan hanya di browser ini, tidak dikirim ke server kami."}
          </p>

          {error && (
            <p role="alert" className="mt-3 flex gap-2 text-sm text-redpen-text">
              <span className="font-mono font-semibold">!</span>
              {error}
            </p>
          )}

          <div className="fixed inset-x-0 bottom-0 z-10 flex flex-col gap-2 border-t-[1.5px] border-ink bg-paper px-5 pt-3 pb-5 lg:static lg:mt-4 lg:border-t-0 lg:bg-transparent lg:p-0">
            <button
              type="submit"
              disabled={busy !== null}
              aria-busy={busy === "docx"}
              className="flex h-[54px] cursor-pointer items-center justify-between bg-pen px-[18px] text-[19px] font-extrabold font-stretch-[75%] tracking-[0.3px] text-white uppercase hover:bg-pen-dark disabled:cursor-wait disabled:opacity-70 lg:h-[52px] lg:text-lg"
            >
              <span className="whitespace-nowrap">{busy === "docx" ? "Menyiapkan…" : "Unduh Word"}</span>
              <span className="font-mono text-xs font-medium tracking-normal whitespace-nowrap text-[#d9e0fa] normal-case">
                {paket === "ab" ? ".docx · paket A dan B" : ".docx · 3 bagian"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => void unduh("pdf")}
              disabled={busy !== null}
              aria-busy={busy === "pdf"}
              className="flex h-[46px] cursor-pointer items-center justify-between border-[1.5px] border-ink bg-paper px-[18px] text-base font-extrabold font-stretch-[75%] tracking-[0.3px] text-ink uppercase hover:bg-pen-tint disabled:cursor-wait disabled:opacity-70"
            >
              <span className="whitespace-nowrap">{busy === "pdf" ? "Menyiapkan…" : "Unduh PDF"}</span>
              <span className="font-mono text-xs font-medium tracking-normal whitespace-nowrap text-muted normal-case">
                {paket === "ab" ? ".pdf · paket A dan B" : ".pdf"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
