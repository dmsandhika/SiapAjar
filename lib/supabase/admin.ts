import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Klien dengan hak penuh (melewati RLS). HANYA untuk kode server setelah pemeriksaan
 * admin atau untuk membaca data yang memang tidak boleh diakses pengguna.
 * Kuncinya tidak boleh berawalan NEXT_PUBLIC_ dan tidak boleh dicetak ke log.
 */
let client: SupabaseClient | null | undefined;

export function getAdminClient(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  client =
    url && key
      ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
      : null;
  return client;
}
