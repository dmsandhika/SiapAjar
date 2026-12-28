-- Pengaturan koneksi AI (Claude, Gemini, OpenAI, OpenAI-compatible) yang diatur admin dari panel.
-- Jalankan di Supabase: SQL Editor -> New query -> tempel -> Run.
-- (Aman dijalankan ulang.)
-- Kolom kosong = pakai env server (lalu bawaan kode). Selama baris ini tidak diubah, perilaku aplikasi sama seperti sebelumnya.

create table if not exists public.ai_pengaturan (
  id smallint primary key default 1 check (id = 1),
  -- Urutan percobaan. false = ikuti env AI_PROVIDER_ORDER (bawaan lama); true = pakai kolom `urutan`.
  urutan_diatur boolean not null default false,
  urutan text[] not null default array['gemini','compat','claude','openai'],

  claude_aktif boolean not null default true,
  claude_key text not null default '' check (char_length(claude_key) <= 300),
  claude_model text not null default '' check (char_length(claude_model) <= 100),
  claude_usaha text not null default '' check (claude_usaha in ('', 'low', 'medium', 'high')),

  gemini_aktif boolean not null default true,
  gemini_key text not null default '' check (char_length(gemini_key) <= 300),
  gemini_model text not null default '' check (char_length(gemini_model) <= 100),
  gemini_model_cadangan text not null default '' check (char_length(gemini_model_cadangan) <= 100),
  gemini_berpikir text not null default '' check (gemini_berpikir in ('', 'none', 'low', 'medium', 'high')),

  openai_aktif boolean not null default true,
  openai_key text not null default '' check (char_length(openai_key) <= 300),
  openai_model text not null default '' check (char_length(openai_model) <= 100),

  compat_aktif boolean not null default true,
  compat_nama text not null default '' check (char_length(compat_nama) <= 60),
  compat_url text not null default '' check (char_length(compat_url) <= 300),
  compat_key text not null default '' check (char_length(compat_key) <= 300),
  compat_model text not null default '' check (char_length(compat_model) <= 100),
  compat_mode_json text not null default '' check (compat_mode_json in ('', 'object', 'none')),
  compat_temperature text not null default '' check (char_length(compat_temperature) <= 10),
  -- 0 = pakai env/bawaan (2 dtk per soal).
  compat_detik_per_soal numeric not null default 0 check (compat_detik_per_soal between 0 and 60),

  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
insert into public.ai_pengaturan (id) values (1) on conflict (id) do nothing;

-- Berisi kunci rahasia: HANYA server (secret key) yang boleh membaca dan menulis.
-- Sengaja tanpa policy, dan dipisah dari app_settings yang dimuat utuh ke cache.
alter table public.ai_pengaturan enable row level security;
revoke all on public.ai_pengaturan from anon, authenticated;
