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
      redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}&notif=masuk`,
    },
  });
}

export async function signOut() {
  await getBrowserClient()?.auth.signOut();
}

// ---- Email + password --------------------------------------------------------

export type AuthResult = { ok: true; needsConfirm?: boolean } | { ok: false; error: string };

const TIDAK_TERSEDIA: AuthResult = { ok: false, error: "Fitur akun belum aktif." };

/** Terjemahkan galat Supabase Auth ke pesan untuk guru. */
function pesanGalat(err: { message?: string; code?: string }): string {
  const code = err.code ?? "";
  const msg = (err.message ?? "").toLowerCase();
  if (code === "invalid_credentials" || msg.includes("invalid login credentials"))
    return "Email atau password salah.";
  if (code === "email_not_confirmed" || msg.includes("email not confirmed"))
    return "Email belum dikonfirmasi. Cek kotak masuk (dan folder spam) untuk tautan konfirmasi.";
  if (code === "over_email_send_rate_limit" || msg.includes("email rate limit"))
    return "Terlalu banyak email terkirim. Tunggu beberapa menit lalu coba lagi.";
  if (code === "over_request_rate_limit" || msg.includes("rate limit"))
    return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
  if (code === "weak_password" || msg.includes("password"))
    return "Password terlalu lemah. Gunakan minimal 8 karakter.";
  if (code === "same_password") return "Password baru harus berbeda dari yang lama.";
  if (code === "signup_disabled" || msg.includes("database error saving new user"))
    return "Pendaftaran akun baru sedang ditutup.";
  return "Terjadi masalah. Coba lagi sebentar lagi.";
}

const callbackUrl = (next: string, notif: "terkonfirmasi" | "reset") =>
  `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}&notif=${notif}`;

export async function signUpWithEmail(input: {
  email: string;
  password: string;
  nama: string;
  next: string;
}): Promise<AuthResult> {
  const supabase = getBrowserClient();
  if (!supabase) return TIDAK_TERSEDIA;
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: input.nama ? { full_name: input.nama } : undefined,
      emailRedirectTo: callbackUrl(input.next, "terkonfirmasi"),
    },
  });
  if (error) return { ok: false, error: pesanGalat(error) };
  // Tanpa sesi = Supabase menunggu konfirmasi email.
  return { ok: true, needsConfirm: !data.session };
}

export async function signInWithEmail(email: string, password: string): Promise<AuthResult> {
  const supabase = getBrowserClient();
  if (!supabase) return TIDAK_TERSEDIA;
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return error ? { ok: false, error: pesanGalat(error) } : { ok: true };
}

/** Kirim tautan atur ulang password. Selalu "berhasil" dari sisi pengguna agar email tidak bisa ditebak. */
export async function sendPasswordReset(email: string): Promise<AuthResult> {
  const supabase = getBrowserClient();
  if (!supabase) return TIDAK_TERSEDIA;
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: callbackUrl("/atur-password", "reset"),
  });
  if (error && (error.code === "over_email_send_rate_limit" || /rate limit/i.test(error.message)))
    return { ok: false, error: pesanGalat(error) };
  return { ok: true };
}

export async function updatePassword(password: string): Promise<AuthResult> {
  const supabase = getBrowserClient();
  if (!supabase) return TIDAK_TERSEDIA;
  const { error } = await supabase.auth.updateUser({ password });
  return error ? { ok: false, error: pesanGalat(error) } : { ok: true };
}
