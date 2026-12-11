import type { Metadata } from "next";
import { Ringkasan } from "@/components/admin/ringkasan";

export const metadata: Metadata = { title: "Ringkasan" };

export default function AdminRingkasanPage() {
  return <Ringkasan />;
}
