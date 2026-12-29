import type { Metadata } from "next";
import { AturPasswordForm } from "@/components/auth/atur-password-form";

export const metadata: Metadata = { title: "Atur password — SiapAjar", robots: { index: false, follow: false } };

export default function AturPasswordPage() {
  return (
    <main className="flex flex-1 flex-col px-5 py-8 lg:items-center lg:justify-center lg:py-12">
      <div className="w-full max-w-[440px]">
        <h1 className="mb-5 text-[34px] leading-none font-black font-stretch-[70%] uppercase lg:text-4xl">
          Password baru
        </h1>
        <AturPasswordForm />
      </div>
    </main>
  );
}
