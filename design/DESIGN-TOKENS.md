# SiapAjar — design tokens dan aturan gaya

Kanvas desain asli: https://claude.ai/artifact/CRX2562zY4qgaPtoXZNiL1

Konsep: **alat kerja guru**, yaitu kertas bergaris, pulpen biru, tinta merah koreksi, bulatan LJK, dan formulir resmi. Hindari tampilan "SaaS generik": tanpa kartu membulat, tanpa gradasi, tanpa bayangan lembut, tanpa emoji.

## Warna

| Token | Hex | Dipakai untuk |
| --- | --- | --- |
| `paper` | `#F7F7F4` | Latar utama |
| `ink` | `#14161A` | Teks utama, garis tebal, tombol aktif |
| `ink-soft` | `#3D414A` | Paragraf sekunder |
| `muted` | `#5A5F6B` | Label, metadata (kontras ≥ 4.5:1 di atas paper) |
| `line` | `#C9CED8` | Garis pemisah tipis |
| `bubble` | `#8A8F99` | Bulatan LJK / checkbox yang belum dipilih |
| `desk` | `#E6E8EC` | Latar di belakang pratinjau kertas, item menu aktif |
| `pen-blue` | `#2340B8` | Aksi utama, link, teks yang diisi pengguna |
| `pen-blue-dark` | `#182C82` | Hover link |
| `pen-blue-tint` | `#EEF1FB` | Sorotan soal yang sedang dipilih |
| `red-pen` | `#CC3A2B` | Coretan, label HOTS, badge PRO (pakai hemat) |
| `red-pen-text` | `#B23324` | Teks peringatan kecil |
| `rule` | `#D5DCEA` | Garis buku tulis di hero |
| `margin` | `#E7A29A` | Garis margin merah di hero |
| `white` | `#FFFFFF` | Kertas dokumen, kartu paket unggulan |

## Tipografi

- **Archivo** (Google Fonts, variable `wdth 62..125`, `wght 400..900`): semua teks UI.
  - Judul: `font-weight: 900; font-stretch: 66–72%; text-transform: uppercase; line-height: ~1`.
  - Tombol utama: `800`, `font-stretch: 75%`, uppercase, 17–19 px.
  - Isi: 14.5–16 px, `line-height: 1.45–1.5`.
- **IBM Plex Mono** 400/500/600: label form (`A. JENJANG DAN KELAS`), tanggal, kuota, badge, metadata. 11–13 px, `letter-spacing: 0.4–0.6px`, uppercase.
- **Tinos** (atau Times New Roman): hanya di pratinjau dokumen ujian, supaya mirip hasil cetak Word.

```html
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=IBM+Plex+Mono:wght@400;500;600&family=Tinos:wght@400;700&display=swap" rel="stylesheet">
```

## Bentuk dan garis

- `border-radius: 0` di mana-mana. Pengecualian: bulatan LJK (radio) `50%`.
- Garis struktur `1.5px solid ink`; pemisah ringan `1px solid line`; kartu unggulan `2.5px solid pen-blue`.
- Input: tanpa kotak, hanya garis bawah `2px` (ink; pen-blue saat terisi/fokus).
- Tanpa `box-shadow` dekoratif.

## Komponen kunci

- **Bulatan LJK**: radio 22 px, border `1.8px bubble`; terpilih = isi penuh `ink`. Checkbox = kotak 22 px, terpilih isi `pen-blue`.
- **Segmented control**: kotak bergaris `1.5px ink`, segmen aktif latar `ink` teks putih.
- **Tombol utama**: latar `pen-blue`, tinggi 54 px (HP) / 50 px (desktop), teks kiri + panah kanan.
- **Tombol sekunder**: border `1.5px ink`, latar transparan.
- **Indikator kuota**: 10 kotak kecil 9×14 px; terpakai = isi `ink`, sisa = outline `bubble`.
- **Label level soal**: mono 10.5–11 px; HOTS = latar `red-pen` teks putih, atau di margin kertas sebagai coretan merah miring `rotate(-4deg)`.
- **Bottom bar HP**: menempel di bawah, border atas `1.5px ink`, berisi tombol utama + catatan mono kecil.

## Layout

- HP: lebar 390, padding samping 20 px, target sentuh ≥ 44 px.
- Desktop: sidebar 248 px (border kanan `1.5px ink`) + konten fleksibel; layar Buat soal = form 340–420 px + pratinjau kertas (maks 640 px) di atas latar `desk`.
- Di bawah ~800 px sidebar pindah ke atas (flex-wrap).

## Tailwind (contoh `tailwind.config`)

```js
theme: {
  extend: {
    colors: {
      paper: '#F7F7F4', ink: '#14161A', 'ink-soft': '#3D414A', muted: '#5A5F6B',
      line: '#C9CED8', bubble: '#8A8F99', desk: '#E6E8EC',
      pen: { DEFAULT: '#2340B8', dark: '#182C82', tint: '#EEF1FB' },
      redpen: { DEFAULT: '#CC3A2B', text: '#B23324' },
      rule: '#D5DCEA', margin: '#E7A29A',
    },
    fontFamily: {
      sans: ['Archivo', 'system-ui', 'sans-serif'],
      mono: ['"IBM Plex Mono"', 'monospace'],
      print: ['Tinos', '"Times New Roman"', 'serif'],
    },
    borderRadius: { none: '0' },
  },
}
```
