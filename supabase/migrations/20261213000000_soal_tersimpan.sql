-- Riwayat soal: soal yang sudah dibuat guru tersimpan di akunnya.
-- Jalankan di Supabase: SQL Editor -> New query -> tempel -> Run.
-- (Aman dijalankan ulang.)

create table if not exists public.soal_tersimpan (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  judul text not null check (char_length(judul) between 1 and 200),
  mapel text not null check (char_length(mapel) <= 120),
  jenjang text not null check (char_length(jenjang) <= 10),
  kelas text not null check (char_length(kelas) <= 10),
  topik text not null check (char_length(topik) <= 200),
  jumlah integer not null check (jumlah between 1 and 100),
  -- Isian form (untuk membuka ulang) dan hasil soal dari AI.
  input jsonb not null,
  hasil jsonb not null check (octet_length(hasil::text) <= 400000),
  created_at timestamptz not null default now()
);

create index if not exists soal_tersimpan_user_waktu_idx
  on public.soal_tersimpan (user_id, created_at desc);

alter table public.soal_tersimpan enable row level security;

-- Guru hanya boleh MEMBACA dan MENGHAPUS baris miliknya sendiri.
-- Tidak ada policy insert/update: soal disimpan oleh server (secret key) setelah
-- AI selesai membuat, jadi isinya tidak bisa dipalsukan atau dibanjiri lewat API pengguna.
drop policy if exists "soal: baca sendiri" on public.soal_tersimpan;
create policy "soal: baca sendiri" on public.soal_tersimpan
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "soal: hapus sendiri" on public.soal_tersimpan;
create policy "soal: hapus sendiri" on public.soal_tersimpan
  for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.soal_tersimpan from anon, authenticated;
grant select, delete on public.soal_tersimpan to authenticated;
