import type { Metadata } from "next";
import { Archivo, IBM_Plex_Mono, Plus_Jakarta_Sans, Tinos } from "next/font/google";
import { ReferralHost } from "@/components/referral/referral-host";
import { NotifHost } from "@/components/notif-host";
import { SITUS_DESKRIPSI, SITUS_NAMA, SITUS_URL } from "@/lib/situs";
import "./globals.css";

// Archivo variable: sumbu wdth (62–125) dipakai untuk judul sempit (font-stretch).
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

// Wordmark logo dan landing page.
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

// Hanya untuk pratinjau dokumen ujian, supaya mirip hasil cetak Word.
const tinos = Tinos({
  variable: "--font-tinos",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITUS_URL),
  title: "SiapAjar — Soal dan RPM untuk guru, siap unduh",
  description: SITUS_DESKRIPSI,
  applicationName: SITUS_NAMA,
  keywords: [
    "pembuat soal ujian",
    "soal ujian otomatis",
    "generator soal AI",
    "RPM pembelajaran mendalam",
    "rencana pembelajaran mendalam",
    "kisi-kisi soal",
    "soal HOTS",
    "kurikulum merdeka",
    "perangkat ajar guru",
  ],
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: SITUS_NAMA,
    url: SITUS_URL,
    title: "SiapAjar — Soal dan RPM untuk guru, siap unduh",
    description: SITUS_DESKRIPSI,
  },
  twitter: {
    card: "summary_large_image",
    title: "SiapAjar — Soal dan RPM untuk guru, siap unduh",
    description: SITUS_DESKRIPSI,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      data-scroll-behavior="smooth"
      className={`${archivo.variable} ${plexMono.variable} ${tinos.variable} ${jakarta.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-paper text-ink font-sans flex flex-col">
        {children}
        <NotifHost />
        <ReferralHost />
      </body>
    </html>
  );
}
