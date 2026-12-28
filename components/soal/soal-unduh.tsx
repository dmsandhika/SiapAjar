"use client";

import { useEffect, useRef, useState } from "react";
import { hapusKop, muatDaftar, muatLokal, simpanKop, type Kop, type KopTersimpan } from "@/lib/kop-tersimpan";
import { konfirmasi, notif } from "@/lib/notif";
import { HAK_BETA } from "@/lib/hak-schemas";
import { useHak } from "@/lib/hak-client";
import { getBrowserClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/supabase/auth-store";
import { susunPaket, type ModePaket } from "@/lib/paket-ab";
import { kopSchema, type SoalInput, type SoalOutput } from "@/lib/schemas";
import { romawiKelas } from "@/lib/soal-dokumen-umum";
import { JENIS_TTD, muatTtd, NAMA_TTD, simpanTtd, type JenisTtd } from "@/lib/tanda-tangan";

const KOSONG: Kop = { sekolah: "", guru: "", nip: "", kepsek: "" };
const dariProfil = ({ sekolah, guru, nip, kepsek }: Kop): Kop => ({ sekolah, guru, nip, kepsek });

type Format = "docx" | "pdf";
const NAMA_FORMAT: Record<Format, string> = { docx: "Word", pdf: "PDF" };

const labelCls = "font-mono text-[11.5px] font-semibold tracking-[0.5px] uppercase";
const inputCls =
  "h-10 w-full min-w-0 border-0 bg-transparent p-0 text-[17px] font-semibold text-ink outline-none placeholder:font-normal placeholder:text-bubble focus-visible:bg-pen-tint";
const selectCls =
  "h-10 w-full min-w-0 appearance-none rounded-none border-0 bg-transparent p-0 pr-7 text-[16px] font-semibold text-ink outline-none focus-visible:bg-pen-tint";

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
  const auth = useAuth();
  // Fitur menurut paket; selama belum termuat (atau penagihan mati) semuanya terbuka.
  const hak = useHak();
  const fitur = hak ?? HAK_BETA;
  const maksKop = fitur.maksKop;
  const userId = auth.status === "in" ? auth.user.id : null;
  // Dibaca sekali: id profil hasil migrasi dari format lama dibuat acak, jadi tidak boleh dibaca berulang.
  const [awal] = useState(muatLokal);
  const [daftar, setDaftar] = useState<KopTersimpan[]>(awal);
  const [dariAkun, setDariAkun] = useState(false);
  const [aktifId, setAktifId] = useState<string | null>(awal[0]?.id ?? null);
  const [kop, setKop] = useState<Kop>(awal[0] ? dariProfil(awal[0]) : KOSONG);
  const [simpan, setSimpan] = useState(true);
  const [paket, setPaket] = useState<ModePaket>("satu");
  // Kolom tanda tangan/nilai: pilihan terakhir diingat di browser ini.
  const [ttd, setTtd] = useState<JenisTtd[]>(muatTtd);
  const [busy, setBusy] = useState<Format | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Sudah diubah guru (memilih profil atau mengetik): daftar dari akun tidak menimpa isian.
  const disentuh = useRef(false);

  // Sudah masuk: profil kop dari akun menggantikan daftar di browser ini.
  useEffect(() => {
    if (!userId) return;
    let batal = false;
    void muatDaftar(getBrowserClient(), userId).then((h) => {
      if (batal) return;
      setDaftar(h.daftar);
      setDariAkun(h.dariAkun);
      if (!disentuh.current) {
        const awal = h.daftar[0];
        setAktifId(awal?.id ?? null);
        setKop(awal ? dariProfil(awal) : KOSONG);
      }
    });
    return () => {
      batal = true;
    };
  }, [userId]);

  const pilihProfil = (id: string) => {
    disentuh.current = true;
    setError(null);
    const p = daftar.find((k) => k.id === id);
    setAktifId(p ? p.id : null);
    setKop(p ? dariProfil(p) : KOSONG);
  };

  async function hapusProfil() {
    const p = daftar.find((k) => k.id === aktifId);
    if (!p) return;
    const ya = await konfirmasi({
      judul: "Hapus profil kop ini?",
      isi: `${p.sekolah} (${p.guru}) akan dihapus dari daftar profil Anda. Dokumen yang sudah diunduh tidak terpengaruh.`,
      ya: "Ya, hapus",
      bahaya: true,
    });
    if (!ya) return;
    const h = await hapusKop(getBrowserClient(), userId, p.id, daftar, dariAkun);
    if (!h.ok) {
      notif.galat(h.galat);
      return;
    }
    setDaftar(h.daftar);
    disentuh.current = true;
    const lanjut = h.daftar[0];
    setAktifId(lanjut?.id ?? null);
    setKop(lanjut ? dariProfil(lanjut) : KOSONG);
    notif.sukses("Profil kop dihapus.");
  }

  const set = (k: keyof Kop, v: string) => {
    disentuh.current = true;
    setKop((p) => ({ ...p, [k]: v }));
    setError(null); // pesan lama tidak relevan lagi setelah guru mengetik
  };

  const penuh = aktifId === null && daftar.length >= maksKop;
  const simpanAktif = simpan && !penuh;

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
      const data = { kop: parsed.data, input, hasil, paket, merek: fitur.footerMerek, ttd };
      if (format === "pdf") {
        const { downloadSoalPdf } = await import("@/lib/pdf/soal-pdf");
        await downloadSoalPdf(data);
      } else {
        const { downloadSoalDocx } = await import("@/lib/docx/soal-docx");
        await downloadSoalDocx(data);
      }
      simpanTtd(ttd);
      // Kop disimpan sebagai profil setelah dokumen berhasil dibuat; gagal menyimpan tidak mengganggu unduhan.
      let simpanHasil: "akun" | "browser" | "gagal" | null = null;
      if (simpanAktif) {
        const h = await simpanKop(getBrowserClient(), userId, parsed.data, aktifId, daftar, dariAkun, maksKop);
        if (h.ok) {
          setDaftar(h.daftar);
          setAktifId((cur) => cur ?? h.daftar[0]?.id ?? null);
          simpanHasil = dariAkun ? "akun" : "browser";
        } else {
          simpanHasil = "gagal";
          notif.info(h.galat);
        }
      }
      notif.sukses(
        simpanHasil === "akun"
          ? `File ${NAMA_FORMAT[format]} sudah diunduh dan profil kop disimpan di akun Anda.`
          : `File ${NAMA_FORMAT[format]} sudah diunduh.`,
      );
    } catch {
      setError(`Gagal membuat dokumen ${NAMA_FORMAT[format]}. Coba lagi.`);
      notif.galat(`Gagal membuat dokumen ${NAMA_FORMAT[format]}. Coba lagi.`);
    } finally {
      setBusy(null);
    }
  }

  const kelasRomawi = romawiKelas(input.kelas);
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
          {daftar.length > 0 && (
            <div className="flex flex-col gap-1 border-b border-line pt-3.5 pb-3">
              <label htmlFor="profil-kop" className={labelCls}>
                Profil kop <span className="font-normal text-muted">{daftar.length} tersimpan</span>
              </label>
              <div className="relative">
                <select
                  id="profil-kop"
                  value={aktifId ?? "baru"}
                  onChange={(e) => pilihProfil(e.target.value)}
                  className={selectCls}
                >
                  {daftar.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.sekolah} · {k.guru}
                    </option>
                  ))}
                  {(aktifId === null || daftar.length < maksKop) && <option value="baru">+ Profil baru</option>}
                </select>
                <span aria-hidden="true" className="pointer-events-none absolute top-2 right-1 text-lg">
                  ⌄
                </span>
              </div>
              {aktifId && (
                <button
                  type="button"
                  onClick={() => void hapusProfil()}
                  className="cursor-pointer self-start text-[13px] font-semibold text-redpen-text underline"
                >
                  Hapus profil ini
                </button>
              )}
            </div>
          )}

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

          {ttd.includes("kepsek") && (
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
          )}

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
                    onChange={(e) => setTtd((cur) => JENIS_TTD.filter((x) => (x === j ? e.target.checked : cur.includes(x))))}
                    className="sr-only"
                  />
                  {NAMA_TTD[j]}
                </label>
              ))}
            </div>
            <p className="mt-2 text-[12.5px] leading-snug text-muted">
              {ttd.length === 0
                ? "Dokumen tanpa kolom tanda tangan atau nilai."
                : `Di bawah soal, kiri ke kanan: ${ttd.map((j) => NAMA_TTD[j].toLowerCase()).join(", ")}. Kolom siswa dan orang tua dibiarkan kosong untuk diisi tangan.`}
            </p>
          </fieldset>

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
                  className={`flex h-11 items-center justify-center ${nilai === "ab" && !fitur.bolehPaketAb ? "cursor-not-allowed opacity-50" : "cursor-pointer"} text-[15px] font-bold has-checked:bg-ink has-checked:text-white has-focus-visible:outline-2 has-focus-visible:-outline-offset-4 has-focus-visible:outline-pen [&:not(:first-child)]:border-l-[1.5px] [&:not(:first-child)]:border-ink`}
                >
                  <input
                    type="radio"
                    name="paket"
                    value={nilai}
                    checked={paket === nilai}
                    disabled={nilai === "ab" && !fitur.bolehPaketAb}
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
            {!fitur.bolehPaketAb && (
              <p className="mt-1 text-[12.5px] leading-snug text-ink-soft">
                Paket A dan B tersedia di paket {hak?.naikKe.paketAb ?? "berbayar"}.
              </p>
            )}
            {catatanAb.map((c) => (
              <p key={c} className="mt-1 text-[12.5px] leading-snug text-ink-soft">
                {c}
              </p>
            ))}
          </fieldset>

          <label className="flex min-h-[52px] cursor-pointer items-center gap-3 text-[14.5px]">
            <input
              type="checkbox"
              checked={simpanAktif}
              disabled={penuh}
              onChange={(e) => setSimpan(e.target.checked)}
              className="size-[22px] shrink-0 appearance-none border-[1.8px] border-bubble checked:border-pen checked:bg-pen focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pen"
            />
            {aktifId ? "Perbarui profil ini untuk dokumen berikutnya" : "Simpan sebagai profil baru"}
          </label>
          <p className="text-[12.5px] leading-snug text-muted">
            {penuh
              ? `Batas ${maksKop} profil tercapai. Pilih dan hapus salah satu profil bila ingin menyimpan yang baru.`
              : dariAkun
                ? "Disimpan di akun Anda, bisa dipakai di perangkat lain."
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
              disabled={busy !== null || !fitur.bolehPdf}
              aria-busy={busy === "pdf"}
              className="flex h-[46px] cursor-pointer items-center justify-between border-[1.5px] disabled:cursor-not-allowed border-ink bg-paper px-[18px] text-base font-extrabold font-stretch-[75%] tracking-[0.3px] text-ink uppercase hover:bg-pen-tint disabled:cursor-wait disabled:opacity-70"
            >
              <span className="whitespace-nowrap">{busy === "pdf" ? "Menyiapkan…" : "Unduh PDF"}</span>
              <span className="font-mono text-xs font-medium tracking-normal whitespace-nowrap text-muted normal-case">
                {!fitur.bolehPdf ? `paket ${hak?.naikKe.pdf ?? "berbayar"}` : paket === "ab" ? ".pdf · paket A dan B" : ".pdf"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
