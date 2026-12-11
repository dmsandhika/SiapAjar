"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { SoalWizard } from "@/components/soal/soal-wizard";
import { bukaRiwayat, type HasilBuka } from "@/lib/riwayat-client";
import { useAuth } from "@/lib/supabase/auth-store";

/** Buka satu soal dari riwayat di wizard (pratinjau + unduh), form terisi seperti saat dibuat. */
export function RiwayatBuka() {
  const id = useSearchParams().get("id") ?? "";
  const auth = useAuth();
  const [hasil, setHasil] = useState<HasilBuka | null>(null);

  const masuk = auth.status === "in";
  useEffect(() => {
    if (!masuk || !id) return;
    let batal = false;
    void bukaRiwayat(id).then((h) => {
      if (!batal) setHasil(h);
    });
    return () => {
      batal = true;
    };
  }, [masuk, id]);

  if (hasil?.status === "ok") return <SoalWizard awal={{ id, input: hasil.input, hasil: hasil.hasil }} />;

  let pesan = "Memuat soal…";
  if (!id) pesan = "Soal ini tidak ditemukan.";
  else if (auth.status === "out") pesan = "Masuk dengan akun Anda untuk membuka soal tersimpan.";
  else if (hasil?.status === "tidak-ada") pesan = "Soal ini tidak ditemukan. Mungkin sudah dihapus.";
  else if (hasil?.status === "galat") pesan = "Soal ini tidak bisa dibuka. Coba lagi sebentar lagi.";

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
