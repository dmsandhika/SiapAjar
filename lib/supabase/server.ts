import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseConfig } from "./config";

/** Klien untuk Route Handler / Server Action. `null` jika Supabase belum dikonfigurasi. */
export async function getServerClient() {
  const cfg = supabaseConfig();
  if (!cfg) return null;
  const jar = await cookies();
  return createServerClient(cfg.url, cfg.key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          // Dipanggil dari Server Component (tidak boleh menulis cookie): abaikan.
        }
      },
    },
  });
}
