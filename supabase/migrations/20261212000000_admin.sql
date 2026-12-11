-- Panel admin: pengaturan aplikasi, penanda admin/blokir/kuota per akun, log audit.
-- Jalankan di Supabase: SQL Editor -> New query -> tempel -> Run.
-- (Aman dijalankan ulang.)

-- 1) Kolom baru di profiles --------------------------------------------------
alter table public.profiles add column if not exists is_admin boolean not null default false;
alter table public.profiles add column if not exists kuota_harian integer
  check (kuota_harian is null or kuota_harian between 0 and 1000);
alter table public.profiles add column if not exists diblokir boolean not null default false;

-- Pengguna HANYA boleh menulis kolom kop. is_admin / kuota_harian / diblokir
-- cuma bisa diubah lewat server (secret key), bukan lewat API milik pengguna.
revoke insert, update on public.profiles from authenticated;
grant insert (id, sekolah, guru, nip, kepsek, updated_at) on public.profiles to authenticated;
grant update (sekolah, guru, nip, kepsek, updated_at) on public.profiles to authenticated;

-- 2) Pengaturan aplikasi (satu baris) ----------------------------------------
create table if not exists public.app_settings (
  id smallint primary key default 1 check (id = 1),
  kuota_tamu integer not null default 3 check (kuota_tamu between 0 and 1000),
  kuota_login integer not null default 10 check (kuota_login between 0 and 1000),
  banner_aktif boolean not null default false,
  banner_teks text not null default '' check (char_length(banner_teks) <= 200),
  pendaftaran_dibuka boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
insert into public.app_settings (id) values (1) on conflict (id) do nothing;

alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;
-- Sengaja tanpa policy: hanya server (secret key) yang bisa membaca/menulis.

-- 3) Log audit tindakan admin -------------------------------------------------
create table if not exists public.admin_audit (
  id bigint generated always as identity primary key,
  waktu timestamptz not null default now(),
  admin_id uuid references auth.users (id) on delete set null,
  admin_email text not null default '',
  aksi text not null,
  target_id uuid,
  target_email text not null default '',
  detail text not null default ''
);
create index if not exists admin_audit_waktu_idx on public.admin_audit (waktu desc);

alter table public.admin_audit enable row level security;
revoke all on public.admin_audit from anon, authenticated;

-- 4) Saklar pendaftaran: tolak akun baru (Google maupun email) bila ditutup ----
create or replace function public.cek_pendaftaran()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not coalesce((select pendaftaran_dibuka from public.app_settings where id = 1), true) then
    raise exception 'Pendaftaran akun baru sedang ditutup.';
  end if;
  return new;
end;
$$;
revoke execute on function public.cek_pendaftaran() from public, anon, authenticated;

drop trigger if exists cek_pendaftaran on auth.users;
create trigger cek_pendaftaran
  before insert on auth.users
  for each row execute function public.cek_pendaftaran();

-- 5) Jadikan akun Anda admin (SEKALI, setelah Anda pernah login) --------------
-- Hapus tanda "--" di depan, ganti EMAIL_ANDA, lalu jalankan:
--
-- insert into public.profiles (id, is_admin)
--   select id, true from auth.users where email = 'EMAIL_ANDA'
--   on conflict (id) do update set is_admin = true;
