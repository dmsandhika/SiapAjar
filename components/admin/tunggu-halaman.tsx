"use client";

import type { TungguAdmin } from "@/lib/admin-schemas";
import { MINAT, namaMinat } from "@/lib/daftar-tunggu";
import { notif } from "@/lib/notif";
import { tanggal } from "./admin-api";
import { Galat, JudulHalaman } from "./halaman";
import { useMuat } from "./use-muat";

const label = "font-mono text-xs font-semibold tracking-[0.5px] text-muted uppercase";

/** Daftar email yang menunggu fitur baru dari landing page, dan fitur yang paling diminati. */
export function TungguHalaman() {
  const r = useMuat<TungguAdmin>("/api/admin/tunggu");

  async function salin(d: TungguAdmin) {
    try {
      await navigator.clipboard.writeText(d.daftar.map((x) => x.email).join(", "));
      notif.sukses(`${d.daftar.length} email disalin.`);
    } catch {
      notif.galat("Gagal menyalin. Salin manual dari daftar di bawah.");
    }
  }

  return (
    <>
      <JudulHalaman
        judul="Daftar tunggu"
        pengantar="Pengunjung yang ingin dikabari saat fitur baru siap. Pakai ini untuk mengukur fitur mana yang paling diminati sebelum dibangun."
      />
      {!r ? (
        <p className="text-sm text-muted">Memuat…</p>
      ) : !r.ok ? (
        <Galat>{r.error}</Galat>
      ) : (
        <>
          <div className="grid max-w-[520px] grid-cols-1 border-[1.5px] border-ink bg-white">
            <div className="p-4">
              <div className={label}>Email terdaftar</div>
              <div className="mt-2 text-[40px] leading-none font-black font-stretch-[70%]">{r.data.total}</div>
            </div>
          </div>

          <section aria-labelledby="minat-judul">
            <h3 id="minat-judul" className={`${label} mb-2`}>
              Fitur yang diminati
            </h3>
            <ul className="max-w-[640px] border-[1.5px] border-ink bg-white">
              {[...MINAT]
                .sort((a, b) => (r.data.perMinat[b.kunci] ?? 0) - (r.data.perMinat[a.kunci] ?? 0))
                .map((m) => {
                  const n = r.data.perMinat[m.kunci] ?? 0;
                  const lebar = r.data.total ? Math.round((n / r.data.total) * 100) : 0;
                  return (
                    <li key={m.kunci} className="border-b border-line px-3 py-2.5 text-sm last:border-b-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <span>{m.nama}</span>
                        <span className="font-mono text-xs font-semibold">{n}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 bg-pen-tint">
                        <div className="h-full bg-pen" style={{ width: `${lebar}%` }} />
                      </div>
                    </li>
                  );
                })}
            </ul>
          </section>

          <section aria-labelledby="daftar-judul">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h3 id="daftar-judul" className={label}>
                Daftar email
              </h3>
              {r.data.daftar.length > 0 && (
                <button
                  type="button"
                  onClick={() => void salin(r.data)}
                  className="cursor-pointer text-sm font-semibold text-pen underline hover:text-pen-dark"
                >
                  Salin semua email
                </button>
              )}
            </div>
            {r.data.daftar.length === 0 ? (
              <p className="text-sm text-muted">Belum ada yang mendaftar.</p>
            ) : (
              <ul className="border-[1.5px] border-ink bg-white">
                {r.data.daftar.map((x) => (
                  <li key={x.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-line px-3 py-2.5 text-sm last:border-b-0">
                    <span className="min-w-0 basis-64 flex-1 truncate font-semibold">{x.email}</span>
                    <span className="min-w-0 flex-[2_1_240px] text-xs text-ink-soft">
                      {x.minat.length ? x.minat.map(namaMinat).join(" · ") : "Tidak memilih fitur"}
                    </span>
                    <span className="text-xs text-muted">{tanggal(x.dibuat)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  );
}
