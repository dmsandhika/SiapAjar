"use client";

import { useEffect, useRef, useState } from "react";
import { muatDaftar, muatLokal } from "@/lib/kop-tersimpan";
import type { Kop } from "@/lib/schemas";
import { getBrowserClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/supabase/auth-store";

export const KOP_KOSONG: Kop = { sekolah: "", guru: "", nip: "", kepsek: "" };

/**
 * Isian kop untuk panel unduh: awalnya dari profil kop tersimpan (di perangkat, lalu dari akun bila sudah masuk),
 * selama guru belum mengetik sendiri. Dipakai panel unduh RPM dan LKPD.
 */
export function usePakaiKop() {
  const auth = useAuth();
  const userId = auth.status === "in" ? auth.user.id : null;
  const [kop, setKop] = useState<Kop>(() => {
    const p = muatLokal()[0];
    return p ? { sekolah: p.sekolah, guru: p.guru, nip: p.nip, kepsek: p.kepsek } : KOP_KOSONG;
  });
  const disentuh = useRef(false);

  useEffect(() => {
    if (!userId) return;
    let batal = false;
    void muatDaftar(getBrowserClient(), userId).then((h) => {
      const p = h.daftar[0];
      if (batal || disentuh.current || !p) return;
      setKop({ sekolah: p.sekolah, guru: p.guru, nip: p.nip, kepsek: p.kepsek });
    });
    return () => {
      batal = true;
    };
  }, [userId]);

  const set = (k: keyof Kop, v: string) => {
    disentuh.current = true;
    setKop((p) => ({ ...p, [k]: v }));
  };
  return { kop, set };
}
