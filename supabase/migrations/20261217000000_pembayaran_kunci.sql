-- Kunci Midtrans (sandbox dan production) yang diatur admin dari panel.
-- Jalankan di Supabase: SQL Editor -> New query -> tempel -> Run.
-- (Aman dijalankan ulang.)

create table if not exists public.pembayaran_kunci (
  id smallint primary key default 1 check (id = 1),
  -- Mode yang sedang dipakai aplikasi: sandbox = uji coba, production = uang asli.
  mode text not null default 'sandbox' check (mode in ('sandbox', 'production')),
  sandbox_client_key text not null default '' check (char_length(sandbox_client_key) <= 120),
  sandbox_server_key text not null default '' check (char_length(sandbox_server_key) <= 120),
  production_client_key text not null default '' check (char_length(production_client_key) <= 120),
  production_server_key text not null default '' check (char_length(production_server_key) <= 120),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
insert into public.pembayaran_kunci (id) values (1) on conflict (id) do nothing;

-- Berisi kunci rahasia: HANYA server (secret key) yang boleh membaca dan menulis.
-- Sengaja tanpa policy, dan tabel ini dipisah dari app_settings yang dimuat utuh ke cache.
alter table public.pembayaran_kunci enable row level security;
revoke all on public.pembayaran_kunci from anon, authenticated;
