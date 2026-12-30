import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { Gerak, LandingMotion, Melayang } from "@/components/landing/gerak";
import { Harga } from "@/components/landing/harga";
import { LayarPembuka } from "@/components/landing/layar-pembuka";
import { NavAksi } from "@/components/landing/nav-aksi";
import { Teks } from "@/components/landing/teks";
import { Pengumuman } from "@/components/pengumuman";
import { SITUS_DESKRIPSI, SITUS_NAMA, SITUS_URL } from "@/lib/situs";

// Landing page. Rujukan: canvas "SiapAjar UI", halaman "Landing page".
// Bagian harga memuat paket sungguhan bila penagihan nyala; bila tidak, hanya catatan bahwa harga belum ditetapkan.

const wrap = "mx-auto w-full max-w-[1200px] px-5 md:px-6";
const h2 =
  "text-[clamp(27px,4vw,44px)] leading-[1.1] font-extrabold tracking-[-0.035em] text-balance";
const tombolUtama =
  "inline-flex items-center justify-center gap-2.5 rounded-full bg-pen px-6 py-3.5 text-base font-bold text-white transition-[translate,background-color] duration-200 hover:-translate-y-0.5 hover:bg-pen-dark hover:text-white md:px-7 md:py-[17px] md:text-[17px]";

const MANFAAT = [
  ["Tanpa menulis prompt", "Cukup pilih jenjang, kelas, mata pelajaran, dan topik dari menu. Sisanya disusun SiapAjar."],
  ["Siap diserahkan", "Kop sekolah, identitas guru, dan kolom tanda tangan kepala sekolah sudah tersusun rapi."],
  ["Level soal terukur", "Setiap soal diberi label C1–C6. Anda atur sendiri berapa persen soal HOTS."],
] as const;

const FITUR: { judul: string; isi: string }[] = [
  { judul: "RPM Pembelajaran Mendalam", isi: "Tempel CP, pilih 1 sampai 4 pertemuan. Tujuan, langkah awal–inti–penutup, dan asesmen dengan rubrik tersusun. Bisa Anda edit, lalu diunduh sebagai Word atau PDF. Dari RPM itu, lembar kerja murid (LKPD) bisa dibuat per pertemuan." },
  { judul: "Pilihan ganda, isian, esai", isi: "Campur jenis soal dalam satu dokumen, dengan pengecoh yang masuk akal." },
  { judul: "Kunci jawaban dan pembahasan", isi: "Dibuat bersamaan dengan soal, siap dibagikan setelah ujian." },
  { judul: "Kisi-kisi otomatis", isi: "Tabel level kognitif dan nomor soal tersusun sendiri dari soal yang dibuat." },
  { judul: "Remedial dan pengayaan", isi: "Dari ujian yang sudah jadi, buat set remedial yang lebih mudah dan bertahap, atau pengayaan yang lebih menantang, dengan indikator yang sama." },
  { judul: "Ganti dan edit tiap soal", isi: "Kurang cocok? Minta soal pengganti dengan arahan Anda, atau ubah teksnya sendiri." },
  { judul: "Riwayat di akun Anda", isi: "Soal yang sudah dibuat tersimpan di akun, siap dibuka dan diunduh lagi kapan saja." },
  { judul: "Mapel apa pun, SD sampai SMK", isi: "Pilih dari daftar, atau tulis sendiri mapel kejuruan, muatan lokal, dan madrasah." },
  { judul: "Paket soal A/B", isi: "Urutan soal dan opsi diacak menjadi Paket B, supaya siswa yang duduk bersebelahan tidak saling menyontek." },
  { judul: "Unduh Word atau PDF", isi: "Word untuk diedit lagi, PDF untuk langsung dicetak. Isinya sama: kop, soal, kunci, dan kisi-kisi." },
  { judul: "Kop sekolah tersimpan", isi: "Simpan data sekolah dan tanda tangan sekali, lalu pakai di setiap dokumen. Bisa beberapa profil kop." },
];

const SEGERA = [
  ["Koreksi LJK lewat kamera HP", "Foto lembar jawaban siswa, nilai keluar otomatis dari kunci soal yang Anda buat."],
  ["Analisis butir soal", "Tingkat kesukaran, daya beda, dan pengecoh dihitung otomatis; soal yang perlu diperbaiki ditandai."],
  ["Deskripsi rapor", "Kalimat deskripsi per siswa yang personal dan tidak seragam, dari nilai dan catatan singkat."],
  ["LKPD dari RPM", "Lembar kerja siswa lengkap dengan aktivitas dan pertanyaan pemantik."],
  ["Soal remedial dan pengayaan", "Soal baru untuk indikator yang belum tuntas, dan soal HOTS bagi yang sudah tuntas."],
] as const;

const FAQ: readonly (readonly [ReactNode, ReactNode])[] = [
  ["Apakah soal buatan AI pasti benar?", "Tidak selalu. Karena itu setiap hasil tampil dulu untuk diperiksa, lengkap dengan kunci dan pembahasannya. Baca dulu sebelum dipakai di kelas."],
  [
    "Apakah saya harus membuat akun?",
    <Teks
      key="akun"
      beta="Tidak untuk mencoba. Tanpa akun Anda tetap bisa membuat soal dengan batas mingguan yang lebih kecil. Masuk dengan Google atau email untuk batas yang lebih besar dan untuk menyimpan data kop sekolah."
      tamu="Tidak untuk mencoba. Tanpa akun Anda tetap bisa membuat soal dengan batas yang kecil. Masuk dengan Google atau email untuk mendapat paket Gratis, menyimpan riwayat soal, dan mengisi kop sekolah otomatis."
      akun="Ya, perlu akun. Daftar gratis dengan Google atau email, lalu Anda mendapat paket Gratis, riwayat soal tersimpan, dan kop sekolah yang terisi otomatis."
    />,
  ],
  ["Mata pelajaran apa saja yang bisa dibuat?", "Jenjang SD, SMP, SMA, dan SMK. Pilih dari daftar mata pelajaran, atau ketik sendiri bila mapel Anda tidak ada, misalnya mapel kejuruan."],
  [
    <Teks key="t" beta="Bagaimana kalau batas mingguan habis?" tamu="Bagaimana kalau jatah soal habis?" akun="Bagaimana kalau jatah soal habis?" />,
    <Teks
      key="j"
      beta="Batas terisi lagi 7 hari setelah pemakaian pertama. Dokumen yang sudah diunduh tetap milik Anda."
      tamu="Jatah akun terisi lagi 30 hari setelah pemakaian pertama. Butuh lebih banyak? Naik ke paket berbayar kapan saja. Dokumen yang sudah diunduh tetap milik Anda."
      akun="Jatah akun terisi lagi 30 hari setelah pemakaian pertama. Butuh lebih banyak? Naik ke paket berbayar kapan saja. Dokumen yang sudah diunduh tetap milik Anda."
    />,
  ],
  ["Apa saja yang sudah bisa dipakai, dan apa yang menyusul?", "Sudah bisa: pembuatan soal ujian lengkap dengan kunci dan kisi-kisi, Paket A/B, unduhan Word dan PDF, serta RPM (unduhan Word dan PDF, tersimpan di riwayat). Fitur lain ada di bagian Segera hadir."],
] as const;

function Centang({ c = "#fff", s = 18 }: { c?: string; s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

const Bulatan = ({ on = false }: { on?: boolean }) => (
  <span aria-hidden="true" className={`size-4 shrink-0 rounded-full ${on ? "bg-pen" : "box-border border-[1.5px] border-bubble"}`} />
);

export const metadata: Metadata = { alternates: { canonical: "/" } };

// Data terstruktur untuk mesin pencari. Tanpa harga atau penilaian: keduanya belum tetap, jadi tidak dicantumkan.
const DATA_TERSTRUKTUR = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: SITUS_NAMA,
  url: SITUS_URL,
  description: SITUS_DESKRIPSI,
  applicationCategory: "EducationalApplication",
  operatingSystem: "Web",
  inLanguage: "id-ID",
  audience: { "@type": "EducationalAudience", educationalRole: "teacher" },
};

export default function Landing() {
  return (
    <LandingMotion>
    <script
      type="application/ld+json"
      // "<" di-escape agar isi JSON tidak bisa menutup tag script.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(DATA_TERSTRUKTUR).replace(/</g, "\\u003c") }}
    />
    <div className="flex-1 overflow-x-clip bg-white font-logo text-ink">
      <LayarPembuka />
      <Pengumuman />
      <div role="note" className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-0.5 bg-pen-tint px-5 py-2 text-center text-[13px] leading-snug">
        <span className="font-mono text-xs font-bold tracking-[0.5px] text-redpen-text uppercase">Tahap pengembangan</span>
        <Teks
          beta="SiapAjar masih diuji dan gratis dipakai. Periksa hasilnya sebelum dipakai di kelas."
          tamu="SiapAjar masih diuji. Periksa hasilnya sebelum dipakai di kelas."
          akun="SiapAjar masih diuji. Periksa hasilnya sebelum dipakai di kelas."
        />
      </div>

      {/* NAV */}
      <header className="border-b border-[#ECEEF2]">
        <div className={`${wrap} flex items-center justify-between gap-3 py-3 md:flex-wrap md:gap-4 md:py-[18px]`}>
          <Link href="/" aria-label="SiapAjar, beranda" className="flex text-ink hover:text-ink">
            <Logo size={30} />
          </Link>
          <nav aria-label="Menu" className="hidden gap-7 text-[15px] font-semibold md:flex">
            <a href="#fitur" className="text-ink-soft hover:text-pen">Fitur</a>
            <a href="#cara" className="text-ink-soft hover:text-pen">Cara kerja</a>
            <a href="#segera" className="text-ink-soft hover:text-pen">Segera hadir</a>
            <a href="#harga" className="text-ink-soft hover:text-pen">Harga</a>
            <a href="#faq" className="text-ink-soft hover:text-pen">Tanya jawab</a>
          </nav>
          <NavAksi />
        </div>
      </header>

      {/* HERO */}
      <section className={`${wrap} flex flex-wrap items-center gap-9 pt-7 pb-12 md:gap-14 md:pt-16 md:pb-20 lg:pt-[72px]`}>
        <div className="min-w-0 flex-[1_1_460px]">
          <Gerak saatMuat>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#E8ECFB] px-3.5 py-[7px] text-sm font-semibold text-pen">
              <span aria-hidden="true" className="size-2 rounded-full bg-pen" />
              Untuk guru SD, SMP, SMA, dan SMK
            </p>
          </Gerak>
          <Gerak saatMuat delay={0.1}>
            <h1 className="text-[clamp(34px,5vw,62px)] leading-[1.05] font-extrabold tracking-[-0.04em] text-balance">
              Soal ujian siap cetak dalam hitungan menit.
            </h1>
          </Gerak>
          <Gerak saatMuat delay={0.22}>
            <p className="mt-4 max-w-[540px] text-base leading-[1.55] text-ink-soft md:mt-[22px] md:text-[19px]">
              Pilih kelas dan topik, periksa hasilnya, lalu unduh dokumen Word lengkap dengan kunci jawaban, kisi-kisi, dan kop sekolah.
            </p>
          </Gerak>
          <Gerak saatMuat delay={0.34} className="mt-6 flex flex-wrap gap-3 md:mt-8">
            <Link href="/soal" className={tombolUtama}>
              Coba gratis sekarang
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </Link>
            <a href="#cara" className="hidden items-center rounded-full bg-[#F3F4F7] px-[26px] py-[17px] text-[17px] font-bold text-ink hover:bg-[#E8EAEF] hover:text-ink sm:inline-flex">
              Lihat cara kerjanya
            </a>
          </Gerak>
          <Gerak saatMuat delay={0.45}>
            <p className="mt-3 text-sm text-muted md:mt-[18px] md:text-[14.5px]">
              <Teks
                beta="Gratis selama masa pengembangan. Tanpa kartu kredit, tanpa akun untuk mencoba."
                tamu="Mulai gratis dengan paket Gratis. Tanpa kartu kredit, tanpa akun untuk mencoba."
                akun="Daftar gratis dan mulai dengan paket Gratis. Tanpa kartu kredit."
              />
            </p>
          </Gerak>
        </div>

        {/* Ilustrasi dokumen */}
        <Gerak saatMuat dari="kanan" delay={0.15} durasi={0.9} className="min-w-0 flex-[1_1_460px]">
        <div aria-hidden="true" className="relative box-border rounded-[28px] bg-pen px-4 pt-6 pb-20 md:min-h-[480px] md:px-9 md:pt-11 md:pb-[100px]">
          <Gerak saatMuat dari="skala" delay={0.5} className="relative -rotate-2 rounded-[14px] bg-white py-5 pr-4 pl-[46px] md:py-[26px] md:pr-7 shadow-[0_24px_48px_rgba(10,20,70,0.28)]">
            <div className="text-center text-[13px] font-extrabold tracking-[0.02em]">SMP NEGERI 2 SLEMAN</div>
            <div className="mt-0.5 text-center text-[11.5px] text-muted">Ulangan Harian · IPA Kelas 8 · Fotosintesis</div>
            <div className="mt-3 mb-4 h-0.5 bg-ink" />
            <div className="flex flex-col gap-4 text-[13.5px] leading-normal">
              <Gerak saatMuat delay={0.95} className="relative">
                <span className="absolute top-px -left-[38px] rounded-[5px] bg-[#E8ECFB] px-[5px] py-0.5 text-[10.5px] font-bold text-pen">C1</span>
                1. Pada tumbuhan, fotosintesis terutama terjadi di bagian…
                <div className="mt-2 flex flex-wrap gap-4">
                  <span className="flex items-center gap-1.5"><Bulatan />Akar</span>
                  <span className="flex items-center gap-1.5 font-bold"><Bulatan on />Daun</span>
                  <span className="flex items-center gap-1.5"><Bulatan />Batang</span>
                  <span className="flex items-center gap-1.5"><Bulatan />Bunga</span>
                </div>
              </Gerak>
              <Gerak saatMuat delay={1.25} className="relative">
                <span className="absolute top-px -left-10 rounded-[5px] bg-[#FBEFC4] px-[5px] py-0.5 text-[10.5px] font-bold text-[#7A4B00]">C4</span>
                2. Tanaman di ruang gelap tampak pucat setelah seminggu. Penyebab yang paling tepat adalah…
                <div className="mt-2 flex flex-col gap-1.5">
                  <span className="flex items-center gap-1.5"><Bulatan />Tanaman kekurangan air</span>
                  <span className="flex items-center gap-1.5 font-bold"><Bulatan on />Klorofil tidak terbentuk tanpa cahaya</span>
                </div>
              </Gerak>
              <Gerak saatMuat delay={1.55} className="relative hidden md:block">
                <span className="absolute top-px -left-[38px] rounded-[5px] bg-[#E8ECFB] px-[5px] py-0.5 text-[10.5px] font-bold text-pen">C2</span>
                3. Hasil dari proses fotosintesis adalah…
                <div className="mt-2 flex flex-col gap-1.5">
                  <span className="flex items-center gap-1.5 font-bold"><Bulatan on />Glukosa dan oksigen</span>
                  <span className="flex items-center gap-1.5"><Bulatan />Karbon dioksida dan air</span>
                </div>
              </Gerak>
            </div>
          </Gerak>
          <Gerak saatMuat dari="skala" delay={1.9} durasi={0.5} className="absolute bottom-[26px] -left-[18px]">
            <Melayang jarak={7} durasi={4.2} className="flex items-center gap-3 rounded-[16px] bg-white px-[18px] py-3.5 shadow-[0_14px_30px_rgba(10,20,70,0.22)]">
              <span className="flex size-9 items-center justify-center rounded-full bg-[#E3F4EA]"><Centang c="#1F7A4D" /></span>
              <span className="flex flex-col"><span className="text-sm font-bold">20 soal siap</span><span className="text-[12.5px] text-muted">Kunci dan kisi-kisi ikut dibuat</span></span>
            </Melayang>
          </Gerak>
          <Gerak saatMuat dari="skala" delay={2.15} durasi={0.5} className="absolute -bottom-5 right-[22px]">
            <Melayang jarak={6} durasi={3.6} delay={0.8} className="flex items-center gap-2 rounded-full bg-[#F7D774] px-5 py-[13px] text-[14.5px] font-extrabold shadow-[0_10px_22px_rgba(10,20,70,0.2)]">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#14161A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>
              Unduh .docx
            </Melayang>
          </Gerak>
        </div>
        </Gerak>
      </section>

      {/* MANFAAT */}
      <section className="bg-[#F6F7FA]">
        <div className={`${wrap} grid gap-5 py-9 md:grid-cols-3 md:gap-9 md:py-14`}>
          {MANFAAT.map(([judul, isi], i) => (
            <Gerak key={judul} delay={i * 0.1}>
              <h2 className="mb-1 text-lg font-extrabold tracking-[-0.02em] md:mb-2 md:text-xl">{judul}</h2>
              <p className="text-[15px] leading-[1.55] text-ink-soft md:text-base md:leading-[1.6]">{isi}</p>
            </Gerak>
          ))}
        </div>
      </section>

      {/* CARA KERJA */}
      <section id="cara" className={`${wrap} scroll-mt-4 pt-14 pb-10 md:pt-24 md:pb-[72px]`}>
        <Gerak><h2 className={`${h2} max-w-[640px]`}>Tiga langkah, dari topik sampai kertas ujian.</h2></Gerak>
        <div className="mt-7 grid gap-3 md:mt-11 md:grid-cols-3 md:gap-5">
          {[
            { n: 1, judul: "Isi form singkat", isi: "Pilih kelas, mapel, topik, jenis dan jumlah soal.", contoh: (
              <div className="flex flex-col gap-2.5 text-sm">
                <div className="flex justify-between gap-3"><span className="text-muted">Kelas</span><b>SMP 8</b></div>
                <div className="flex justify-between gap-3"><span className="text-muted">Topik</span><b className="text-pen">Fotosintesis</b></div>
                <div className="flex justify-between gap-3"><span className="text-muted">Jumlah</span><b>20 soal · HOTS 30%</b></div>
              </div>) },
            { n: 2, judul: "Periksa hasilnya", isi: "Baca tiap soal beserta kunci dan pembahasannya sebelum diunduh.", contoh: (
              <div className="flex items-center gap-3 text-sm">
                <span className="flex-1">2. Penyebab tanaman di ruang gelap tampak pucat…</span>
                <span className="rounded-[5px] bg-[#FBEFC4] px-[5px] py-0.5 text-[10.5px] font-bold text-[#7A4B00]">C4</span>
              </div>) },
            { n: 3, judul: "Unduh dan cetak", isi: "Satu file Word berisi soal, kunci jawaban, dan kisi-kisi.", contoh: (
              <div className="flex items-center gap-3 text-sm">
                <span className="box-border flex h-[42px] w-[34px] items-end justify-center rounded-[6px] bg-pen pb-1.5 text-[10px] font-extrabold text-white">DOCX</span>
                <span className="flex flex-col"><b>UH Fotosintesis.docx</b><span className="text-muted">Soal · Kunci · Kisi-kisi</span></span>
              </div>) },
          ].map((l, i) => (
            <Gerak key={l.n} delay={i * 0.12} className="rounded-[22px] border border-[#E3E5EA] p-5 transition-[translate,border-color] duration-200 hover:-translate-y-1 flex gap-3.5 hover:border-pen md:block md:p-7">
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-pen text-sm font-extrabold text-white md:size-10 md:text-base">{l.n}</span>
              <div className="min-w-0 md:contents">
              <h3 className="mb-1 text-xl font-extrabold tracking-[-0.02em] md:mt-[18px] md:mb-2 md:text-[21px]">{l.judul}</h3>
              <p className="text-[15px] leading-[1.55] text-ink-soft md:mb-5 md:text-base md:leading-[1.6]">{l.isi}</p>
              </div>
              <div aria-hidden="true" className="hidden rounded-[14px] bg-[#F6F7FA] p-4 md:block">{l.contoh}</div>
            </Gerak>
          ))}
        </div>
      </section>

      {/* FITUR */}
      <section id="fitur" className="scroll-mt-4 bg-[#0F1A4A] text-white">
        <div className={`${wrap} py-14 md:py-24`}>
          <Gerak><h2 className={`${h2} max-w-[680px]`}>Semua perangkat ujian, bukan hanya soal.</h2></Gerak>
          <div className="mt-7 grid gap-px overflow-hidden md:mt-11 rounded-[22px] bg-[#26336B] md:grid-cols-2 lg:grid-cols-3">
            {FITUR.map((f, i) => (
              <Gerak key={f.judul} delay={(i % 3) * 0.08} className="bg-[#0F1A4A] px-5 py-4 md:p-[30px]">
                <h3 className="mb-1 flex flex-wrap items-center gap-2 text-[17px] leading-tight font-bold md:mb-2 md:gap-2.5 md:text-xl">
                  {f.judul}
                </h3>
                <p className="text-[14.5px] leading-[1.55] text-[#C4CCEB] md:text-[15.5px] md:leading-[1.6]">{f.isi}</p>
              </Gerak>
            ))}
          </div>
        </div>
      </section>

      {/* SEGERA HADIR */}
      <section id="segera" className={`${wrap} scroll-mt-4 py-14 md:py-24`}>
        <Gerak>
          <p className="mb-3 inline-block rounded-full bg-[#F7D774] px-3 py-1 text-[12.5px] font-bold text-ink">Segera hadir</p>
          <h2 className={`${h2} max-w-[720px]`}>Yang sedang kami siapkan berikutnya.</h2>
          <p className="mt-3 max-w-[640px] text-[15px] leading-[1.55] text-ink-soft md:mt-4 md:text-[17px] md:leading-[1.6]">
            Fitur-fitur ini belum bisa dipakai hari ini. Kami kerjakan bertahap, mulai dari yang paling sering dibutuhkan guru.
          </p>
        </Gerak>
        <div className="mt-6 grid gap-2.5 md:mt-9 md:grid-cols-2 md:gap-3 lg:grid-cols-3">
          {SEGERA.map(([judul, isi], i) => (
            <Gerak key={judul} delay={(i % 3) * 0.08} className="rounded-[18px] border-2 border-[#E3E5EA] bg-white p-4 md:p-5">
              <h3 className="mb-1 text-base leading-tight font-bold md:text-[17px]">{judul}</h3>
              <p className="text-[14px] leading-[1.5] text-ink-soft">{isi}</p>
            </Gerak>
          ))}
        </div>
      </section>

      {/* HARGA: hanya catatan, harga belum ditetapkan */}
      <section id="harga" className={`${wrap} scroll-mt-4 py-14 md:py-24`}>
        <Gerak><h2 className={h2}>Harga</h2></Gerak>
        <Harga>
          <Gerak delay={0.1} className="mt-5 flex flex-wrap items-center justify-between gap-5 rounded-[22px] border-2 border-pen bg-[#F5F7FE] p-5 md:mt-8 md:gap-6 md:p-8">
            <div className="max-w-[640px]">
              <p className="mb-3 inline-block rounded-full bg-pen px-3 py-1 text-[12.5px] font-bold text-white">Masih pengembangan</p>
              <p className="text-[22px] leading-snug font-extrabold tracking-[-0.02em]">Harga belum ditetapkan.</p>
              <p className="mt-2 text-[15px] leading-[1.55] text-ink-soft md:text-[17px] md:leading-[1.6]">
                SiapAjar masih dalam tahap pengembangan, jadi untuk sekarang gratis dipakai dengan batas mingguan. Rincian paket dan harganya akan kami umumkan di sini begitu sudah siap.
              </p>
            </div>
            <Link href="/soal" className={tombolUtama}>Coba gratis sekarang</Link>
          </Gerak>
        </Harga>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-4 bg-[#F6F7FA]">
        <div className="mx-auto w-full max-w-[820px] px-5 py-14 md:px-6 md:py-[88px]">
          <Gerak><h2 className={`${h2} mb-5 md:mb-8`}>Tanya jawab</h2></Gerak>
          <div className="flex flex-col gap-2.5 md:gap-3">
            {FAQ.map(([tanya, jawab], i) => (
              <Gerak key={i} delay={i * 0.07}>
              <details className="group rounded-[18px] bg-white px-5 py-4 md:px-[26px] md:py-[22px]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-bold md:text-lg [&::-webkit-details-marker]:hidden">
                  {tanya}
                  <span aria-hidden="true" className="text-[26px] leading-none font-normal text-pen transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="faq-isi mt-2.5 text-[15px] leading-[1.6] text-ink-soft md:mt-3 md:text-base md:leading-[1.65]">{jawab}</p>
              </details>
              </Gerak>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className={`${wrap} py-10 md:py-[88px]`}>
        <Gerak dari="skala" durasi={0.7} className="relative flex flex-wrap items-center justify-between gap-8 overflow-hidden rounded-[32px] bg-pen p-[clamp(26px,6vw,72px)]">
          <svg width="260" height="260" viewBox="0 0 100 100" aria-hidden="true" className="absolute -top-[50px] -right-10 opacity-[0.12]">
            <path d="M50 94 L20 52 C20 30 33 10 50 10 C67 10 80 30 80 52 Z" fill="#fff" />
          </svg>
          <h2 className="relative max-w-[620px] text-[clamp(25px,4vw,46px)] leading-[1.1] font-extrabold tracking-[-0.035em] text-white">
            Ulangan besok pagi? Biar soalnya beres malam ini.
          </h2>
          <Link href="/soal" className="relative rounded-full bg-[#F7D774] px-6 py-3.5 text-base font-extrabold text-ink md:px-[30px] md:py-[18px] md:text-[17px] hover:bg-[#F2CB57] hover:text-ink">
            Coba gratis sekarang
          </Link>
        </Gerak>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#ECEEF2]">
        <div className={`${wrap} flex flex-wrap items-center justify-between gap-3 pt-6 pb-8 md:gap-5 md:pt-9 md:pb-11`}>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <Logo size={26} />
            <span className="ml-2.5 text-sm text-muted">Dibuat di Indonesia untuk guru Indonesia.</span>
          </div>
          <nav aria-label="Tautan bawah" className="flex flex-wrap gap-6 text-[14.5px]">
            <Link href="/privasi" className="text-ink-soft hover:text-pen">Kebijakan privasi</Link>
            <span className="text-muted">© 2026 Dimas Andhika. Hak cipta dilindungi.</span>
          </nav>
        </div>
      </footer>
    </div>
    </LandingMotion>
  );
}
