export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string; status: number };

/** Panggilan ke /api/admin/*. Cookie sesi ikut terkirim otomatis (same-origin). */
export async function adminFetch<T = undefined>(url: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      ...init,
      headers: { "content-type": "application/json", ...init?.headers },
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: T; error?: string } | null;
    if (res.ok && json?.ok) return { ok: true, data: json.data as T };
    return { ok: false, error: json?.error ?? "Terjadi kesalahan.", status: res.status };
  } catch {
    return { ok: false, error: "Tidak bisa terhubung ke server.", status: 0 };
  }
}

export const tanggal = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : "-";
