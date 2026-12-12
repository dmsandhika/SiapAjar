-- Signature Secret Key Midtrans (sejak 28 Okt 2026 kunci ini, bukan Server Key, yang menandatangani notifikasi HTTP).
-- Jalankan di Supabase: SQL Editor -> New query -> tempel -> Run. (Aman dijalankan ulang.)

alter table public.pembayaran_kunci
  add column if not exists sandbox_signature_key text not null default '' check (char_length(sandbox_signature_key) <= 120),
  add column if not exists production_signature_key text not null default '' check (char_length(production_signature_key) <= 120);
