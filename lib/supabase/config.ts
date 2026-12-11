// Supabase opsional: tanpa variabel ini, tombol masuk tersembunyi dan aplikasi
// berjalan seperti biasa sebagai tamu. NEXT_PUBLIC_* harus dibaca dengan akses
// properti langsung agar ikut tertanam saat build.
export function supabaseConfig(): { url: string; key: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}

/**
 * Daftar/masuk dengan email + password hanya diaktifkan jika SMTP sudah dipasang di
 * Supabase (email konfirmasi dan reset password tidak terkirim tanpa itu).
 * Aktifkan dengan NEXT_PUBLIC_AUTH_EMAIL=1.
 */
export const emailAuthEnabled = () => process.env.NEXT_PUBLIC_AUTH_EMAIL === "1";
