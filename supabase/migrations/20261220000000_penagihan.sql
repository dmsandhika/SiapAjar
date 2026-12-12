-- Saklar penagihan. Mati (bawaan) = kuota beta seperti sekarang dan semua fitur terbuka.
-- Nyala = jatah dan fitur mengikuti paket yang dipegang pengguna.
-- Jalankan di Supabase: SQL Editor -> New query -> tempel -> Run. (Aman dijalankan ulang.)
alter table public.app_settings add column if not exists penagihan_aktif boolean not null default false;
