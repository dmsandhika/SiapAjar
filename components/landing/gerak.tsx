"use client";

import { motion, MotionConfig } from "motion/react";
import type { ReactNode } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

const DARI = {
  bawah: { opacity: 0, y: 28 },
  kanan: { opacity: 0, x: 56 },
  skala: { opacity: 0, scale: 0.82 },
} as const;

/** Menghormati pengaturan "kurangi gerakan" di perangkat: transformasi dimatikan, hanya pudar. */
export function LandingMotion({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/**
 * Muncul sambil bergeser/membesar. `saatMuat`: langsung berjalan saat halaman dibuka
 * (bagian atas halaman); selain itu berjalan sekali ketika masuk layar saat di-scroll.
 */
export function Gerak({
  children,
  className,
  dari = "bawah",
  delay = 0,
  durasi = 0.6,
  saatMuat = false,
}: {
  children: ReactNode;
  className?: string;
  dari?: keyof typeof DARI;
  delay?: number;
  durasi?: number;
  saatMuat?: boolean;
}) {
  const tujuan = { opacity: 1, x: 0, y: 0, scale: 1 };
  const transition = { duration: durasi, delay, ease: EASE };
  return saatMuat ? (
    <motion.div className={className} initial={DARI[dari]} animate={tujuan} transition={transition}>
      {children}
    </motion.div>
  ) : (
    <motion.div
      className={className}
      initial={DARI[dari]}
      whileInView={tujuan}
      viewport={{ once: true, margin: "0px 0px -80px 0px" }}
      transition={transition}
    >
      {children}
    </motion.div>
  );
}

/** Melayang naik-turun pelan tanpa henti (hiasan). */
export function Melayang({
  children,
  className,
  jarak = 8,
  durasi = 4.5,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  jarak?: number;
  durasi?: number;
  delay?: number;
}) {
  return (
    <motion.div
      className={className}
      animate={{ y: [0, -jarak, 0] }}
      transition={{ duration: durasi, delay, ease: "easeInOut", repeat: Infinity }}
    >
      {children}
    </motion.div>
  );
}
