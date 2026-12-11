"use client";

import { useSyncExternalStore } from "react";
import { getBrowserClient } from "./client";

export type AuthUser = { id: string; email: string; nama: string };
export type AuthState =
  | { status: "loading" }
  | { status: "out" }
  | { status: "in"; user: AuthUser };

const LOADING: AuthState = { status: "loading" };
const OUT: AuthState = { status: "out" };

let state: AuthState = LOADING;
const listeners = new Set<() => void>();
let started = false;

function set(next: AuthState) {
  state = next;
  listeners.forEach((cb) => cb());
}

function start() {
  if (started) return;
  started = true;
  const supabase = getBrowserClient();
  if (!supabase) {
    set(OUT);
    return;
  }
  const apply = (
    session: { user: { id: string; email?: string; user_metadata?: Record<string, unknown> } } | null,
  ) => {
    if (!session) return set(OUT);
    const { id, email = "", user_metadata: meta } = session.user;
    const nama =
      (typeof meta?.full_name === "string" && meta.full_name) ||
      (typeof meta?.name === "string" && meta.name) ||
      email.split("@")[0] ||
      "Guru";
    set({ status: "in", user: { id, email, nama } });
  };
  // getSession membaca sesi lokal (cookie), tanpa permintaan jaringan.
  void supabase.auth.getSession().then(({ data }) => apply(data.session));
  supabase.auth.onAuthStateChange((_event, session) => apply(session));
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  start();
  return () => {
    listeners.delete(cb);
  };
}

/** Status login di browser. Di server dan saat pertama render: "loading". */
export function useAuth(): AuthState {
  return useSyncExternalStore(subscribe, () => state, () => LOADING);
}

export async function signInWithGoogle(next: string) {
  const supabase = getBrowserClient();
  if (!supabase) return;
  await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
}

export async function signOut() {
  await getBrowserClient()?.auth.signOut();
}
