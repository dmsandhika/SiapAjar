# Planning proyek: SiapAjar — Asisten AI pembuat soal & RPM untuk guru

Versi 10 Desember 2026. Sumber asli: https://claude.ai/artifact/E85Emk9gUJELoYEVv4d125

## Ringkasan proyek

**SiapAjar** (nama sementara) adalah web app yang membantu guru SD–SMA membuat soal ujian dan Rancangan Pembelajaran Mendalam (RPM) dalam hitungan menit, siap diunduh sebagai .docx. MVP dibangun dengan layanan tier gratis, target selesai dalam 6 minggu.

| Aspek | Isi |
| --- | --- |
| Masalah | Guru menghabiskan banyak waktu menyusun perangkat ajar, apalagi sejak format berubah ke pendekatan Pembelajaran Mendalam. |
| Solusi | Form terpandu (jenjang, kelas, mapel, topik) lalu AI membuat soal, kunci jawaban, kisi-kisi, dan RPM dalam format siap cetak. |
| Pengguna utama | Guru SD, SMP, SMA/SMK di Indonesia, mayoritas memakai HP. |
| Pembeda dari ChatGPT | Tanpa menulis prompt, format resmi lengkap dengan kop dan tanda tangan, level kognitif soal terukur, bank soal tersimpan. |
| Tujuan pribadi | Portofolio yang menunjukkan kemampuan full-stack, integrasi AI, dan produk yang dipakai pengguna nyata. |

**Pilihan nama.** SiapAjar dipakai sebagai nama kerja; alternatifnya GuruKilat, RancangKelas, AsistenGuru.id, dan Sobat Guru.

## Tujuan dan indikator keberhasilan

Proyek dianggap berhasil jika dalam 8 minggu ada guru sungguhan yang memakainya dan mau memberi testimoni.

| Indikator | Target |
| --- | --- |
| Guru yang mencoba | 20 orang |
| Guru yang memakai lebih dari sekali | 5 orang |
| Dokumen yang diunduh | 50 dokumen |
| Waktu dari form sampai unduh | Kurang dari 2 menit |
| Testimoni tertulis | 3 guru |
| Biaya bulanan (fase MVP) | Rp0 |

## Fitur

MVP hanya memuat fitur P1. Fitur P2 dan P3 dikerjakan setelah ada masukan dari guru.

| Fitur | Prioritas | Keterangan |
| --- | --- | --- |
| Form terpandu | P1 | Pilih jenjang (SD, SMP, SMA, SMK), kelas, mapel, topik dari pilihan; tidak perlu menulis prompt. Mapel yang tidak ada di daftar (kejuruan, muatan lokal, madrasah) ditulis sendiri lewat "Mata pelajaran lain…", dan kolom catatan opsional memberi konteks ke AI. |
| Generator soal | P1 | Pilihan ganda, isian, esai; jumlah soal dan tingkat kesulitan bisa diatur. |
| Level kognitif (C1–C6) | P1 | Tiap soal diberi label level; opsi "porsi HOTS" dalam persen. |
| Kunci jawaban dan pembahasan | P1 | Dibuat bersamaan dengan soal. |
| Kisi-kisi soal | P1 | Tabel indikator, level, nomor soal. |
| Generator RPM | P1 | Identitas, tujuan, kegiatan awal–inti–penutup, asesmen. |
| Pratinjau dan edit | P1 | Guru bisa mengubah teks sebelum mengunduh; tombol "Ganti" per soal. |
| Unduh .docx | P1 | Kop sekolah, identitas guru, kolom tanda tangan kepala sekolah. |
| Login dan bank soal | P2 | Simpan, cari, dan pakai ulang soal; login dengan Google. |
| Profil sekolah | P2 | Nama sekolah, NIP, logo tersimpan. |
| Paket soal A/B | P2 | Urutan soal dan opsi diacak untuk mencegah menyontek. |
| Diagram otomatis untuk soal | P3 (Pro) | Bangun datar, grafik, garis bilangan, tabel, rangkaian sederhana; digambar oleh kode dari spesifikasi AI, bukan gambar AI. |
| Ilustrasi AI untuk soal | P3 (Pro) | Gambar pendukung soal (terutama SD, IPA, IPS), dibuat dengan kredit gambar. Lihat bagian "Gambar untuk soal". |
| Unggah materi (PDF) | P3 | Soal dibuat dari buku atau materi milik guru. |
| Ekspor ke Google Form | P3 | Kuis online langsung jadi. |
| Bot Telegram | P3 | Buat soal cepat lewat chat. |

## Alur pengguna dan halaman

Guru harus bisa sampai ke dokumen siap cetak dalam 4 langkah, tanpa wajib login.

1. **Beranda**: pilih "Buat soal" atau "Buat RPM".
2. **Form**: isi jenjang, kelas, mapel, topik, lalu opsi (jumlah soal, jenis, porsi HOTS, atau alokasi waktu untuk RPM).
3. **Pratinjau**: hasil AI tampil dan bisa diedit; tombol "Ganti" per soal.
4. **Unduh**: isi kop (nama sekolah, nama guru, NIP, kepala sekolah) lalu unduh .docx.

| Halaman | Rute | Isi utama | Desain |
| --- | --- | --- | --- |
| Beranda | `/` | Hero, dua tombol utama, dokumen terakhir, sisa kuota | `Main`, `DesktopBeranda` |
| Buat soal | `/soal` | Form, pratinjau, unduh | `Form`, `Preview`, `Unduh`, `DesktopSoal` |
| Buat RPM | `/rpm` | Form, pratinjau, unduh | (pakai pola yang sama dengan soal) |
| Paket | `/paket` | Pilihan paket dan harga | `Paket`, `DesktopPaket` |
| Bayar | `/bayar/[orderId]` | QRIS, rincian tagihan, status | `Bayar` |
| Bank soal (P2) | `/bank` | Daftar dokumen tersimpan | — |
| Profil (P2) | `/profil` | Data sekolah dan guru | — |

Desain mengutamakan HP: target sentuh minimal 44 px, satu kolom, teks minimal 16 px pada input.

## Arsitektur dan tech stack

Seluruh aplikasi berjalan di satu proyek Next.js di Vercel. API key Gemini hanya disimpan di server, tidak pernah dikirim ke browser.

```
[Browser guru (HP)] --form--> [API route /api/soal]  --prompt--> [Gemini API]
        |                     (rate limit, validasi JSON)
        | hasil JSON                    |
        v                               v (P2)
[Pembuat .docx di browser]        [Supabase: login, bank soal, kuota]
```

| Bagian | Pilihan | Biaya |
| --- | --- | --- |
| Frontend dan backend | Next.js (App Router) + TypeScript + Tailwind CSS | Gratis |
| Komponen UI | shadcn/ui (distyle ulang sesuai design tokens) | Gratis |
| Model AI | Gemini Flash lewat Google AI Studio; cadangan: Groq | Tier gratis saat MVP |
| Validasi output | Zod | Gratis |
| Pembuat dokumen | Library `docx` (npm) | Gratis |
| Hosting | Vercel Hobby | Gratis |
| Database dan login (P2) | Supabase | Tier gratis |
| Pembatas permintaan | Upstash Redis atau hitungan per IP | Tier gratis |
| Pembayaran (fase 3) | Midtrans | Per transaksi |

## Desain database

MVP tidak butuh database. Mulai P2 pakai Supabase dengan Row Level Security aktif.

**profiles**: `id` (uuid, = auth.users.id), `nama_guru`, `nip`, `nama_sekolah`, `nama_kepsek`, `nip_kepsek`, `logo_url`

**documents**: `id` (uuid), `user_id`, `jenis` (`soal` | `rpm`), `jenjang`, `kelas`, `mapel`, `topik`, `input` (jsonb), `konten` (jsonb), `created_at`

**usage_logs**: `id`, `user_id` atau `ip_hash`, `jenis`, `created_at`

**Billing (fase 3)**

| Tabel | Kolom utama |
| --- | --- |
| subscriptions | user_id, paket, mulai, berakhir, status |
| payments | id, user_id, order_id Midtrans, nominal, metode, status, dibayar_pada |
| quota | user_id, periode (bulan), terpakai, batas, sisa_isi_ulang |

## Desain prompt AI dan format output

Minta AI selalu menjawab dalam JSON dengan skema tetap (`responseSchema` di Gemini), validasi dengan Zod; jika gagal, ulangi sekali sebelum menampilkan error. Simpan template prompt di `lib/prompts/`.

**Contoh prompt generator soal**

```
Anda adalah guru berpengalaman yang menyusun soal ujian untuk sekolah di Indonesia.

Buat {jumlah} soal {jenis} untuk mata pelajaran {mapel}, {jenjang} kelas {kelas}, topik "{topik}".
Tingkat kesulitan: {kesulitan}. Sekitar {porsi_hots}% soal berlevel HOTS (C4–C6).

Aturan:
- Bahasa Indonesia baku yang sesuai usia siswa.
- Pilihan ganda: 4 opsi (A–D), tepat satu jawaban benar, pengecoh masuk akal.
- Setiap soal diberi level kognitif (C1–C6), indikator, dan pembahasan singkat.
- Jangan memakai opsi "semua benar" atau "semua salah".

Jawab hanya dalam JSON sesuai skema.
```

**Skema output soal**

```json
{
  "judul": "Ulangan Harian Fotosintesis",
  "soal": [
    {
      "nomor": 1,
      "jenis": "pilihan_ganda",
      "pertanyaan": "...",
      "opsi": ["A. ...", "B. ...", "C. ...", "D. ..."],
      "jawaban": "B",
      "pembahasan": "...",
      "level": "C2",
      "indikator": "Siswa dapat menjelaskan ..."
    }
  ]
}
```

Kisi-kisi dibuat dari `indikator`, `level`, dan `nomor`, tanpa panggilan AI kedua.

**Skema output RPM** memuat: identitas (satuan pendidikan, mapel, kelas/fase, alokasi waktu), identifikasi peserta didik dan materi, tujuan pembelajaran, praktik pedagogis, kegiatan awal–inti–penutup (memahami, mengaplikasi, merefleksi), serta asesmen awal, proses, dan akhir. Sesuaikan dengan contoh RPM asli dari guru.

## Struktur folder proyek

```
siapajar/
├── app/
│   ├── page.tsx                # Beranda
│   ├── soal/page.tsx           # Form + pratinjau soal
│   ├── rpm/page.tsx            # Form + pratinjau RPM
│   ├── paket/page.tsx          # (fase 3)
│   └── api/
│       ├── soal/route.ts       # Panggil Gemini untuk soal
│       ├── rpm/route.ts        # Panggil Gemini untuk RPM
│       └── payment/webhook/route.ts   # (fase 3) Midtrans
├── components/
├── lib/
│   ├── ai.ts                   # Klien Gemini + retry
│   ├── prompts/soal.ts, rpm.ts
│   ├── schemas.ts              # Skema Zod
│   ├── docx/soal-docx.ts, rpm-docx.ts
│   └── data/mapel.ts           # Daftar jenjang, kelas, mapel
├── docs/                       # File dari zip ini
├── .env.local                  # GEMINI_API_KEY (jangan di-commit)
└── README.md
```

## Timeline 6 minggu

Dengan 1–2 jam per hari, MVP dirilis di akhir minggu ke-4.

| Minggu | Fokus | Pekerjaan |
| --- | --- | --- |
| 1 | Validasi dan prompt | Wawancara 3 guru, kumpulkan contoh RPM dan soal asli, uji prompt di AI Studio |
| 2 | Fondasi aplikasi | Setup Next.js, deploy Vercel, form soal + API route, skema Zod |
| 3 | Generator soal lengkap | Pratinjau dan edit, unduh .docx (soal, kunci, kisi-kisi, kop) |
| 4 | RPM dan rilis MVP | Form/prompt/.docx RPM, batas pemakaian, tampilan HP, rilis |
| 5 | Uji dengan guru | 5–10 guru mencoba, perbaiki prompt dan format, kumpulkan testimoni |
| 6 | P2 dan portofolio | Login Google, bank soal, README, video demo, post LinkedIn |

## Risiko dan mitigasi

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| AI membuat soal atau kunci yang salah | Tinggi | Pratinjau wajib, tombol "Ganti" per soal, catatan "periksa kembali" |
| Format RPM tidak sesuai sekolah | Tinggi | Ambil contoh RPM asli dari 2–3 guru dulu |
| Kuota API gratis habis | Sedang | Batas harian per pengguna, cache, cadangan Groq |
| API key bocor | Tinggi | Hanya di environment variable server |
| Respons AI lambat (10–30 detik) | Sedang | Tampilkan progres, streaming, model Flash |
| Kebijakan kurikulum berubah | Sedang | Template RPM disimpan terpisah |
| Tidak ada yang memakai | Sedang | Validasi sejak minggu 1, sebar di grup KKG/MGMP |

## Model bisnis dan billing

Gratis sampai sekitar 100 guru aktif per bulan; billing dibuka di fase 3 (kira-kira bulan ke-3), paket gratis tetap ada.

### Keputusan terbaru (12 Des 2026): tingkat gratis dan Basic

Tabel paket di bawah adalah draf awal. Arah yang sekarang dipilih menggantikan angka kuota di dalamnya:

| Pengguna | Jatah generate | Catatan |
| --- | --- | --- |
| Tamu (tanpa akun) | 0 | Hanya melihat contoh hasil di landing; "Coba gratis" mengarah ke login |
| Akun gratis (login) | 3 per bulan | Uji coba yang berarti, bukan pemakaian rutin |
| Basic (berbayar) | sekitar 15, angka final menunggu harga | Harga dan isi lain belum ditentukan |
| Paket di atas Basic (nama belum ditentukan) | menunggu harga | Berisi fitur **RPM**; RPM tidak ada di Basic |

RPM (Rencana Pembelajaran Mendalam) hanya masuk paket yang lebih tinggi dari Basic, karena pembuatannya lebih kompleks dan keluarannya jauh lebih panjang (biaya model per dokumen lebih besar dari soal). Basic dan akun gratis hanya mendapat generator soal. Kuota RPM dihitung terpisah dari kuota soal.

Alasan: kuota gratis 15 per minggu membuat guru tidak perlu bayar; kuota tamu per IP merugikan sekolah yang berbagi Wi-Fi; akun memberi email untuk penawaran upgrade.

Yang berubah di kode saat ini dikerjakan (bersamaan dengan billing, bukan sekarang):
- Jendela kuota dari 7 hari menjadi bulanan (rekomendasi: reset tiap tanggal 1). Sekarang `JENDELA_KUOTA_MS` di `lib/akses-soal.ts` = 7 hari.
- Kuota tamu 0, tombol "Coba gratis" di landing menuju login, landing perlu contoh hasil (paket soal jadi dan cuplikan Word).
- Teks landing, FAQ, dan halaman Privasi disesuaikan.
- Referral: bonus dikecilkan atau dibatasi per bulan agar tidak menggantikan Basic; nanti bisa menjadi diskon Basic.
- "Ganti" dan "Edit" per soal tetap tidak memakai jatah generate.

Selama beta, kuota tetap tamu 3 dan login 15 per 7 hari (diatur di Pengaturan admin). Beri label "kuota beta, bisa berubah" supaya penurunan nanti tidak terasa diambil.

| Paket | Harga | Isi |
| --- | --- | --- |
| Gratis | Rp0 | 10 dokumen per bulan, unduh Word, kop sekolah |
| Guru Pro | Rp39.000/bulan atau Rp349.000/tahun (hemat 25%) | 60 dokumen per bulan, PDF, paket soal A/B, bank soal, soal dari PDF materi |
| Isi ulang | Rp20.000 sekali bayar | 15 dokumen, berlaku 90 hari |
| Sekolah | Rp25.000/guru/bulan, min. 10 guru, per semester | Kop seragam, invoice untuk laporan BOS |

### Gambar untuk soal (rencana, paket Pro)

Status: ide, belum dikerjakan. Dikerjakan setelah login, kuota, dan billing jalan, karena butuh pembatasan per pengguna.

**Dua jenis gambar, dikerjakan terpisah**

1. **Diagram otomatis (lebih dulu).** Untuk soal yang gambarnya harus tepat: bangun datar dan bangun ruang, grafik, garis bilangan, tabel, diagram batang, rangkaian listrik sederhana. AI mengeluarkan spesifikasi terstruktur (jenis, ukuran, label), lalu kode kita menggambarnya sebagai SVG lalu PNG. Hasilnya akurat, murah, dan bisa disunting. Generator gambar AI tidak andal untuk ini: sudut, skala, dan tulisan label sering salah.
2. **Ilustrasi AI (menyusul).** Untuk gambar pendukung yang tidak butuh presisi, misalnya benda sehari-hari, hewan, tumbuhan, suasana, tokoh cerita untuk soal SD, IPA, IPS, atau Bahasa. Memakai model gambar (Gemini Image atau sejenis) lewat lapisan penyedia AI yang sama.

**Aturan produk**
- Hanya paket Pro; paket Gratis tetap tanpa gambar.
- Guru memilih soal mana yang diberi gambar (bukan otomatis semua), maksimal 5 gambar per dokumen. Setiap gambar punya tombol "Buat ulang" dan "Hapus", dan pratinjau tampil sebelum diunduh.
- Dihitung sebagai kredit gambar terpisah dari kuota dokumen, supaya biaya tidak menggerus margin.
- Gambar tidak boleh memuat tulisan penting (jawaban atau label yang menentukan soal); label ditulis sebagai teks di dokumen. Tanpa wajah orang nyata; gaya ramah anak untuk SD.
- Gambar disisipkan ke .docx (`ImageRun` di library `docx`) dan ke pratinjau. Tahap awal tanpa penyimpanan: gambar hidup di browser guru sampai diunduh; penyimpanan menyusul bersama bank soal.
- Opsi pilihan ganda bergambar (opsi A–D berupa gambar) ditunda; tata letaknya lebih rumit.

**Perkiraan biaya** (harga model gambar sering berubah dan sumbernya belum dicek ke halaman resmi): sekitar US$0,04 sampai 0,13 per gambar, atau Rp650 sampai 2.200 dengan kurs Rp16.500. Lima gambar per dokumen ≈ Rp3.000 sampai 11.000, jauh lebih mahal daripada teks soal (±Rp270 sampai 530). Karena itu perlu kredit gambar dan batas per dokumen. Cek ulang tarif di https://ai.google.dev/gemini-api/docs/pricing sebelum menetapkan harga.

**Risiko:** gambar salah secara ilmiah (misalnya organ atau rantai makanan keliru), gaya antar-gambar tidak konsisten, dan model gambar dihentikan atau diganti. Mitigasi: pratinjau wajib, diagram penting memakai gambar terprogram, model dipilih lewat konfigurasi, bukan ditulis tetap di kode.

**Biaya AI per dokumen.** ±1.500 token input + 4.000 token output. Tarif berbayar Gemini Flash $0,75 / $3,75 per 1 juta token sampai 31 Des 2026, lalu $1,50 / $7,50 mulai 1 Jan 2027 (https://ai.google.dev/gemini-api/docs/pricing). Asumsi kurs Rp16.500/USD → sekitar Rp270–530 per dokumen. Guru Pro yang menghabiskan 60 dokumen ≈ Rp32.000, masih di bawah Rp39.000. Jika biaya pengguna gratis > 30% pendapatan, turunkan kuota gratis ke 5.

**Privasi.** Di tier gratis Gemini API data dipakai Google untuk memperbaiki produk; di tier berbayar tidak. Pindah ke tier berbayar begitu ada pengguna berbayar.

**Pembayaran: Midtrans.**
- Sejak 1 Okt 2026, MDR QRIS 0% untuk transaksi ≤ Rp100 ribu bagi usaha kecil, menengah, dan besar (https://www.metrotvnews.com/read/kM6C4njO-mdr-qris-gratis-mulai-1-oktober-2026-ini-batas-transaksinya). Paket bulanan dan isi ulang masuk batas ini; paket tahunan kena 0,7%.
- Xendit menambahkan biaya pemrosesan Rp4.000 per transaksi Indonesia (daftar tarif internasional) dan minimum USD 50/bulan, terlalu berat untuk transaksi kecil.
- Cek ulang tarif di halaman resmi gateway sebelum mendaftar.

**Cara kerja langganan**
1. Guru memilih paket → server membuat transaksi Midtrans → layar menampilkan QRIS (batas 15 menit).
2. Midtrans mengirim webhook ke `/api/payment/webhook`; server memverifikasi signature lalu mengaktifkan paket.
3. Tidak diperpanjang otomatis (QRIS tidak mendukung tagihan berulang); pengingat email + di aplikasi H-3.
4. Kuota dihitung per dokumen. "Ganti" per soal tidak mengurangi kuota (maks 10 kali per dokumen).

**Syarat**: gateway biasanya meminta data usaha (KTP, NPWP, NIB, rekening). Urusan pajak: tanyakan konsultan pajak atau akuntan.

**Urutan pengerjaan billing**
1. Fase 3a (2 minggu): tabel kuota, halaman Paket, Midtrans sandbox, webhook.
2. Fase 3b (1 minggu): uji bayar sungguhan nominal kecil, email pengingat, riwayat pembayaran.
3. Fase 4: paket Sekolah via invoice manual dulu.

## Validasi dan portofolio

1. Hubungi 3–5 guru; tanyakan waktu menyusun soal/RPM dan format yang diminta sekolah.
2. Minta contoh RPM dan soal asli (identitas boleh disamarkan).
3. Setelah MVP jadi, minta mereka mencoba langsung dan catat masukan.
4. Sebar ke grup KKG/MGMP.

README portofolio: satu kalimat masalah-solusi + link demo, GIF/video 60 detik, angka pengguna nyata, 2–3 testimoni, diagram arsitektur, tantangan teknis (validasi JSON, prompt, .docx, kuota).

## Checklist minggu ini

- [ ] Tetapkan nama proyek dan cek ketersediaan domain
- [ ] Hubungi 3 guru dan minta contoh RPM serta soal asli
- [ ] Buat API key Gemini di Google AI Studio
- [ ] Coba prompt soal di AI Studio sampai hasilnya konsisten
- [ ] Buat akun GitHub dan Vercel
- [ ] `npx create-next-app@latest siapajar`, deploy halaman kosong ke Vercel
