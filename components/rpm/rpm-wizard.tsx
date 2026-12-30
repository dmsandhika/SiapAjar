"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MAPEL_LAIN } from "@/lib/data/mapel";
import { useHak } from "@/lib/hak-client";
import { useAuth } from "@/lib/supabase/auth-store";
import { notif } from "@/lib/notif";
import { segarkanKuota, useKuota } from "@/lib/kuota-client";
import { bentukLkpdDokumen, type LkpdDokumen } from "@/lib/lkpd/schemas";
import { bacaLkpdTersimpan, perbaruiRiwayatRpm } from "@/lib/riwayat-client";
import { bentukRpmDokumen, rpmInputSchema, type RpmDokumen, type RpmInput } from "@/lib/rpm/schemas";
import { LkpdPanel } from "@/components/lkpd/lkpd-panel";
import { formDariInput, formRpmAwal, RpmForm, type FormRpm } from "./rpm-form";
import { RpmLoading, RpmPreview } from "./rpm-preview";
import { RpmTerkunci } from "./rpm-terkunci";
import { RpmUnduh } from "./rpm-unduh";

type Step = 1 | 2 | 3 | 4;
// Hasil terakhir disimpan sementara di tab ini: muat ulang halaman tidak menghanguskan RPM yang sudah dibuat.
const KUNCI_SEMENTARA = "siapajar:rpm:terakhir";

function bacaSementara(): { input: RpmInput; hasil: RpmDokumen; id: string | null } | null {
  try {
    const mentah = sessionStorage.getItem(KUNCI_SEMENTARA);
    if (!mentah) return null;
    const j = JSON.parse(mentah) as { input?: unknown; hasil?: RpmDokumen; id?: unknown };
    const input = rpmInputSchema.safeParse(j.input);
    if (!input.success || !bentukRpmDokumen(j.hasil)) return null;
    return { input: input.data, hasil: j.hasil, id: typeof j.id === "string" ? j.id : null };
  } catch {
    return null;
  }
}

// LKPD yang sudah dibuat dikaitkan ke RPM tersimpan (id Riwayat) supaya tidak tercampur dengan RPM lain di tab yang sama.
const KUNCI_LKPD = "siapajar:lkpd:terakhir";

function bacaLkpd(id: string | null): LkpdDokumen[] {
  if (!id) return [];
  try {
    const j = JSON.parse(sessionStorage.getItem(KUNCI_LKPD) ?? "null") as { id?: unknown; daftar?: unknown } | null;
    if (!j || j.id !== id || !Array.isArray(j.daftar)) return [];
    return j.daftar.filter(bentukLkpdDokumen);
  } catch {
    return [];
  }
}

/** Gabungan dua daftar LKPD per pertemuan; `atas` menimpa `dasar`. */
function gabungLkpd(dasar: LkpdDokumen[], atas: LkpdDokumen[]): LkpdDokumen[] {
  const peta = new Map<number, LkpdDokumen>();
  for (const l of [...dasar, ...atas]) peta.set(l.identitas.pertemuan, l);
  return [...peta.values()].sort((a, b) => a.identitas.pertemuan - b.identitas.pertemuan);
}

function simpanLkpd(id: string | null, daftar: LkpdDokumen[]) {
  try {
    if (id && daftar.length > 0) sessionStorage.setItem(KUNCI_LKPD, JSON.stringify({ id, daftar }));
    else sessionStorage.removeItem(KUNCI_LKPD);
  } catch {}
}

function simpanSementara(input: RpmInput, hasil: RpmDokumen, id: string | null) {
  try {
    sessionStorage.setItem(KUNCI_SEMENTARA, JSON.stringify({ input, hasil, id }));
  } catch {}
}

/** `awal`: RPM yang dibuka dari Riwayat (pratinjau langsung tampil, form terisi dari masukan yang tersimpan). */
export function RpmWizard({ awal }: { awal?: { id: string; input: RpmInput; hasil: RpmDokumen } }) {
  const hak = useHak();
  const auth = useAuth();
  const kuota = useKuota();
  const [form, setForm] = useState<FormRpm>(() => (awal ? formDariInput(awal.input) : formRpmAwal()));
  const [hasil, setHasil] = useState<RpmDokumen | null>(awal?.hasil ?? null);
  const [dipakai, setDipakai] = useState<RpmInput | null>(awal?.input ?? null);
  // true = tersimpan di Riwayat, false = login tetapi gagal tersimpan, null = tidak berlaku (tamu atau belum membuat).
  const [tersimpan, setTersimpan] = useState<boolean | null>(awal ? true : null);
  // Permintaan yang sedang diproses: dipisah dari `dipakai` (hasil terakhir) supaya info layar memuat tidak salah.
  const [sedang, setSedang] = useState<RpmInput | null>(null);
  const [riwayatId, setRiwayatId] = useState<string | null>(awal?.id ?? null);
  // Penyimpanan perubahan diurutkan agar edit beruntun tidak saling menimpa.
  const antrianSimpan = useRef<Promise<unknown>>(Promise.resolve());
  const [lkpd, setLkpd] = useState<LkpdDokumen[]>([]);
  const [step, setStep] = useState<Step>(awal ? 2 : 1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Pulihkan hasil sementara (di callback, bukan langsung di efek).
  useEffect(() => {
    if (awal) return;
    void Promise.resolve().then(() => {
      const s = bacaSementara();
      if (!s) return;
      setHasil(s.hasil);
      setDipakai(s.input);
      setRiwayatId(s.id);
      setTersimpan(s.id ? true : null);
      setStep(2);
    });
  }, [awal]);

  // RPM yang tersimpan di Riwayat: LKPD-nya dimuat dari akun. Salinan di tab ini (bila ada) menimpa, karena bisa lebih
  // baru ketika penyimpanan ke akun gagal.
  useEffect(() => {
    if (!riwayatId) return;
    let batal = false;
    void Promise.resolve().then(() => {
      if (!batal) setLkpd((prev) => gabungLkpd(bacaLkpd(riwayatId), prev));
    });
    void bacaLkpdTersimpan(riwayatId).then((db) => {
      if (!batal && db.length > 0) setLkpd((prev) => gabungLkpd(db, prev));
    });
    return () => {
      batal = true;
    };
  }, [riwayatId]);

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
      const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: RpmDokumen; error?: string; tersimpan?: boolean; id?: string | null } | null;
      if (!res.ok || !json?.ok || !json.data) {
        setError(json?.error ?? "Gagal membuat RPM. Coba lagi.");
        setStep(1);
        return;
      }
      setHasil(json.data);
      setDipakai(input);
      setTersimpan(json.tersimpan === true ? true : auth.status === "in" ? false : null);
      const id = json.tersimpan === true && typeof json.id === "string" ? json.id : null;
      setRiwayatId(id);
      setLkpd([]);
      simpanLkpd(null, []);
      simpanSementara(input, json.data, id);
      if (json.data.peringatan.length > 0) notif.info("RPM sudah jadi. Ada beberapa hal yang perlu Anda periksa.");
    } catch (e) {
      const habis = e instanceof DOMException && (e.name === "TimeoutError" || e.name === "AbortError");
      setError(habis ? "Pembuatan RPM terlalu lama. Coba lagi, atau kurangi jumlah pertemuan." : "Tidak bisa terhubung ke server. Periksa koneksi Anda.");
      setStep(1);
    } finally {
      setLoading(false);
      segarkanKuota(); // jatah terpotong saat berhasil, dikembalikan saat gagal: angka di layar ikut berubah
    }
  }

  /** Terapkan RPM hasil edit ke layar, penyimpanan sementara tab ini, dan Riwayat. */
  function ubahRpm(baru: RpmDokumen) {
    setHasil(baru);
    if (dipakai) simpanSementara(dipakai, baru, riwayatId);
    if (!riwayatId) return;
    const id = riwayatId;
    antrianSimpan.current = antrianSimpan.current.then(async () => {
      if (await perbaruiRiwayatRpm(id, baru)) {
        setTersimpan(true);
      } else {
        setTersimpan(false);
        notif.galat("Perubahan belum tersimpan di Riwayat. File yang Anda unduh tetap memakai versi terbaru.");
      }
    });
  }

  /** LKPD baru menggantikan LKPD lama untuk pertemuan yang sama. */
  function tambahLkpd(baru: LkpdDokumen) {
    const daftar = [...lkpd.filter((l) => l.identitas.pertemuan !== baru.identitas.pertemuan), baru].sort((a, b) => a.identitas.pertemuan - b.identitas.pertemuan);
    setLkpd(daftar);
    simpanLkpd(riwayatId, daftar);
  }

  const ringkas = (i: RpmInput | null) => (i ? `${i.mapel} · ${i.jenjang} ${i.kelas} · ${i.jumlahPertemuan} pertemuan` : "");
  const meta = ringkas(dipakai);
  const judulHp = step === 1 ? "Buat RPM" : loading ? "Menyusun RPM…" : step === 3 ? "Kop dan unduh" : step === 4 ? "LKPD" : "Pratinjau RPM";
  const back = () => setStep((s) => (s === 3 || s === 4 ? 2 : 1));

  if (hak && hak.penagihanAktif && !hak.bolehRpm) return <RpmTerkunci paketNama={hak.paketNama} naikKe={hak.naikKe.rpm} />;

  return (
    <main className="flex flex-1 flex-col">
      <header className="flex items-center border-b-[1.5px] border-ink py-1.5 pr-3 pl-1.5 lg:hidden">
        {step === 1 ? (
          <Link href="/beranda" aria-label="Kembali ke beranda" className="flex size-11 items-center justify-center text-xl text-ink hover:bg-desk hover:text-ink">←</Link>
        ) : (
          <button type="button" aria-label={step >= 3 ? "Kembali ke pratinjau" : "Kembali ke form"} onClick={back} className="flex size-11 cursor-pointer items-center justify-center text-xl hover:bg-desk">←</button>
        )}
        <h1 className="flex-1 truncate text-xl font-extrabold font-stretch-[75%] uppercase">{judulHp}</h1>
        {step <= 3 && <span className="font-mono text-xs font-semibold text-muted">{step}/3</span>}
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        <section aria-label="Form RPM" className={`${step === 1 ? "block" : "hidden"} lg:block lg:w-[420px] lg:shrink-0 lg:border-r-[1.5px] lg:border-ink`}>
          <h1 className="hidden border-b-[1.5px] border-ink px-7 pt-[22px] pb-[18px] text-[28px] font-black font-stretch-[70%] uppercase lg:block">Buat RPM</h1>
          <RpmForm value={form} onChange={(f) => { setForm(f); setError(null); }} onSubmit={submit} loading={loading} error={error} hasResult={hasil !== null} kuota={kuota} />
        </section>

        <section aria-label={step === 3 ? "Kop dan unduh" : step === 4 ? "LKPD" : "Pratinjau RPM"} className={`${step >= 2 ? "flex" : "hidden"} min-w-0 flex-1 flex-col lg:flex lg:bg-desk`}>
          {loading ? (
            <RpmLoading info={ringkas(sedang) || "Biasanya 20 sampai 40 detik"} />
          ) : step === 3 && hasil ? (
            <RpmUnduh hasil={hasil} onBack={() => setStep(2)} />
          ) : step === 4 && hasil ? (
            <LkpdPanel rpm={hasil} rpmId={riwayatId} daftar={lkpd} onTambah={tambahLkpd} onBack={() => setStep(2)} />
          ) : hasil ? (
            <RpmPreview hasil={hasil} meta={meta} tersimpan={tersimpan} dimensiDipilih={dipakai?.dimensi ?? []} onUbah={ubahRpm} onNext={() => setStep(3)} jumlahLkpd={lkpd.length} onLkpd={() => setStep(4)} />
          ) : (
            <p className="hidden px-8 py-10 text-sm text-muted lg:block">Isi form di kiri, lalu pratinjau RPM tampil di sini.</p>
          )}
        </section>
      </div>
    </main>
  );
}
