-- LKPD yang sudah dibuat guru tersimpan bersama RPM asalnya (satu baris per pertemuan; membuat ulang menimpa).
-- Jalankan di Supabase: SQL Editor -> New query -> tempel -> Run.
-- Syarat: tabel rpm_tersimpan sudah ada (20261225000000_rpm_tersimpan.sql). Aman dijalankan ulang.

create table if not exists public.lkpd_tersimpan (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- Dihapus otomatis bersama RPM-nya (hapus dari Riwayat, atau RPM lama terpangkas).
  rpm_id uuid not null references public.rpm_tersimpan (id) on delete cascade,
  pertemuan integer not null check (pertemuan between 1 and 20),
  hasil jsonb not null check (octet_length(hasil::text) <= 100000),
  created_at timestamptz not null default now(),
  unique (rpm_id, pertemuan)
);

create index if not exists lkpd_tersimpan_user_idx on public.lkpd_tersimpan (user_id);

alter table public.lkpd_tersimpan enable row level security;

-- Guru hanya boleh MEMBACA dan MENGHAPUS baris miliknya sendiri.
-- Tidak ada policy insert/update: LKPD disimpan oleh server (secret key) setelah AI selesai.
drop policy if exists "lkpd: baca sendiri" on public.lkpd_tersimpan;
create policy "lkpd: baca sendiri" on public.lkpd_tersimpan
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "lkpd: hapus sendiri" on public.lkpd_tersimpan;
create policy "lkpd: hapus sendiri" on public.lkpd_tersimpan
  for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.lkpd_tersimpan from anon, authenticated;
grant select, delete on public.lkpd_tersimpan to authenticated;
