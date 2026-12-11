# Template email Supabase Auth (bahasa Indonesia)

Tempel di Supabase: Authentication -> Emails -> Templates. Setiap template punya kolom **Subject** dan **Body (HTML)**.

| Template di Supabase | Subject | Isi (Body) |
| --- | --- | --- |
| Confirm sign up | `Konfirmasi akun SiapAjar` | `confirm-signup.html` |
| Reset password | `Atur ulang password SiapAjar` | `reset-password.html` |

`{{ .ConfirmationURL }}` diisi otomatis oleh Supabase; jangan diubah.
Mengubah template di paket gratis memerlukan SMTP kustom (lihat dokumen Supabase).
