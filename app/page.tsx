import Link from "next/link";
import { Logo } from "@/components/logo";
import { Gerak, LandingMotion, Melayang } from "@/components/landing/gerak";
import { NavAksi } from "@/components/landing/nav-aksi";
import { Pengumuman } from "@/components/pengumuman";

// Landing page. Rujukan: canvas "SiapAjar UI", halaman "Landing page".
// Bagian harga sengaja hanya berisi catatan: harga belum ditetapkan (masih tahap pengembangan).

const wrap = "mx-auto w-full max-w-[1200px] px-6";
const h2 =
  "text-[clamp(32px,4vw,44px)] leading-[1.1] font-extrabold tracking-[-0.035em] text-balance";
const tombolUtama =
  "inline-flex items-center justify-center gap-2.5 rounded-full bg-pen px-7 py-[17px] text-[17px] font-bold text-white transition-[translate,background-color] duration-200 hover:-translate-y-0.5 hover:bg-pen-dark hover:text-white";

const MANFAAT = [
  ["Tanpa menulis prompt", "Cukup pilih jenjang, kelas, mata pelajaran, dan topik dari menu. Sisanya disusun SiapAjar."],
  ["Siap diserahkan", "Kop sekolah, identitas guru, dan kolom tanda tangan kepala sekolah sudah tersusun rapi."],
  ["Level soal terukur", "Setiap soal diberi label C1–C6. Anda atur sendiri berapa persen soal HOTS."],
] as const;

const FITUR: { judul: string; isi: string; segera?: boolean }[] = [
  { judul: "Pilihan ganda, isian, esai", isi: "Campur jenis soal dalam satu dokumen, dengan pengecoh yang masuk akal." },
  { judul: "Kunci jawaban dan pembahasan", isi: "Dibuat bersamaan dengan soal, siap dibagikan setelah ujian." },
  { judul: "Kisi-kisi otomatis", isi: "Tabel level kognitif dan nomor soal tersusun sendiri dari soal yang dibuat." },
  { judul: "RPM Pembelajaran Mendalam", isi: "Tujuan, kegiatan awal–inti–penutup, dan asesmen dalam format yang bisa disesuaikan.", segera: true },
  { judul: "Bank soal pribadi", isi: "Simpan, cari, dan pakai ulang soal untuk semester berikutnya.", segera: true },
  { judul: "Paket soal A/B", isi: "Urutan soal dan opsi diacak, supaya siswa tidak saling menyontek.", segera: true },
];

const FAQ = [
  ["Apakah soal buatan AI pasti benar?", "Tidak selalu. Karena itu setiap hasil tampil dulu untuk diperiksa, lengkap dengan kunci dan pembahasannya. Baca dulu sebelum dipakai di kelas."],
  ["Apakah saya harus membuat akun?", "Tidak untuk mencoba. Tanpa akun Anda tetap bisa membuat soal dengan batas harian yang lebih kecil. Masuk dengan Google atau email untuk batas yang lebih besar dan untuk menyimpan data kop sekolah."],
  ["Mata pelajaran apa saja yang bisa dibuat?", "Jenjang SD, SMP, SMA, dan SMK. Pilih dari daftar mata pelajaran, atau ketik sendiri bila mapel Anda tidak ada, misalnya mapel kejuruan."],
  ["Bagaimana kalau batas harian habis?", "Batas terisi lagi dalam 24 jam. Dokumen yang sudah diunduh tetap milik Anda."],
  ["Kapan RPM dan bank soal tersedia?", "Keduanya sedang disiapkan. Saat ini yang sudah bisa dipakai adalah pembuatan soal ujian lengkap dengan kunci dan kisi-kisi."],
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

export default function Landing() {
  return (
    <LandingMotion>
    <div className="flex-1 overflow-x-clip bg-white font-logo text-ink">
      <Pengumuman />
      <div role="note" className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-0.5 bg-pen-tint px-5 py-2 text-center text-[13px] leading-snug">
        <span className="font-mono text-xs font-bold tracking-[0.5px] text-redpen-text uppercase">Tahap pengembangan</span>
        <span>SiapAjar masih diuji dan gratis dipakai. Periksa hasilnya sebelum dipakai di kelas.</span>
      </div>

      {/* NAV */}
      <header className="border-b border-[#ECEEF2]">
        <div className={`${wrap} flex flex-wrap items-center justify-between gap-4 py-[18px]`}>
          <Link href="/" aria-label="SiapAjar, beranda" className="flex text-ink hover:text-ink">
            <Logo size={32} />
          </Link>
          <nav aria-label="Menu" className="hidden gap-7 text-[15px] font-semibold md:flex">
            <a href="#fitur" className="text-ink-soft hover:text-pen">Fitur</a>
            <a href="#cara" className="text-ink-soft hover:text-pen">Cara kerja</a>
            <a href="#harga" className="text-ink-soft hover:text-pen">Harga</a>
            <a href="#faq" className="text-ink-soft hover:text-pen">Tanya jawab</a>
          </nav>
          <NavAksi />
        </div>
      </header>

      {/* HERO */}
      <section className={`${wrap} flex flex-wrap items-center gap-14 pt-16 pb-20 lg:pt-[72px]`}>
        <div className="min-w-0 flex-[1_1_460px]">
          <Gerak saatMuat>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-[#E8ECFB] px-3.5 py-[7px] text-sm font-semibold text-pen">
              <span aria-hidden="true" className="size-2 rounded-full bg-pen" />
              Untuk guru SD, SMP, SMA, dan SMK
            </p>
          </Gerak>
          <Gerak saatMuat delay={0.1}>
            <h1 className="text-[clamp(40px,5vw,62px)] leading-[1.05] font-extrabold tracking-[-0.04em] text-balance">
              Soal ujian dan RPM, siap cetak dalam hitungan menit.
            </h1>
          </Gerak>
          <Gerak saatMuat delay={0.22}>
            <p className="mt-[22px] max-w-[540px] text-[19px] leading-[1.55] text-ink-soft">
              Pilih kelas dan topik, periksa hasilnya, lalu unduh dokumen Word lengkap dengan kunci jawaban, kisi-kisi, dan kop sekolah.
            </p>
          </Gerak>
          <Gerak saatMuat delay={0.34} className="mt-8 flex flex-wrap gap-3">
            <Link href="/soal" className={tombolUtama}>
              Coba gratis sekarang
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </Link>
            <a href="#cara" className="inline-flex items-center rounded-full bg-[#F3F4F7] px-[26px] py-[17px] text-[17px] font-bold text-ink hover:bg-[#E8EAEF] hover:text-ink">
              Lihat cara kerjanya
            </a>
          </Gerak>
          <Gerak saatMuat delay={0.45}>
            <p className="mt-[18px] text-[14.5px] text-muted">Gratis selama masa pengembangan. Tanpa kartu kredit, tanpa akun untuk mencoba.</p>
          </Gerak>
        </div>

        {/* Ilustrasi dokumen */}
        <Gerak saatMuat dari="kanan" delay={0.15} durasi={0.9} className="min-w-0 flex-[1_1_460px]">
        <div aria-hidden="true" className="relative box-border min-h-[480px] rounded-[28px] bg-pen px-9 pt-11 pb-[100px]">
          <Gerak saatMuat dari="skala" delay={0.5} className="relative -rotate-2 rounded-[14px] bg-white py-[26px] pr-7 pl-[46px] shadow-[0_24px_48px_rgba(10,20,70,0.28)]">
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
              <Gerak saatMuat delay={1.55} className="relative">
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
        <div className={`${wrap} grid gap-9 py-14 md:grid-cols-3`}>
          {MANFAAT.map(([judul, isi], i) => (
            <Gerak key={judul} delay={i * 0.1}>
              <h2 className="mb-2 text-xl font-extrabold tracking-[-0.02em]">{judul}</h2>
              <p className="text-base leading-[1.6] text-ink-soft">{isi}</p>
            </Gerak>
          ))}
        </div>
      </section>

      {/* CARA KERJA */}
      <section id="cara" className={`${wrap} scroll-mt-4 pt-24 pb-[72px]`}>
        <Gerak><h2 className={`${h2} max-w-[640px]`}>Tiga langkah, dari topik sampai kertas ujian.</h2></Gerak>
        <div className="mt-11 grid gap-5 md:grid-cols-3">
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
            <Gerak key={l.n} delay={i * 0.12} className="rounded-[22px] border border-[#E3E5EA] p-7 transition-[translate,border-color] duration-200 hover:-translate-y-1 hover:border-pen">
              <span className="inline-flex size-10 items-center justify-center rounded-full bg-pen font-extrabold text-white">{l.n}</span>
              <h3 className="mt-[18px] mb-2 text-[21px] font-extrabold tracking-[-0.02em]">{l.judul}</h3>
              <p className="mb-5 text-base leading-[1.6] text-ink-soft">{l.isi}</p>
              <div aria-hidden="true" className="rounded-[14px] bg-[#F6F7FA] p-4">{l.contoh}</div>
            </Gerak>
          ))}
        </div>
      </section>

      {/* FITUR */}
      <section id="fitur" className="scroll-mt-4 bg-[#0F1A4A] text-white">
        <div className={`${wrap} py-24`}>
          <Gerak><h2 className={`${h2} max-w-[680px]`}>Semua perangkat ujian, bukan hanya soal.</h2></Gerak>
          <div className="mt-11 grid gap-px overflow-hidden rounded-[22px] bg-[#26336B] md:grid-cols-2 lg:grid-cols-3">
            {FITUR.map((f, i) => (
              <Gerak key={f.judul} delay={(i % 3) * 0.08} className="bg-[#0F1A4A] p-[30px]">
                <h3 className="mb-2 flex flex-wrap items-center gap-2.5 text-xl leading-tight font-bold">
                  {f.judul}
                  {f.segera && (
                    <span className="rounded-full bg-[#F7D774] px-2.5 py-[3px] text-xs font-bold text-ink">Segera hadir</span>
                  )}
                </h3>
                <p className="text-[15.5px] leading-[1.6] text-[#C4CCEB]">{f.isi}</p>
              </Gerak>
            ))}
          </div>
        </div>
      </section>

      {/* HARGA: hanya catatan, harga belum ditetapkan */}
      <section id="harga" className={`${wrap} scroll-mt-4 py-24`}>
        <Gerak><h2 className={h2}>Harga</h2></Gerak>
        <Gerak delay={0.1} className="mt-8 flex flex-wrap items-center justify-between gap-6 rounded-[22px] border-2 border-pen bg-[#F5F7FE] p-8">
          <div className="max-w-[640px]">
            <p className="mb-3 inline-block rounded-full bg-pen px-3 py-1 text-[12.5px] font-bold text-white">Masih pengembangan</p>
            <p className="text-[22px] leading-snug font-extrabold tracking-[-0.02em]">Harga belum ditetapkan.</p>
            <p className="mt-2 text-[17px] leading-[1.6] text-ink-soft">
              SiapAjar masih dalam tahap pengembangan, jadi untuk sekarang gratis dipakai dengan batas harian. Rincian paket dan harganya akan kami umumkan di sini begitu sudah siap.
            </p>
          </div>
          <Link href="/soal" className={tombolUtama}>Coba gratis sekarang</Link>
        </Gerak>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-4 bg-[#F6F7FA]">
        <div className="mx-auto w-full max-w-[820px] px-6 py-[88px]">
          <Gerak><h2 className={`${h2} mb-8`}>Tanya jawab</h2></Gerak>
          <div className="flex flex-col gap-3">
            {FAQ.map(([tanya, jawab], i) => (
              <Gerak key={tanya} delay={i * 0.07}>
              <details open={i === 0} className="group rounded-[18px] bg-white px-[26px] py-[22px]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold [&::-webkit-details-marker]:hidden">
                  {tanya}
                  <span aria-hidden="true" className="text-[26px] leading-none font-normal text-pen transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="faq-isi mt-3 text-base leading-[1.65] text-ink-soft">{jawab}</p>
              </details>
              </Gerak>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className={`${wrap} py-[88px]`}>
        <Gerak dari="skala" durasi={0.7} className="relative flex flex-wrap items-center justify-between gap-8 overflow-hidden rounded-[32px] bg-pen p-[clamp(40px,6vw,72px)]">
          <svg width="260" height="260" viewBox="0 0 100 100" aria-hidden="true" className="absolute -top-[50px] -right-10 opacity-[0.12]">
            <path d="M50 94 L20 52 C20 30 33 10 50 10 C67 10 80 30 80 52 Z" fill="#fff" />
          </svg>
          <h2 className="relative max-w-[620px] text-[clamp(30px,4vw,46px)] leading-[1.1] font-extrabold tracking-[-0.035em] text-white">
            Ulangan besok pagi? Biar soalnya beres malam ini.
          </h2>
          <Link href="/soal" className="relative rounded-full bg-[#F7D774] px-[30px] py-[18px] text-[17px] font-extrabold text-ink hover:bg-[#F2CB57] hover:text-ink">
            Coba gratis sekarang
          </Link>
        </Gerak>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#ECEEF2]">
        <div className={`${wrap} flex flex-wrap items-center justify-between gap-5 pt-9 pb-11`}>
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
