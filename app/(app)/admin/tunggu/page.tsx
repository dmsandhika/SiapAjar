import type { Metadata } from "next";
import { TungguHalaman } from "@/components/admin/tunggu-halaman";

export const metadata: Metadata = { title: "Daftar tunggu" };

export default function AdminTungguPage() {
  return <TungguHalaman />;
}
