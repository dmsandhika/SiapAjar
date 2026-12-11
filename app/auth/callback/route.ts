import { NextResponse } from "next/server";
import { getServerClient } from "@/lib/supabase/server";

/** Tujuan balik dari Google lewat Supabase (alur PKCE): tukar `code` jadi sesi, lalu kembali ke halaman asal. */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  // Hanya path internal; tolak "//host" dan URL absolut agar tidak jadi open redirect.
  const nextRaw = searchParams.get("next") ?? "/";
  const next = nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/";

  if (code) {
    const supabase = await getServerClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(`${origin}${next}`);
    }
  }
  // Gagal (kode kedaluwarsa, atau tautan dibuka di perangkat/browser lain dari tempat mendaftar).
  return NextResponse.redirect(`${origin}/masuk?gagal=1`);
}
