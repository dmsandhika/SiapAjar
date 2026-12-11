"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Pengaturan } from "@/lib/admin-schemas";
import { useAuth } from "@/lib/supabase/auth-store";
import { adminFetch, type ApiResult } from "./admin-api";
import { LogTab } from "./log-tab";
import { PengaturanTab } from "./pengaturan-tab";
import { PenggunaTab } from "./pengguna-tab";

const TAB = [
  { id: "pengaturan", label: "Pengaturan" },
  { id: "pengguna", label: "Pengguna" },
  { id: "log", label: "Log" },
] as const;
type TabId = (typeof TAB)[number]["id"];

export function AdminPanel() {
  const auth = useAuth();
  const userId = auth.status === "in" ? auth.user.id : null;
  const [tab, setTab] = useState<TabId>("pengaturan");
  const [awal, setAwal] = useState<{ id: string; r: ApiResult<Pengaturan> } | null>(null);

  // Akses diputuskan server: endpoint admin menjawab 401/403 untuk selain admin.
  useEffect(() => {
    if (!userId) return;
    let batal = false;
    void adminFetch<Pengaturan>("/api/admin/settings").then((r) => {
      if (!batal) setAwal({ id: userId, r });
    });
    return () => {
      batal = true;
    };
  }, [userId]);

  if (auth.status === "loading") return null;
  if (auth.status === "out") {
    return (
      <p>
        Halaman ini khusus admin.{" "}
        <Link href="/masuk?next=%2Fadmin" className="font-semibold underline">
          Masuk dulu
        </Link>
        .
      </p>
    );
  }
  if (!awal || awal.id !== userId) return <p className="text-sm text-muted">Memuat…</p>;
  if (!awal.r.ok) {
    return (
      <p role="alert" className="border-[1.5px] border-ink bg-pen-tint p-3 text-sm leading-snug">
        {awal.r.status === 403 ? "Akun ini bukan admin." : awal.r.error}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div role="tablist" aria-label="Bagian panel admin" className="grid max-w-[480px] grid-cols-3 border-[1.5px] border-ink">
        {TAB.map((t, i) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`h-11 cursor-pointer text-base font-bold ${i ? "border-l-[1.5px] border-ink" : ""} ${
              tab === t.id ? "bg-ink text-white" : "bg-paper text-ink hover:bg-pen-tint"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "pengaturan" && <PengaturanTab awal={awal.r.data} />}
      {tab === "pengguna" && <PenggunaTab />}
      {tab === "log" && <LogTab />}
    </div>
  );
}
