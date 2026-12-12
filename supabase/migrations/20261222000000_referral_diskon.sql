-- Referral baru: pengundang dapat tambahan jatah (hanya paket yang mengizinkan referral),
-- teman yang diundang dapat diskon persen untuk pembelian pertamanya.
-- Jalankan SETELAH 20261221000000_pesanan.sql, di Supabase: SQL Editor -> New query -> tempel -> Run.
-- (Aman dijalankan ulang.)

-- Besar diskon untuk teman yang diundang (persen). Kolom bonus_diundang lama tidak dipakai lagi.
alter table public.app_settings add column if not exists diskon_diundang integer not null default 30
  check (diskon_diundang between 0 and 90);

-- Paket yang boleh memakai referral (bagi pengundang). Isian awal: Basic dan Pro, hanya saat kolom baru dibuat.
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'paket' and column_name = 'boleh_referral'
  ) then
    alter table public.paket add column boleh_referral boolean not null default false;
    update public.paket set boleh_referral = true where id in ('basic', 'pro');
  end if;
end $$;

-- Diskon undangan dipakai sekali per akun, saat pesanan berdiskon lunas.
alter table public.referral add column if not exists diskon_dipakai_at timestamptz;

-- Pesanan mencatat diskon yang dipakai dan harga sebelum diskon.
alter table public.pesanan add column if not exists diskon_persen integer not null default 0
  check (diskon_persen between 0 and 90);
alter table public.pesanan add column if not exists jumlah_asli integer not null default 0;
