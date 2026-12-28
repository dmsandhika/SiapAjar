-- Batas jumlah soal per dokumen, diatur per paket dari panel admin (tab Paket).
-- Jalankan di Supabase: SQL Editor -> New query -> tempel -> Run.
-- Aman dijalankan ulang. Batas teknis sistem 50 soal; paket hanya boleh mengaturnya di bawah itu.

alter table public.paket
  add column if not exists maks_soal integer not null default 50;

-- Pagar di database (admin lewat panel sudah divalidasi, ini lapisan terakhir).
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'paket_maks_soal_rentang') then
    alter table public.paket
      add constraint paket_maks_soal_rentang check (maks_soal between 5 and 50);
  end if;
end $$;

-- Isian awal, hanya untuk paket yang belum pernah diubah (masih 50).
update public.paket set maks_soal = 20 where id = 'gratis' and maks_soal = 50;
update public.paket set maks_soal = 40 where id = 'basic' and maks_soal = 50;
