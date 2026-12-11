import { NextResponse } from "next/server";
import { getServerClient } from "@/lib/supabase/server";

/** Tujuan balik dari Google lewat Supabase (alur PKCE): tukar `code` jadi sesi, lalu kembali ke halaman asal. */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  // Hanya path internal; tolak "//host" dan URL absolut agar tidak jadi open redirect.
  const nextRaw = searchParams.get("next") ?? "/beranda";
  const next =
    nextRaw.startsWith("/") && !nextRaw.startsWith("//") && !nextRaw.includes("\\") ? nextRaw : "/beranda";
  // Pesan untuk ditampilkan di halaman tujuan (toast); hanya nilai yang dikenal.
  const notifRaw = searchParams.get("notif");
  const notif = notifRaw && ["terkonfirmasi", "masuk", "reset"].includes(notifRaw) ? notifRaw : null;
  const tujuan = notif ? `${next}${next.includes("?") ? "&" : "?"}notif=${notif}` : next;

  if (code) {
    const supabase = await getServerClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(`${origin}${tujuan}`);
    }
  }
  // Pendaftaran ditutup admin: pemicu di database menolak akun baru (Supabase melaporkannya sebagai "Database error").
  if ((searchParams.get("error_description") ?? "").toLowerCase().includes("database error")) {
    return NextResponse.redirect(`${origin}/masuk?gagal=ditutup`);
  }
  // Gagal (kode kedaluwarsa, atau tautan dibuka di perangkat/browser lain dari tempat mendaftar).
  return NextResponse.redirect(`${origin}/masuk?gagal=1`);
}
