-- Langganan: paket apa yang dipegang seorang pengguna, sejak kapan, sampai kapan.
-- Jalankan SETELAH 20261218000000_paket.sql, di Supabase: SQL Editor -> New query -> tempel -> Run.
-- (Aman dijalankan ulang.)

create table if not exists public.langganan (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- restrict: paket yang masih dipegang pengguna tidak bisa dihapus.
  paket_id text not null references public.paket (id) on delete restrict,
  mulai timestamptz not null default now(),
  -- null = tanpa batas waktu
  berakhir timestamptz,
  -- admin = diberi admin; bayar = dibeli lewat Midtrans; referral = hadiah undangan
  sumber text not null check (sumber in ('admin', 'bayar', 'referral')),
  catatan text not null default '' check (char_length(catatan) <= 200),
  dicabut_at timestamptz,
  dibuat_oleh uuid references auth.users (id) on delete set null,
  dibuat timestamptz not null default now(),
  check (berakhir is null or berakhir > mulai)
);

create index if not exists langganan_user_idx on public.langganan (user_id, mulai desc);
create index if not exists langganan_paket_idx on public.langganan (paket_id);

-- Hanya server (secret key) yang membaca dan menulis; sengaja tanpa policy.
alter table public.langganan enable row level security;
revoke all on public.langganan from anon, authenticated;
