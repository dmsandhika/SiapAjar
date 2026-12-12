-- Beberapa profil kop per akun (guru yang mengajar di lebih dari satu sekolah).
-- Jalankan di Supabase: SQL Editor -> New query -> tempel -> Run.
-- (Aman dijalankan ulang.)

create table if not exists public.kop_tersimpan (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  sekolah text not null check (char_length(sekolah) between 3 and 100),
  guru text not null check (char_length(guru) between 2 and 80),
  nip text not null default '' check (char_length(nip) <= 30),
  kepsek text not null default '' check (char_length(kepsek) <= 80),
  dipakai_at timestamptz not null default now(),
  dibuat timestamptz not null default now()
);

create index if not exists kop_tersimpan_user_idx on public.kop_tersimpan (user_id, dipakai_at desc);

-- Batas keras 20 profil per akun, supaya tabel tidak bisa dibanjiri lewat API pengguna.
-- (Batas yang tampil di aplikasi lebih kecil dan bisa diatur sesuai paket.)
create or replace function public.batasi_kop_tersimpan() returns trigger
language plpgsql as $$
begin
  if (select count(*) from public.kop_tersimpan where user_id = new.user_id) >= 20 then
    raise exception 'Batas profil kop tercapai';
  end if;
  return new;
end;
$$;

drop trigger if exists kop_tersimpan_batas on public.kop_tersimpan;
create trigger kop_tersimpan_batas before insert on public.kop_tersimpan
  for each row execute function public.batasi_kop_tersimpan();

alter table public.kop_tersimpan enable row level security;

-- Guru mengelola profil kopnya sendiri langsung dari browser.
drop policy if exists "kop: baca sendiri" on public.kop_tersimpan;
create policy "kop: baca sendiri" on public.kop_tersimpan
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "kop: tambah sendiri" on public.kop_tersimpan;
create policy "kop: tambah sendiri" on public.kop_tersimpan
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "kop: ubah sendiri" on public.kop_tersimpan;
create policy "kop: ubah sendiri" on public.kop_tersimpan
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "kop: hapus sendiri" on public.kop_tersimpan;
create policy "kop: hapus sendiri" on public.kop_tersimpan
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.kop_tersimpan from anon, authenticated;
grant select, insert, update, delete on public.kop_tersimpan to authenticated;

-- Kop tunggal lama (kolom di profiles) dipindahkan menjadi profil pertama.
insert into public.kop_tersimpan (user_id, sekolah, guru, nip, kepsek)
select p.id, trim(p.sekolah), trim(p.guru), coalesce(trim(p.nip), ''), coalesce(trim(p.kepsek), '')
from public.profiles p
where char_length(trim(p.sekolah)) >= 3 and char_length(trim(p.guru)) >= 2
  and not exists (select 1 from public.kop_tersimpan k where k.user_id = p.id);
