-- Profil guru: data kop dokumen yang tersimpan di akun.
-- Jalankan di Supabase: SQL Editor -> New query -> tempel -> Run.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  sekolah text not null default '' check (char_length(sekolah) <= 100),
  guru    text not null default '' check (char_length(guru) <= 80),
  nip     text not null default '' check (char_length(nip) <= 30),
  kepsek  text not null default '' check (char_length(kepsek) <= 80),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Setiap guru hanya bisa membaca dan mengubah baris miliknya sendiri.
drop policy if exists "profil: baca sendiri" on public.profiles;
create policy "profil: baca sendiri" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profil: buat sendiri" on public.profiles;
create policy "profil: buat sendiri" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profil: ubah sendiri" on public.profiles;
create policy "profil: ubah sendiri" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

grant select, insert, update on public.profiles to authenticated;
