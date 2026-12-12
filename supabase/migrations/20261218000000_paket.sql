-- Paket berlangganan (Gratis, Basic, Pro, ...) yang diatur admin dari panel.
-- Jalankan di Supabase: SQL Editor -> New query -> tempel -> Run.
-- (Aman dijalankan ulang; isian awal tidak menimpa paket yang sudah diubah admin.)

create table if not exists public.paket (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,29}$'),
  nama text not null check (char_length(nama) between 1 and 40),
  deskripsi text not null default '' check (char_length(deskripsi) <= 200),
  urutan integer not null default 0 check (urutan between 0 and 1000),
  -- Paket nonaktif tidak ditawarkan untuk dibeli (pelanggan lama tidak terpengaruh).
  aktif boolean not null default true,
  -- Paket untuk akun tanpa langganan. Hanya satu, dan tidak bisa dihapus atau berharga.
  bawaan boolean not null default false,
  harga_bulan integer not null default 0 check (harga_bulan between 0 and 10000000),
  harga_semester integer not null default 0 check (harga_semester between 0 and 10000000),
  -- Jatah per bulan.
  kuota_soal integer not null default 0 check (kuota_soal between 0 and 1000),
  kuota_rpm integer not null default 0 check (kuota_rpm between 0 and 1000),
  boleh_pdf boolean not null default false,
  boleh_paket_ab boolean not null default false,
  maks_kop integer not null default 1 check (maks_kop between 1 and 20),
  -- Tulisan kecil "Dibuat dengan SiapAjar" di footer dokumen Word.
  footer_merek boolean not null default false,
  -- Daftar keunggulan untuk halaman pilih paket (maks 8 butir).
  keunggulan jsonb not null default '[]'::jsonb check (jsonb_typeof(keunggulan) = 'array' and jsonb_array_length(keunggulan) <= 8),
  updated_at timestamptz not null default now()
);

create unique index if not exists paket_satu_bawaan on public.paket (bawaan) where bawaan;

-- Hanya server (secret key) yang membaca dan menulis; sengaja tanpa policy.
alter table public.paket enable row level security;
revoke all on public.paket from anon, authenticated;

insert into public.paket
  (id, nama, deskripsi, urutan, aktif, bawaan, harga_bulan, harga_semester, kuota_soal, kuota_rpm, boleh_pdf, boleh_paket_ab, maks_kop, footer_merek, keunggulan)
values
  ('gratis', 'Gratis', 'Untuk mencoba SiapAjar.', 1, true, true, 0, 0, 3, 0, false, false, 1, true,
   '["3 pembuatan soal per bulan", "Unduh Word", "1 profil kop sekolah"]'),
  ('basic', 'Basic', 'Untuk guru yang rutin membuat soal.', 2, true, false, 19000, 99000, 15, 0, true, true, 3, false,
   '["15 pembuatan soal per bulan", "Unduh Word dan PDF", "Paket soal A dan B", "3 profil kop sekolah", "Dokumen tanpa tulisan SiapAjar"]'),
  ('pro', 'Pro', 'Soal dan RPM lengkap untuk satu tahun ajaran.', 3, true, false, 49000, 249000, 40, 8, true, true, 10, false,
   '["40 pembuatan soal per bulan", "8 RPM per bulan", "Semua fitur Basic", "10 profil kop sekolah"]')
on conflict (id) do nothing;
