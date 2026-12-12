import { NextResponse, type NextRequest } from "next/server";
import { getPengaturan } from "@/lib/settings";

// Halaman buat soal ditutup untuk tamu bila admin mengisi kuota tamu 0 (Pengaturan).
// Pengalihan terjadi di server, sebelum halaman dikirim. Ini pemeriksaan awal saja: yang menegakkan
// aturan tetap /api/soal dan /api/soal/ganti (gerbangKuota), dan GerbangMasuk di sisi tampilan.

// Ada cookie sesi Supabase = anggap sudah masuk (keabsahannya diperiksa API, bukan di sini).
const punyaSesi = (request: NextRequest) => request.cookies.getAll().some((c) => /^sb-.+-auth-token/.test(c.name));

export async function proxy(request: NextRequest) {
  if (punyaSesi(request)) return NextResponse.next();
  const { kuotaTamu } = await getPengaturan();
  if (kuotaTamu > 0) return NextResponse.next();

  const tujuan = new URL("/masuk", request.url);
  tujuan.searchParams.set("next", "/soal");
  const res = NextResponse.redirect(tujuan);
  res.headers.set("cache-control", "no-store");
  return res;
}

export const config = { matcher: "/soal" };
