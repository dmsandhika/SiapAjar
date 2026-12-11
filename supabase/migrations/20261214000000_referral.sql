-- Referral: guru mengajak teman, kuota mingguan keduanya bertambah.
-- Jalankan di Supabase: SQL Editor -> New query -> tempel -> Run.
-- (Aman dijalankan ulang.)

-- 1) Pengaturan referral (diatur admin dari panel) ------------------------------
alter table public.app_settings add column if not exists referral_aktif boolean not null default true;
alter table public.app_settings add column if not exists bonus_pengundang integer not null default 3
  check (bonus_pengundang between 0 and 1000);
alter table public.app_settings add column if not exists bonus_diundang integer not null default 2
  check (bonus_diundang between 0 and 1000);
alter table public.app_settings add column if not exists bonus_maks integer not null default 15
  check (bonus_maks between 0 and 1000);

-- 2) Kode undangan tiap akun ---------------------------------------------------
create table if not exists public.referral_kode (
  user_id uuid primary key references auth.users (id) on delete cascade,
  kode text not null unique check (kode ~ '^[A-Z2-9]{8}$'),
  dibuat timestamptz not null default now()
);

-- 3) Siapa mengundang siapa ----------------------------------------------------
-- diberi_at terisi saat teman yang diundang selesai membuat soal pertamanya:
-- baru saat itu bonus dihitung (mencegah akun kosong dipakai menambah kuota).
create table if not exists public.referral (
  id uuid primary key default gen_random_uuid(),
  pengundang_id uuid not null references auth.users (id) on delete cascade,
  diundang_id uuid not null unique references auth.users (id) on delete cascade,
  kode text not null,
  dibuat timestamptz not null default now(),
  diberi_at timestamptz,
  check (pengundang_id <> diundang_id)
);
create index if not exists referral_pengundang_idx on public.referral (pengundang_id);

-- Hanya server (secret key) yang boleh membaca dan menulis; sengaja tanpa policy.
alter table public.referral_kode enable row level security;
alter table public.referral enable row level security;
revoke all on public.referral_kode from anon, authenticated;
revoke all on public.referral from anon, authenticated;
