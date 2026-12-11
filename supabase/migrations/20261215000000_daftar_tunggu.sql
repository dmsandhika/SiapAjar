-- Daftar tunggu fitur yang segera hadir (formulir di landing page).
-- Jalankan di Supabase: SQL Editor -> New query -> tempel -> Run.
-- (Aman dijalankan ulang.)

create table if not exists public.daftar_tunggu (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (length(email) <= 254 and email = lower(email)),
  -- Kunci fitur yang diminati, mis. {rpm,ljk}. Daftar kunci yang sah dijaga di server.
  minat text[] not null default '{}',
  dibuat timestamptz not null default now(),
  diperbarui timestamptz not null default now()
);

-- Hanya server (kunci rahasia) yang menulis dan membaca; tidak ada akses langsung dari browser.
alter table public.daftar_tunggu enable row level security;
revoke all on public.daftar_tunggu from anon, authenticated;
