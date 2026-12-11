# Template email Supabase Auth (bahasa Indonesia)

Tempel di Supabase: Authentication -> Emails -> Templates. Setiap template punya kolom **Subject** dan **Body (HTML)**.

| Template di Supabase | Subject | Isi (Body) |
| --- | --- | --- |
| Confirm sign up | `Konfirmasi akun SiapAjar` | `confirm-signup.html` |
| Reset password | `Atur ulang password SiapAjar` | `reset-password.html` |

`{{ .ConfirmationURL }}` diisi otomatis oleh Supabase; jangan diubah.
Mengubah template di paket gratis memerlukan SMTP kustom (lihat dokumen Supabase).

## Catatan
- Logo diambil dari `{{ .SiteURL }}/email/logo.png` (file ada di `public/email/`). Logo baru tampil di email setelah situs ter-deploy dan **Site URL** di Supabase (Authentication -> URL Configuration) menunjuk ke alamat situs live; di `localhost` gambarnya tidak muncul di kotak masuk penerima.
- Font Archivo / IBM Plex Mono tidak dimuat di klien email; mereka otomatis memakai font cadangan (Arial Narrow / Helvetica / Courier).
- Template memakai tabel dan gaya inline supaya aman di Gmail, Outlook, dan Apple Mail.
