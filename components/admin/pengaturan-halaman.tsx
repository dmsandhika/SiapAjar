"use client";

import type { Pengaturan } from "@/lib/admin-schemas";
import { Galat, JudulHalaman } from "./halaman";
import { PengaturanTab } from "./pengaturan-tab";
import { useMuat } from "./use-muat";

const JUDUL = {
  umum: { judul: "Pengaturan", pengantar: "Kuota pemakaian, banner pengumuman, dan pendaftaran akun baru." },
  referral: {
    judul: "Referral",
    pengantar: "Pengguna mengajak teman guru lewat tautan pribadi. Bonus kuota baru berlaku setelah teman yang diundang membuat soal pertamanya.",
  },
} as const;

/** Memuat pengaturan dari server lalu menampilkan form bagian yang diminta. */
export function PengaturanHalaman({ bagian }: { bagian: "umum" | "referral" }) {
  const r = useMuat<Pengaturan>("/api/admin/settings");
  return (
    <>
      <JudulHalaman {...JUDUL[bagian]} />
      {!r ? (
        <p className="text-sm text-muted">Memuat…</p>
      ) : !r.ok ? (
        <Galat>{r.error}</Galat>
      ) : (
        <PengaturanTab awal={r.data} bagian={bagian} />
      )}
    </>
  );
}
