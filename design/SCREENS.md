# Daftar layar

| # | Layar | File sumber | Rute Next.js | Ukuran | Catatan |
| --- | --- | --- | --- | --- | --- |
| 1 | Beranda (HP) | `screens/Main.dc.html` | `/` | 390×844 | Hero kertas bergaris, 2 aksi utama, tabel dokumen terakhir, indikator kuota, bottom nav |
| 2 | Form buat soal (HP) | `screens/Form.dc.html` | `/soal` | 390×844 | Bulatan LJK untuk jenjang/kelas, checkbox jenis soal, stepper jumlah, segmented HOTS. Logika state ada di `<script>` |
| 3 | Pratinjau soal (HP) | `screens/Preview.dc.html` | `/soal` (langkah 2) | 390×844 | Tab Soal/Kunci/Kisi-kisi, opsi jawaban sebagai bulatan LJK, kunci = bulatan terisi |
| 4 | Kop dan unduh (HP) | `screens/Unduh.dc.html` | `/soal` (langkah 3) | 390×844 | Mini pratinjau kop, input garis bawah, tombol Word + PDF (PRO) |
| 5 | Paket (HP) | `screens/Paket.dc.html` | `/paket` | 390×844 | Toggle bulanan/tahunan, Guru Pro disorot |
| 6 | Bayar QRIS (HP) | `screens/Bayar.dc.html` | `/bayar/[orderId]` | 390×844 | Rincian tagihan gaya kuitansi, QR (gambar contoh), hitung mundur |
| D1 | Beranda (desktop) | `screens/DesktopBeranda.dc.html` | `/` | 1440 lebar | Sidebar + hero besar + tabel |
| D2 | Buat soal (desktop) | `screens/DesktopSoal.dc.html` | `/soal` | 1440 lebar | Form kiri, pratinjau lembar ujian kanan, label level di margin merah |
| D3 | Paket (desktop) | `screens/DesktopPaket.dc.html` | `/paket` | 1440 lebar | 4 kolom paket + FAQ pembayaran |

Di Next.js, layar 2–4 (HP) dan D2 (desktop) sebaiknya menjadi satu halaman `/soal` yang responsif: di HP tampil bertahap 3 langkah, di desktop form dan pratinjau berdampingan.

Kode QR di layar Bayar hanya gambar contoh. Di aplikasi nyata, render QR dari string `qr_string` yang dikirim Midtrans (misalnya dengan library `qrcode`).
