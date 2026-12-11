import type { Metadata } from "next";
import { SoalWizard } from "@/components/soal/soal-wizard";

export const metadata: Metadata = {
  title: "Buat soal ujian — SiapAjar",
};

export default function SoalPage() {
  return <SoalWizard />;
}
