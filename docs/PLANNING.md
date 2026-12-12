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

### Peta fitur tambahan dan paketnya (usulan 12 Des 2026)

Status: ide dan prioritas, belum dikerjakan kecuali disebut "ada". Urutan pengerjaan mengikuti tabel; semua perlu divalidasi ke 5–10 guru sebelum dibangun.

| Fitur | Kelompok | Paket | Usaha | Biaya model | Catatan |
| --- | --- | --- | --- | --- | --- |
| Soal remedial dan pengayaan | Kerjakan dulu | Basic | Kecil | Memakai kuota soal | Dari kisi-kisi yang ada; versi awal tanpa data siswa (guru memilih indikator) |
| Asesmen diagnostik awal bab | Kerjakan dulu | Basic | Kecil | Memakai kuota soal | Mode baru di generator soal |
| Versi soal sederhana untuk siswa berkebutuhan khusus | Kerjakan dulu | Basic | Kecil | Memakai kuota soal | Satu opsi "sederhanakan" di form; tujuan pembelajaran tidak berubah |
| Unduh PDF | Kerjakan dulu | Basic | Kecil | Tanpa model | |
| Paket soal A/B (urutan diacak) | Kerjakan dulu | Basic | Kecil | Tanpa model | Sudah ada di tabel fitur (P2) |
| Beberapa profil sekolah/kop | Kerjakan dulu | Basic (3), Pro (10) | Kecil | Tanpa model | Untuk guru yang mengajar di lebih dari satu sekolah |
| Koreksi LJK lewat kamera HP | Taruhan besar | Basic | Besar | Tanpa model | Pembeda dan pengikat terkuat. Butuh prototipe dan uji dengan lembar sungguhan (cahaya, miring, lecek) sebelum dijanjikan |
| Analisis butir soal (kesukaran, daya beda, pengecoh) | Taruhan besar | Basic | Sedang | Tanpa model | Paling mudah setelah koreksi LJK, atau dari skor yang diinput manual/CSV |
| **RPM** | Inti Pro | Pro | Besar | Besar (keluaran panjang) | Tidak ada di Basic; kuota terpisah dari soal |
| LKPD dari RPM | Setelah RPM | Pro | Kecil | Sedang | |
| Deskripsi rapor | Taruhan besar | Pro, kredit terpisah | Sedang | Per siswa (±Rp150 per siswa, taksiran) | Musiman (akhir semester), paket semester cocok. Data siswa tidak disimpan; nama hanya di browser |
| Soal dari PDF materi, diagram otomatis, ekspor Google Form, ilustrasi AI | Fitur Pro lain | Pro | Beragam | Beragam | Lihat tabel fitur dan bagian "Gambar untuk soal" |
| Koreksi esai dengan rubrik (saran skor AI) | Ditunda | Pro | Besar | Sedang | Sensitif soal keadilan penilaian; setelah produk dasar kuat |
| Kuis online lewat link/QR | Ditunda | — | Besar | — | Aplikasi siswa tersendiri, beban server, pesaing kuat; ekspor Google Form lebih murah |
| Bank soal bersama per MGMP/KKG | Ditunda | — | Besar | — | Baru berguna setelah pengguna ribuan; perlu moderasi dan perhatian hak cipta |
| Slide dari RPM, jurnal mengajar, laporan ke orang tua | Ditunda | — | Sedang | — | Slide ramai pesaing; jurnal kurang pembeda; laporan orang tua berisiko privasi |

**Catatan privasi.** Fitur yang menyangkut data siswa (rapor, LJK, analisis butir) menambah kewajiban privasi. Rancang penyimpanan seminimal mungkin dan perbarui halaman Privasi sebelum fitur diluncurkan, bukan sesudahnya.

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

Arah kuota yang dipilih (tabel paket lengkap ada di subbagian "Usulan paket dan harga" di bawah):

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

### Usulan paket dan harga (12 Des 2026)

Paket prabayar (QRIS tidak mendukung tagihan berulang): bayar satu bulan atau satu semester, tidak ditagih otomatis, pengingat H-3. Angka masih usulan; uji ke guru sebelum ditetapkan.

| | Gratis | Basic | Pro |
| --- | --- | --- | --- |
| Harga | Rp0 | Rp19.000/bulan atau Rp99.000/semester | Rp49.000/bulan atau Rp249.000/semester |
| Generate soal | 3/bulan | 15/bulan | 40/bulan |
| RPM | tidak ada | tidak ada | 8/bulan (perkiraan; ukur dulu setelah RPM jadi) |
| Kunci, pembahasan, kisi-kisi, Ganti, Edit | ya | ya | ya |
| Unduh Word + kop sekolah | ya, dengan tulisan kecil "dibuat dengan SiapAjar" | ya, tanpa tulisan itu | ya, tanpa tulisan itu |
| Riwayat | 5 terakhir | 30 terakhir | 100 terakhir |
| Unduh PDF, paket soal A/B | tidak ada | ya | ya |
| Profil sekolah/kop | 1 | 3 | 10 |
| Remedial/pengayaan, diagnostik, versi sederhana | tidak ada | ya (memakai kuota soal) | ya |
| Koreksi LJK kamera + analisis butir | tidak ada | ya | ya |
| LKPD, deskripsi rapor (kredit terpisah) | tidak ada | tidak ada | ya |
| Soal dari PDF, diagram, ekspor Google Form, ilustrasi AI (kredit gambar terpisah) | tidak ada | tidak ada | ya |
| Sekolah (nanti) | | | sekitar Rp35.000/guru/bulan, minimal 10 guru, invoice, kop seragam, laporan BOS |

**Tanda di dokumen gratis (diputuskan 12 Des 2026).** Dokumen Word paket Gratis diberi tulisan kecil "Dibuat dengan SiapAjar" di footer, bukan watermark besar: kertas ujian tetap layak pakai dan guru tidak berhenti memakainya, tetapi tetap jadi pemasaran bagi guru lain. Basic dan Pro tanpa tulisan itu. Catatan: di Word tulisan ini bisa dihapus guru; kalau nanti perlu pembatas yang lebih kuat, taruh tanda di file PDF (hanya Basic ke atas yang boleh PDF tanpa tanda). Dikerjakan bersama billing, lewat `lib/docx/soal-docx.ts` dan penanda paket di akun; selama beta semua dokumen bersih.

Tamu tanpa akun mendapat 0 generate. Referral (diputuskan 12 Des 2026): pengundang mendapat tambahan jatah soal per teman aktif (dengan batas), hanya untuk paket yang mengizinkan referral (Basic ke atas; Gratis tidak); teman yang diundang mendapat diskon persen (bawaan 30%, diatur admin) untuk pembelian paket pertamanya, semua periode, menggantikan bonus kuota lama.

**Dasar harga.** Biaya satu paket soal ±Rp530 (tarif Gemini berbayar mulai 1 Jan 2027). Basic pada pemakaian penuh (15 soal) ±Rp8.000 dari Rp19.000. Pro pada pemakaian penuh (40 soal ditambah 8 RPM, RPM ditaksir Rp1.500–2.000) ±Rp34.000 dari Rp49.000. Gratis maksimal ±Rp1.600 per akun per bulan. Daya beli: MagicSchool Plus ±US$100 per tahun (https://www.magicschool.ai/pricing), sedangkan guru honorer/swasta di Indonesia bergaji jauh lebih rendah. Harga semester Basic Rp99.000 sengaja di bawah Rp100.000 agar tetap bebas MDR QRIS. Pencarian harga produk sejenis di Indonesia belum menemukan pembanding lokal.

**Urutan peluncuran**
1. Basic dulu: PDF, paket A/B, beberapa kop (kecil, tanpa biaya model) ditambah billing Midtrans. Fitur "kerjakan dulu" lain menyusul.
2. Pro setelah RPM jadi dan biayanya terukur. Sebelum itu tampilkan "Pro segera hadir" di landing (tanpa formulir daftar tunggu; minat diukur dengan bertanya langsung ke guru).
3. LJK, analisis butir, rapor, dan fitur Pro lain ditambahkan bertahap; pelanggan otomatis mendapatkannya. Jangan menjual fitur sebelum jadi.

**Validasi harga.** Tanyakan ke 5–10 guru: dengan fitur ini, apakah Rp19.000 per bulan dibayar, dan di harga berapa terasa terlalu mahal. Ukur juga fitur mana yang paling sering mereka kerjakan atau keluhkan.

**Landing page.** Tambahkan bagian paket/"segera hadir" setelah billing dan harga tervalidasi. Sebelum itu: tampilkan peta fitur "segera hadir" tanpa harga (sudah ada di landing, tanpa formulir daftar tunggu; diputuskan 12 Des 2026 tidak perlu); harga tidak dipasang sebelum divalidasi. Landing juga perlu contoh hasil (paket soal jadi dan cuplikan Word) karena tamu tidak lagi mendapat jatah generate.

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

**Biaya AI per dokumen.** ±1.500 token input + 4.000 token output. Tarif berbayar Gemini Flash $0,75 / $3,75 per 1 juta token sampai 31 Des 2026, lalu $1,50 / $7,50 mulai 1 Jan 2027 (https://ai.google.dev/gemini-api/docs/pricing). Asumsi kurs Rp16.500/USD → sekitar Rp270–530 per dokumen. Hitungan per paket ada di "Dasar harga" pada usulan paket. Jika biaya pengguna gratis > 30% pendapatan, turunkan kuota gratis.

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
