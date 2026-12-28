import type { Metadata } from "next";
import { AiHalaman } from "@/components/admin/ai-halaman";

export const metadata: Metadata = { title: "AI" };

export default function AdminAiPage() {
  return <AiHalaman />;
}
