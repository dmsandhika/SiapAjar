import type { Metadata } from "next";
import { Suspense } from "react";
import { MasukForm } from "@/components/auth/masuk-form";

export const metadata: Metadata = { title: "Masuk atau daftar — SiapAjar", robots: { index: false, follow: false } };

export default function MasukPage() {
  return (
    <main className="flex flex-1 flex-col px-5 py-8 lg:items-center lg:justify-center lg:py-12">
      <div className="w-full max-w-[440px]">
        <h1 className="mb-5 text-[34px] leading-none font-black font-stretch-[70%] uppercase lg:text-4xl">
          Akun guru
        </h1>
        <Suspense fallback={null}>
          <MasukForm />
        </Suspense>
      </div>
    </main>
  );
}
