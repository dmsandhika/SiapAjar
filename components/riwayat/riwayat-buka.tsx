"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { RpmWizard } from "@/components/rpm/rpm-wizard";
import { SoalWizard } from "@/components/soal/soal-wizard";
import { bukaRiwayat, bukaRiwayatRpm, type HasilBuka, type HasilBukaRpm } from "@/lib/riwayat-client";
import type { RpmDokumen, RpmInput } from "@/lib/rpm/schemas";
import type { SoalInput, SoalOutput } from "@/lib/schemas";
import { useAuth } from "@/lib/supabase/auth-store";

/** Buka satu soal atau RPM dari riwayat di wizard (pratinjau + unduh), form terisi seperti saat dibuat. */
export function RiwayatBuka() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const rpm = params.get("jenis") === "rpm";
  const auth = useAuth();
  const [hasil, setHasil] = useState<HasilBuka | HasilBukaRpm | null>(null);

  const masuk = auth.status === "in";
  useEffect(() => {
    if (!masuk || !id) return;
    let batal = false;
    void (rpm ? bukaRiwayatRpm(id) : bukaRiwayat(id)).then((h) => {
      if (!batal) setHasil(h);
    });
    return () => {
      batal = true;
    };
  }, [masuk, id, rpm]);

  if (hasil?.status === "ok") {
    return rpm ? (
      <RpmWizard awal={{ id, input: hasil.input as RpmInput, hasil: hasil.hasil as RpmDokumen }} />
    ) : (
      <SoalWizard awal={{ id, input: hasil.input as SoalInput, hasil: hasil.hasil as SoalOutput }} />
    );
  }

  let pesan = rpm ? "Memuat RPM…" : "Memuat soal…";
  if (!id) pesan = "Dokumen ini tidak ditemukan.";
  else if (auth.status === "out") pesan = "Masuk dengan akun Anda untuk membuka dokumen tersimpan.";
  else if (hasil?.status === "tidak-ada") pesan = "Dokumen ini tidak ditemukan. Mungkin sudah dihapus.";
  else if (hasil?.status === "galat") pesan = "Dokumen ini tidak bisa dibuka. Coba lagi sebentar lagi.";

  return (
    <main className="flex flex-1 flex-col">
      <p role="status" className="px-5 py-8 text-[15px] text-ink-soft lg:px-10">
        {pesan}{" "}
        {hasil || !id || auth.status === "out" ? (
          <Link href="/riwayat" className="font-semibold">
            Ke Riwayat
          </Link>
        ) : null}
      </p>
    </main>
  );
}
