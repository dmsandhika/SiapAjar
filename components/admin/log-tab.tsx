"use client";

import { useEffect, useState } from "react";
import type { LogAudit } from "@/lib/admin-schemas";
import { adminFetch, tanggal, type ApiResult } from "./admin-api";
import { JudulHalaman } from "./halaman";

export const NAMA_AKSI: Record<string, string> = {
  ubah_pengaturan: "Ubah pengaturan",
  blokir: "Blokir",
  buka_blokir: "Buka blokir",
  jadikan_admin: "Jadikan admin",
  cabut_admin: "Cabut admin",
  kuota: "Atur kuota",
  reset_pemakaian: "Reset pemakaian",
  hapus: "Hapus akun",
};

export function LogTab() {
  return (
    <>
      <JudulHalaman judul="Log" pengantar="Riwayat tindakan admin: perubahan pengaturan, blokir, kuota, dan penghapusan akun." />
      <LogDaftar />
    </>
  );
}

function LogDaftar() {
  const [hasil, setHasil] = useState<ApiResult<LogAudit[]> | null>(null);

  useEffect(() => {
    let batal = false;
    void adminFetch<LogAudit[]>("/api/admin/audit").then((r) => {
      if (!batal) setHasil(r);
    });
    return () => {
      batal = true;
    };
  }, []);

  if (!hasil) return <p className="text-sm text-muted">Memuat…</p>;
  if (!hasil.ok)
    return (
      <p role="alert" className="flex gap-2 text-sm text-redpen-text">
        <span className="font-mono font-semibold">!</span>
        {hasil.error}
      </p>
    );
  if (hasil.data.length === 0) return <p className="text-sm text-muted">Belum ada tindakan admin yang tercatat.</p>;

  return (
    <ul className="flex flex-col border-[1.5px] border-ink bg-white">
      {hasil.data.map((l) => (
        <li key={l.id} className="flex flex-wrap gap-x-4 gap-y-1 border-b border-line p-3 text-sm last:border-b-0">
          <span className="w-44 shrink-0 font-mono text-xs text-muted">{tanggal(l.waktu)}</span>
          <span className="font-bold">{NAMA_AKSI[l.aksi] ?? l.aksi}</span>
          {l.targetEmail && <span className="text-ink-soft">{l.targetEmail}</span>}
          {l.detail && <span className="text-muted">({l.detail})</span>}
          <span className="ml-auto text-xs text-muted">oleh {l.adminEmail}</span>
        </li>
      ))}
    </ul>
  );
}
