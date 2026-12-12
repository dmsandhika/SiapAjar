-- Pesanan paket yang dibayar lewat Midtrans.
-- Jalankan SETELAH 20261219000000_langganan.sql, di Supabase: SQL Editor -> New query -> tempel -> Run.
-- (Aman dijalankan ulang.)

create table if not exists public.pesanan (
  -- Sekaligus order_id di Midtrans.
  id text primary key check (id ~ '^SA-[0-9a-f]{20}$'),
  user_id uuid not null references auth.users (id) on delete cascade,
  paket_id text not null references public.paket (id) on delete restrict,
  periode text not null check (periode in ('bulan', 'semester')),
  -- Harga saat dipesan (rupiah). Harga paket yang diubah kemudian tidak memengaruhi pesanan ini.
  jumlah integer not null check (jumlah > 0),
  -- Mode kunci yang dipakai saat membuat transaksi (sandbox atau production).
  mode text not null check (mode in ('sandbox', 'production')),
  status text not null default 'menunggu' check (status in ('menunggu', 'lunas', 'gagal', 'kedaluwarsa')),
  snap_token text not null default '',
  bayar_url text not null default '',
  metode text not null default '',
  dibuat timestamptz not null default now(),
  dibayar_at timestamptz
);

create index if not exists pesanan_user_idx on public.pesanan (user_id, dibuat desc);
create index if not exists pesanan_status_idx on public.pesanan (status, dibuat desc);

-- Satu pesanan hanya boleh menghasilkan satu langganan (webhook bisa datang berkali-kali).
alter table public.langganan add column if not exists pesanan_id text unique references public.pesanan (id) on delete set null;

-- Hanya server (secret key) yang membaca dan menulis; sengaja tanpa policy.
alter table public.pesanan enable row level security;
revoke all on public.pesanan from anon, authenticated;
