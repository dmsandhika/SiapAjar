"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MAPEL_LAIN } from "@/lib/data/mapel";
import { useHak } from "@/lib/hak-client";
import { notif } from "@/lib/notif";
import { rpmInputSchema, type RpmDokumen, type RpmInput } from "@/lib/rpm/schemas";
import { formRpmAwal, RpmForm, type FormRpm } from "./rpm-form";
import { RpmLoading, RpmPreview } from "./rpm-preview";
import { RpmTerkunci } from "./rpm-terkunci";
import { RpmUnduh } from "./rpm-unduh";

type Step = 1 | 2 | 3;
// Hasil terakhir disimpan sementara di tab ini: muat ulang halaman tidak menghanguskan RPM yang sudah dibuat.
const KUNCI_SEMENTARA = "siapajar:rpm:terakhir";

function bacaSementara(): { input: RpmInput; hasil: RpmDokumen } | null {
  try {
    const mentah = sessionStorage.getItem(KUNCI_SEMENTARA);
    if (!mentah) return null;
    const j = JSON.parse(mentah) as { input?: unknown; hasil?: RpmDokumen };
    const input = rpmInputSchema.safeParse(j.input);
    if (!input.success || !j.hasil || !Array.isArray(j.hasil.pertemuan)) return null;
    return { input: input.data, hasil: j.hasil };
  } catch {
    return null;
  }
}

export function RpmWizard() {
  const hak = useHak();
  const [form, setForm] = useState<FormRpm>(() => formRpmAwal());
  const [hasil, setHasil] = useState<RpmDokumen | null>(null);
  const [dipakai, setDipakai] = useState<RpmInput | null>(null);
  // Permintaan yang sedang diproses: dipisah dari `dipakai` (hasil terakhir) supaya info layar memuat tidak salah.
  const [sedang, setSedang] = useState<RpmInput | null>(null);
  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Pulihkan hasil sementara (di callback, bukan langsung di efek).
  useEffect(() => {
    void Promise.resolve().then(() => {
      const s = bacaSementara();
      if (!s) return;
      setHasil(s.hasil);
      setDipakai(s.input);
      setStep(2);
    });
  }, []);

  useEffect(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) return;
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step, loading]);

  async function submit() {
    setError(null);
    const parsed = rpmInputSchema.safeParse({
      jenjang: form.jenjang,
      kelas: form.kelas,
      mapel: form.mapel === MAPEL_LAIN ? form.mapelLain : form.mapel,
      topik: form.topik,
      semester: form.semester,
      tahunAjaran: form.tahunAjaran,
      jumlahPertemuan: form.jumlahPertemuan,
      jpPerPertemuan: form.jpPerPertemuan,
      menitPerJp: Number(form.menitPerJp) || 0,
      capaianPembelajaran: form.cp,
      kondisiMurid: form.kondisiMurid,
      sarana: form.sarana,
      model: form.model,
      dimensi: form.dimensi,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Isian form belum lengkap.");
      return;
    }
    const input = parsed.data;
    setSedang(input);
    setLoading(true);
    setStep(2);
    try {
      const res = await fetch("/api/rpm", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(65_000),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: RpmDokumen; error?: string } | null;
      if (!res.ok || !json?.ok || !json.data) {
        setError(json?.error ?? "Gagal membuat RPM. Coba lagi.");
        setStep(1);
        return;
      }
      setHasil(json.data);
      setDipakai(input);
      try {
        sessionStorage.setItem(KUNCI_SEMENTARA, JSON.stringify({ input, hasil: json.data }));
      } catch {}
      if (json.data.peringatan.length > 0) notif.info("RPM sudah jadi. Ada beberapa hal yang perlu Anda periksa.");
    } catch (e) {
      const habis = e instanceof DOMException && (e.name === "TimeoutError" || e.name === "AbortError");
      setError(habis ? "Pembuatan RPM terlalu lama. Coba lagi, atau kurangi jumlah pertemuan." : "Tidak bisa terhubung ke server. Periksa koneksi Anda.");
      setStep(1);
    } finally {
      setLoading(false);
    }
  }

  const ringkas = (i: RpmInput | null) => (i ? `${i.mapel} · ${i.jenjang} ${i.kelas} · ${i.jumlahPertemuan} pertemuan` : "");
  const meta = ringkas(dipakai);
  const judulHp = step === 1 ? "Buat RPM" : loading ? "Menyusun RPM…" : step === 3 ? "Kop dan unduh" : "Pratinjau RPM";
  const back = () => setStep((s) => (s === 3 ? 2 : 1));

  if (hak && hak.penagihanAktif && !hak.bolehRpm) return <RpmTerkunci paketNama={hak.paketNama} naikKe={hak.naikKe.rpm} />;

  return (
    <main className="flex flex-1 flex-col">
      <header className="flex items-center border-b-[1.5px] border-ink py-1.5 pr-3 pl-1.5 lg:hidden">
        {step === 1 ? (
          <Link href="/beranda" aria-label="Kembali ke beranda" className="flex size-11 items-center justify-center text-xl text-ink hover:bg-desk hover:text-ink">←</Link>
        ) : (
          <button type="button" aria-label={step === 3 ? "Kembali ke pratinjau" : "Kembali ke form"} onClick={back} className="flex size-11 cursor-pointer items-center justify-center text-xl hover:bg-desk">←</button>
        )}
        <h1 className="flex-1 truncate text-xl font-extrabold font-stretch-[75%] uppercase">{judulHp}</h1>
        <span className="font-mono text-xs font-semibold text-muted">{step}/3</span>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        <section aria-label="Form RPM" className={`${step === 1 ? "block" : "hidden"} lg:block lg:w-[420px] lg:shrink-0 lg:border-r-[1.5px] lg:border-ink`}>
          <h1 className="hidden border-b-[1.5px] border-ink px-7 pt-[22px] pb-[18px] text-[28px] font-black font-stretch-[70%] uppercase lg:block">Buat RPM</h1>
          <RpmForm value={form} onChange={(f) => { setForm(f); setError(null); }} onSubmit={submit} loading={loading} error={error} hasResult={hasil !== null} />
        </section>

        <section aria-label={step === 3 ? "Kop dan unduh" : "Pratinjau RPM"} className={`${step >= 2 ? "flex" : "hidden"} min-w-0 flex-1 flex-col lg:flex lg:bg-desk`}>
          {loading ? (
            <RpmLoading info={ringkas(sedang) || "Biasanya 20 sampai 40 detik"} />
          ) : step === 3 && hasil ? (
            <RpmUnduh hasil={hasil} onBack={() => setStep(2)} />
          ) : hasil ? (
            <RpmPreview hasil={hasil} meta={meta} onNext={() => setStep(3)} />
          ) : (
            <p className="hidden px-8 py-10 text-sm text-muted lg:block">Isi form di kiri, lalu pratinjau RPM tampil di sini.</p>
          )}
        </section>
      </div>
    </main>
  );
}
