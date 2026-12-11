"use client";

import { useEffect, useState } from "react";
import { adminFetch, type ApiResult } from "./admin-api";

/** Muat data dari endpoint admin. `null` selama memuat; hasilnya diperbarui bila `url` berubah. */
export function useMuat<T>(url: string): ApiResult<T> | null {
  const [hasil, setHasil] = useState<{ url: string; r: ApiResult<T> } | null>(null);
  useEffect(() => {
    let batal = false;
    void adminFetch<T>(url).then((r) => {
      if (!batal) setHasil({ url, r });
    });
    return () => {
      batal = true;
    };
  }, [url]);
  return hasil?.url === url ? hasil.r : null;
}
