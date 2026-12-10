# SiapAjar — paket handoff untuk development lokal

Isi zip ini:

```
siapajar-handoff/
├── README.md                  # file ini
├── docs/
│   └── PLANNING.md            # planning lengkap: fitur, arsitektur, prompt, DB, timeline, billing
└── design/
    ├── DESIGN-TOKENS.md       # warna, font, aturan gaya, contoh config Tailwind
    ├── SCREENS.md             # daftar layar dan file sumbernya
    └── screens/*.dc.html      # sumber tiap layar (acuan markup dan style)
```

## Cara pakai

1. Buat proyek: `npx create-next-app@latest siapajar` (TypeScript, Tailwind, App Router).
2. Salin folder `docs/` dan `design/` ke root proyek.
3. Pindahkan token dari `design/DESIGN-TOKENS.md` ke `tailwind.config` dan pasang font di `app/layout.tsx`.
4. Bangun halaman sesuai `design/SCREENS.md`, ikuti urutan minggu di `docs/PLANNING.md`.
5. Kalau memakai asisten AI di editor (Cursor, VS Code + Copilot, Claude Code), arahkan ke `docs/PLANNING.md` dan `design/DESIGN-TOKENS.md` sebagai konteks.

## Catatan soal file `.dc.html`

File di `design/screens/` adalah sumber dari kanvas desain Claude. File ini **tidak bisa dibuka langsung di browser** karena butuh runtime kanvasnya (`support.js`). Pakai sebagai acuan: semua style ditulis inline, jadi warna, ukuran, spasi, dan struktur HTML bisa dibaca dan dipindahkan ke komponen React + Tailwind. Untuk melihat tampilannya, buka kanvas aslinya:

- Desain UI: https://claude.ai/artifact/CRX2562zY4qgaPtoXZNiL1
- Dokumen planning: https://claude.ai/artifact/E85Emk9gUJELoYEVv4d125

Kedua link itu privat sampai Anda membagikannya lewat tombol Share.
