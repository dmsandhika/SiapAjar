-- Riwayat RPM: RPM yang sudah dibuat guru tersimpan di akunnya (terpisah dari soal_tersimpan).
-- Jalankan di Supabase: SQL Editor -> New query -> tempel -> Run.
-- (Aman dijalankan ulang.)

create table if not exists public.rpm_tersimpan (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  judul text not null check (char_length(judul) between 1 and 200),
  mapel text not null check (char_length(mapel) <= 120),
  jenjang text not null check (char_length(jenjang) <= 10),
  kelas text not null check (char_length(kelas) <= 10),
  topik text not null check (char_length(topik) <= 200),
  jumlah integer not null check (jumlah between 1 and 10),
  -- Isian form (untuk membuka ulang) dan hasil RPM dari AI.
  input jsonb not null,
  hasil jsonb not null check (octet_length(hasil::text) <= 400000),
  created_at timestamptz not null default now()
);

create index if not exists rpm_tersimpan_user_waktu_idx
  on public.rpm_tersimpan (user_id, created_at desc);

alter table public.rpm_tersimpan enable row level security;

-- Guru hanya boleh MEMBACA dan MENGHAPUS baris miliknya sendiri.
-- Tidak ada policy insert/update: RPM disimpan oleh server (secret key) setelah AI selesai.
drop policy if exists "rpm: baca sendiri" on public.rpm_tersimpan;
create policy "rpm: baca sendiri" on public.rpm_tersimpan
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "rpm: hapus sendiri" on public.rpm_tersimpan;
create policy "rpm: hapus sendiri" on public.rpm_tersimpan
  for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.rpm_tersimpan from anon, authenticated;
grant select, delete on public.rpm_tersimpan to authenticated;
