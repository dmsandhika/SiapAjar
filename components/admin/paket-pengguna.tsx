"use client";

import { useState } from "react";
import { DURASI } from "@/lib/langganan-hitung";
import { beriPaketSchema, type LanggananAdmin, type LanggananPengguna, type StatusLangganan } from "@/lib/langganan-schemas";
import { konfirmasi, notif } from "@/lib/notif";
import { adminFetch, tanggal } from "./admin-api";
import { useMuat } from "./use-muat";

const btn =
  "h-9 cursor-pointer border-[1.5px] border-ink bg-paper px-3 text-sm font-bold text-ink hover:bg-pen-tint disabled:cursor-wait disabled:opacity-60";
const kolom =
  "h-9 min-w-0 border-[1.5px] border-ink bg-white px-2 text-base font-semibold outline-none focus:border-pen";
const label = "font-mono text-xs font-semibold uppercase";

const STATUS: Record<StatusLangganan, { teks: string; cls: string }> = {
  dipakai: { teks: "Dipakai", cls: "border-ink text-ink" },
  berlaku: { teks: "Berlaku", cls: "border-ink text-ink" },
  berakhir: { teks: "Berakhir", cls: "border-bubble text-muted" },
  dicabut: { teks: "Dicabut", cls: "border-bubble text-muted" },
};
const SUMBER = { admin: "diberi admin", bayar: "dibeli", referral: "hadiah referral" } as const;

const sampai = (l: LanggananAdmin) => (l.berakhir ? `sampai ${tanggal(l.berakhir)}` : "tanpa batas waktu");

/** Bagian "Paket" di panel Kelola pengguna: paket yang dipegang, riwayat, dan memberi paket. */
export function PaketPengguna({ userId, email, onBerubah }: { userId: string; email: string; onBerubah: () => void }) {
  const url = `/api/admin/users/${userId}/langganan`;
  const r = useMuat<LanggananPengguna>(url);
  const [baru, setBaru] = useState<LanggananPengguna | null>(null);
  const data = baru ?? (r?.ok ? r.data : null);
  const [paketId, setPaketId] = useState("");
  const [durasi, setDurasi] = useState<string>("30-hari");
  const [catatan, setCatatan] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!r) return <p className="text-sm text-muted">Memuat paket…</p>;
  if (!r.ok) return <p role="alert" className="text-sm text-redpen-text">{r.error}</p>;
  if (!data) return null;

  const dipakai = data.riwayat.find((l) => l.status === "dipakai");
  const pilihan = paketId || data.paket.find((p) => p.aktif)?.id || data.paket[0]?.id || "";

  async function beri() {
    setError(null);
    const cek = beriPaketSchema.safeParse({ paketId: pilihan, durasi, catatan });
    if (!cek.success) return setError(cek.error.issues[0]?.message ?? "Isian tidak valid.");
    setBusy(true);
    const res = await adminFetch<LanggananPengguna>(url, { method: "POST", body: JSON.stringify(cek.data) });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setBaru(res.data);
    setCatatan("");
    notif.sukses("Paket diberikan.");
    onBerubah();
  }

  async function cabut(l: LanggananAdmin) {
    const ya = await konfirmasi({
      judul: `Cabut paket ${l.paketNama}?`,
      isi: `${email} kembali ke paket lain yang masih berlaku, atau ke paket ${data!.bawaan} bila tidak ada.`,
      ya: "Ya, cabut",
      bahaya: true,
    });
    if (!ya) return;
    const res = await adminFetch<LanggananPengguna>(`${url}?lid=${l.id}`, { method: "DELETE" });
    if (!res.ok) return void notif.galat(res.error);
    setBaru(res.data);
    notif.sukses("Paket dicabut.");
    onBerubah();
  }

  return (
    <section aria-label="Paket pengguna" className="flex flex-col gap-3">
      <div>
        <div className={label}>Paket</div>
        <p className="text-base font-bold">
          {dipakai ? dipakai.paketNama : data.bawaan}{" "}
          <span className="ml-2 text-sm font-normal text-ink-soft">
            {dipakai ? `${sampai(dipakai)}, ${SUMBER[dipakai.sumber]}` : "paket bawaan, tanpa langganan"}
          </span>
        </p>
      </div>

      {!data.tabelSiap ? (
        <p className="text-sm text-muted">Tabel langganan belum ada. Jalankan SQL paket dan langganan di Supabase dulu.</p>
      ) : (
        <>
          {data.riwayat.length > 0 && (
            <ul className="flex flex-col border-[1.5px] border-ink bg-white">
              {data.riwayat.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-3 py-2 text-sm last:border-b-0">
                  <b>{l.paketNama}</b>
                  <span className={`border px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase ${STATUS[l.status].cls}`}>{STATUS[l.status].teks}</span>
                  <span className="min-w-0 flex-1 basis-48 text-ink-soft">
                    {tanggal(l.mulai)}, {sampai(l)}, {SUMBER[l.sumber]}
                    {l.catatan ? ` · ${l.catatan}` : ""}
                  </span>
                  {(l.status === "dipakai" || l.status === "berlaku") && (
                    <button type="button" onClick={() => void cabut(l)} className="cursor-pointer text-[13px] font-semibold text-redpen-text underline">
                      Cabut
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          {data.paket.length === 0 ? (
            <p className="text-sm text-muted">Belum ada paket berbayar yang bisa diberikan. Tambahkan di halaman Paket.</p>
          ) : (
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor={`bp-paket-${userId}`} className={label}>Beri paket</label>
                <select id={`bp-paket-${userId}`} value={pilihan} onChange={(e) => setPaketId(e.target.value)} className={`${kolom} w-40`}>
                  {data.paket.map((p) => (
                    <option key={p.id} value={p.id}>{p.nama}{p.aktif ? "" : " (nonaktif)"}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor={`bp-durasi-${userId}`} className={label}>Lama</label>
                <select id={`bp-durasi-${userId}`} value={durasi} onChange={(e) => setDurasi(e.target.value)} className={`${kolom} w-52`}>
                  {DURASI.map((d) => (
                    <option key={d.id} value={d.id}>{d.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex min-w-40 flex-1 flex-col gap-1">
                <label htmlFor={`bp-cat-${userId}`} className={label}>Catatan <span className="font-normal normal-case text-muted">opsional</span></label>
                <input id={`bp-cat-${userId}`} value={catatan} maxLength={200} onChange={(e) => setCatatan(e.target.value)} placeholder="mis. teman, uji coba" className={kolom} />
              </div>
              <button type="button" disabled={busy} onClick={() => void beri()} className={btn}>
                {busy ? "Memberi…" : "Beri paket"}
              </button>
            </div>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="flex gap-2 text-sm text-redpen-text">
          <span className="font-mono font-semibold">!</span>
          {error}
        </p>
      )}
    </section>
  );
}
