"use client";

import type { ReferralAdmin } from "@/lib/admin-schemas";
import { tanggal } from "./admin-api";
import { Galat } from "./halaman";
import { PengaturanHalaman } from "./pengaturan-halaman";
import { useMuat } from "./use-muat";

const label = "font-mono text-xs font-semibold tracking-[0.5px] text-muted uppercase";

/** Halaman referral: pengaturan di atas, lalu statistik dan daftar undangan. */
export function ReferralHalaman() {
  const r = useMuat<ReferralAdmin>("/api/admin/referral");
  return (
    <>
      <PengaturanHalaman bagian="referral" />

      <section className="flex flex-col gap-4 border-t-[1.5px] border-ink pt-6">
        <h3 className="text-2xl font-black font-stretch-[70%] uppercase">Statistik undangan</h3>
        {!r ? (
          <p className="text-sm text-muted">Memuat…</p>
        ) : !r.ok ? (
          <Galat>{r.error}</Galat>
        ) : (
          <>
            <div className="grid max-w-[520px] grid-cols-2 border-[1.5px] border-ink bg-white">
              <div className="border-r-[1.5px] border-ink p-4">
                <div className={label}>Teman bergabung</div>
                <div className="mt-2 text-[40px] leading-none font-black font-stretch-[70%]">{r.data.total}</div>
              </div>
              <div className="p-4">
                <div className={label}>Sudah membuat soal</div>
                <div className="mt-2 text-[40px] leading-none font-black font-stretch-[70%]">{r.data.aktif}</div>
              </div>
            </div>

            {r.data.teratas.length > 0 && (
              <div>
                <h4 className={`${label} mb-2`}>Pengundang teratas</h4>
                <ol className="max-w-[640px] border-[1.5px] border-ink bg-white">
                  {r.data.teratas.map((t) => (
                    <li key={t.email} className="flex items-baseline gap-3 border-b border-line px-3 py-2.5 text-sm last:border-b-0">
                      <span className="min-w-0 flex-1 truncate">
                        <b>{t.nama || t.email}</b> <span className="text-muted">{t.nama ? t.email : ""}</span>
                      </span>
                      <span className="font-mono text-xs">
                        {t.aktif} aktif / {t.total}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <div>
              <h4 className={`${label} mb-2`}>Undangan terbaru</h4>
              {r.data.terbaru.length === 0 ? (
                <p className="text-sm text-muted">Belum ada undangan yang dipakai.</p>
              ) : (
                <ul className="border-[1.5px] border-ink bg-white">
                  {r.data.terbaru.map((b) => (
                    <li key={b.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-line px-3 py-2.5 text-sm last:border-b-0">
                      <span className="min-w-0 basis-72 flex-1 truncate">
                        {b.pengundang} <span aria-hidden="true">→</span> <b>{b.diundang}</b>
                      </span>
                      <span className="text-xs text-muted">Daftar {tanggal(b.dibuat)}</span>
                      <span
                        className={`border px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase ${
                          b.aktifSejak ? "border-ink text-ink" : "border-bubble text-muted"
                        }`}
                      >
                        {b.aktifSejak ? "Bonus aktif" : "Menunggu soal pertama"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </section>
    </>
  );
}
