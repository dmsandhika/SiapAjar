import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseConfig } from "./config";

let client: SupabaseClient | null = null;

/** Klien untuk browser (sesi disimpan di cookie). `null` jika Supabase belum dikonfigurasi. */
export function getBrowserClient(): SupabaseClient | null {
  const cfg = supabaseConfig();
  if (!cfg) return null;
  client ??= createBrowserClient(cfg.url, cfg.key);
  return client;
}
