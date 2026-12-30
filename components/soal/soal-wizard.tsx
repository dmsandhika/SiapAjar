"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MAPEL_LAIN, MAPEL_PER_JENJANG, WAKTU_DEFAULT, WAKTU_MIN } from "@/lib/data/mapel";
import { useHak } from "@/lib/hak-client";
import { notif } from "@/lib/notif";
import { perbaruiRiwayat } from "@/lib/riwayat-client";
import { DASAR_MAKS, NAMA_VARIAN, soalInputSchema, type SoalInput, type SoalItem, type SoalOutput, type VarianSoal } from "@/lib/schemas";
import { perkiraanDetik } from "@/lib/soal-plan";
import { simpanMapel } from "./mapel-tersimpan";
import { INITIAL_FORM, SoalForm, type FormState } from "./soal-form";
import { SoalPreview, type LoadingInfo } from "./soal-preview";
import { SoalUnduh } from "./soal-unduh";

type Step = 1 | 2 | 3;

/** Soal yang dibuka dari riwayat: langsung tampil di pratinjau, form terisi seperti saat dibuat. */
export type SoalAwal = { id: string; input: SoalInput; hasil: SoalOutput };

function formDariInput(i: SoalInput): FormState {
  const mapelDaftar = MAPEL_PER_JENJANG[i.jenjang].includes(i.mapel);
  return {
    jenjang: i.jenjang,
    kelas: i.kelas,
    mapel: mapelDaftar ? i.mapel : MAPEL_LAIN,
    mapelLain: mapelDaftar ? "" : i.mapel,
    topik: i.topik,
    catatan: i.catatan,
    komposisi: { ...i.komposisi },
    hotsPersen: i.hotsPersen,
    waktu: String(i.waktu),
    varian: i.varian,
    dasar: i.dasar,
  };
}

/** Skala jumlah soal dan waktu untuk set turunan: lebih ringkas dari ujian asal. */
const SKALA_VARIAN: Record<VarianSoal, number> = { remedial: 0.6, pengayaan: 0.5 };
const HOTS_VARIAN: Record<VarianSoal, 0 | 50> = { remedial: 0, pengayaan: 50 };

/**
 * HP: tiga langkah (form → pratinjau → kop dan unduh). Desktop (≥ lg): form di
 * kiri, panel kanan berganti antara pratinjau dan kop/unduh, memenuhi layar.
 */
export function SoalWizard({ awal }: { awal?: SoalAwal }) {
  const [form, setForm] = useState<FormState>(() => (awal ? formDariInput(awal.input) : INITIAL_FORM));
  const [result, setResult] = useState<SoalOutput | null>(awal?.hasil ?? null);
  // Input yang dipakai untuk `result` (form bisa berubah setelah hasil keluar).
  const [usedInput, setUsedInput] = useState<SoalInput | null>(awal?.input ?? null);
  // Baris di Riwayat untuk hasil ini (null untuk tamu atau bila gagal tersimpan).
  const [riwayatId, setRiwayatId] = useState<string | null>(awal?.id ?? null);
  // Penyimpanan perubahan diurutkan agar edit beruntun tidak saling menimpa.
  const antrianSimpan = useRef<Promise<unknown>>(Promise.resolve());
  // Naik tiap dokumen baru, supaya keadaan pratinjau (tab, urungkan) tidak terbawa ke dokumen lain.
  const [generasi, setGenerasi] = useState(0);
  const [step, setStep] = useState<Step>(awal ? 2 : 1);
  const [loading, setLoading] = useState(false);
  const [loadingInfo, setLoadingInfo] = useState<LoadingInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const hak = useHak();

  // HP: tiap pindah langkah (atau hasil selesai dimuat) tampil dari atas, bukan dari posisi gulir langkah sebelumnya.
  useEffect(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) return;
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step, loading]);

  async function submit() {
    setError(null);
    const parsed = soalInputSchema.safeParse({
      ...form,
      mapel: form.mapel === MAPEL_LAIN ? form.mapelLain : form.mapel,
      waktu: Number(form.waktu) || WAKTU_DEFAULT,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Isian form belum lengkap.");
      return;
    }
    const input = parsed.data;
    // Server menegakkan batas yang sama; di sini hanya supaya guru tahu sebelum menunggu.
    if (hak && input.jumlah > hak.maksSoal) {
      setError(`${hak.paketNama ? `Paket ${hak.paketNama}` : "Akun Anda"} maksimal ${hak.maksSoal} soal per dokumen.${hak.naikKe.soal ? ` Naik ke paket ${hak.naikKe.soal} untuk lebih banyak.` : ""}`);
      return;
    }

    setLoading(true);
    setLoadingInfo({
      judul: input.topik,
      meta: `${input.mapel} · ${input.jenjang} ${input.kelas} · ${input.jumlah} soal`,
      topik: input.topik,
      total: input.jumlah,
      // Perkiraan kasar untuk animasi (±0,9 dtk per soal di Gemini Flash).
      etaSec: perkiraanDetik(input.jumlah),
    });
    setStep(2); // HP: langsung tampilkan animasi memuat
    try {
      const res = await fetch("/api/soal", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(60_000),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        const pesan = json?.error ?? "Gagal membuat soal. Coba lagi.";
        setError(pesan);
        notif.galat(pesan);
        setStep(1);
        return;
      }
      setResult(json.data as SoalOutput);
      setRiwayatId(typeof json.id === "string" ? json.id : null);
      setGenerasi((g) => g + 1);
      setUsedInput(input);
      if (form.mapel === MAPEL_LAIN) simpanMapel(input.mapel);
      notif.sukses(
        json.tersimpan
          ? `${input.jumlah} soal siap dan tersimpan di Riwayat. Periksa dulu sebelum dipakai di kelas.`
          : `${input.jumlah} soal siap. Periksa dulu sebelum dipakai di kelas.`,
      );
    } catch {
      setError("Koneksi bermasalah atau terlalu lama. Coba lagi.");
      notif.galat("Koneksi bermasalah atau terlalu lama. Coba lagi.");
      setStep(1);
    } finally {
      setLoading(false);
      setLoadingInfo(null);
    }
  }

  /** Minta AI membuat ulang satu soal. Gagal = pesan ke guru dan null. */
  async function gantiSoal(s: SoalItem, arahan: string): Promise<SoalItem | null> {
    if (!usedInput || !result) return null;
    try {
      const res = await fetch("/api/soal/ganti", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          input: usedInput,
          jenis: s.jenis,
          level: s.level,
          hindari: result.soal.filter((x) => x.nomor !== s.nomor).map((x) => x.pertanyaan),
          arahan,
        }),
        signal: AbortSignal.timeout(60_000),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        notif.galat(json?.error ?? "Gagal mengganti soal. Coba lagi.");
        return null;
      }
      return { ...(json.soal as SoalItem), nomor: s.nomor };
    } catch {
      notif.galat("Koneksi bermasalah atau terlalu lama. Coba lagi.");
      return null;
    }
  }

  /** Terapkan soal baru (hasil edit atau ganti) ke dokumen dan ke Riwayat. */
  function ubahSoal(baru: SoalItem) {
    if (!result) return;
    const hasil: SoalOutput = { ...result, soal: result.soal.map((x) => (x.nomor === baru.nomor ? baru : x)) };
    setResult(hasil);
    if (!riwayatId) return;
    const id = riwayatId;
    antrianSimpan.current = antrianSimpan.current.then(async () => {
      if (!(await perbaruiRiwayat(id, hasil))) {
        notif.galat("Perubahan belum tersimpan di Riwayat. File yang Anda unduh tetap memakai versi terbaru.");
      }
    });
  }

  /** Isi form dengan soal remedial/pengayaan turunan dari dokumen yang sedang tampil; guru memeriksa lalu menekan tombol buat. */
  function turunkan(varian: VarianSoal) {
    if (!usedInput || !result) return;
    const skala = SKALA_VARIAN[varian];
    const kecil = (n: number) => (n > 0 ? Math.max(1, Math.round(n * skala)) : 0);
    const dasar = [...new Set(result.soal.map((s) => s.indikator.replace(/\s+/g, " ").trim().slice(0, 200)))].slice(0, DASAR_MAKS);
    setForm({
      ...formDariInput(usedInput),
      komposisi: { pilihan_ganda: kecil(usedInput.komposisi.pilihan_ganda), isian: kecil(usedInput.komposisi.isian), esai: kecil(usedInput.komposisi.esai) },
      hotsPersen: HOTS_VARIAN[varian],
      waktu: String(Math.max(WAKTU_MIN, Math.round((usedInput.waktu * skala) / 5) * 5)),
      varian,
      dasar,
    });
    setError(null);
    setStep(1);
    notif.info(`Form diisi untuk soal ${NAMA_VARIAN[varian].toLowerCase()}. Periksa jumlahnya, lalu tekan tombol buat.`);
  }

  const meta = usedInput
    ? `${usedInput.mapel} · ${usedInput.jenjang} ${usedInput.kelas} · ${usedInput.jumlah} soal · HOTS ${usedInput.hotsPersen}%${usedInput.varian ? ` · ${NAMA_VARIAN[usedInput.varian]}` : ""}`
    : "";

  const judulHp =
    step === 1
      ? "Buat soal ujian"
      : loading
        ? "Membuat soal…"
        : step === 3
          ? "Kop dan unduh"
          : (result?.judul ?? "Pratinjau");

  const back = () => setStep((s) => (s === 3 ? 2 : 1));

  return (
    <main className="flex flex-1 flex-col">
      {/* Header HP */}
      <header className="flex items-center border-b-[1.5px] border-ink py-1.5 pr-3 pl-1.5 lg:hidden">
        {step === 1 ? (
          <Link
            href="/beranda"
            aria-label="Kembali ke beranda"
            className="flex size-11 items-center justify-center text-xl text-ink hover:bg-desk hover:text-ink"
          >
            ←
          </Link>
        ) : (
          <button
            type="button"
            aria-label={step === 3 ? "Kembali ke pratinjau" : "Kembali ke form"}
            onClick={back}
            className="flex size-11 cursor-pointer items-center justify-center text-xl hover:bg-desk"
          >
            ←
          </button>
        )}
        <h1 className="flex-1 truncate text-xl font-extrabold font-stretch-[75%] uppercase">
          {judulHp}
        </h1>
        <span className="font-mono text-xs font-semibold text-muted">{step}/3</span>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        <section
          aria-label="Form soal"
          className={`${step === 1 ? "block" : "hidden"} lg:block lg:w-[420px] lg:shrink-0 lg:border-r-[1.5px] lg:border-ink`}
        >
          <h1 className="hidden border-b-[1.5px] border-ink px-7 pt-[22px] pb-[18px] text-[28px] font-black font-stretch-[70%] uppercase lg:block">
            Buat soal ujian
          </h1>
          <SoalForm
            value={form}
            onChange={(f) => {
              setForm(f);
              setError(null); // pesan lama tidak relevan lagi setelah guru mengubah isian
            }}
            onSubmit={submit}
            loading={loading}
            error={error}
            hasResult={result !== null}
            hak={hak}
            onBatalVarian={() => setForm((f) => ({ ...f, varian: undefined, dasar: undefined }))}
          />
        </section>

        <section
          aria-label={step === 3 ? "Kop dan unduh" : "Pratinjau dokumen"}
          className={`${step >= 2 ? "flex" : "hidden"} min-w-0 flex-1 flex-col lg:flex lg:bg-desk`}
        >
          {step === 3 && result && usedInput && !loading ? (
            <SoalUnduh input={usedInput} hasil={result} onBack={() => setStep(2)} />
          ) : (
            <SoalPreview
              key={generasi}
              result={result}
              meta={meta}
              loading={loadingInfo}
              onNext={() => setStep(3)}
              onGanti={gantiSoal}
              onUbah={ubahSoal}
              onTurunkan={turunkan}
            />
          )}
        </section>
      </div>
    </main>
  );
}
