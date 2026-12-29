import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privasi — SiapAjar", alternates: { canonical: "/privasi" } };

// Ringkasan apa adanya tentang data yang diproses aplikasi ini. Perbarui bila fiturnya berubah.
export default function PrivasiPage() {
  return (
    <main className="flex flex-1 flex-col px-5 py-8 lg:px-10 lg:py-12">
      <article className="max-w-[720px] text-[15px] leading-relaxed text-ink-soft lg:text-base">
        <h1 className="mb-1 text-[34px] leading-none font-black font-stretch-[70%] text-ink uppercase lg:text-5xl">
          Privasi
        </h1>
        <p className="mb-6 font-mono text-xs text-muted">Diperbarui 12 Desember 2026</p>

        <p className="mb-4">
          SiapAjar masih dalam tahap pengembangan. Halaman ini menjelaskan data apa yang
          diproses, dengan bahasa sederhana.
        </p>

        <h2 className="mt-6 mb-2 text-lg font-bold text-ink">Tanpa login</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Isian form (jenjang, kelas, mata pelajaran, topik, catatan) dikirim ke penyedia
            AI untuk menyusun soal. Jangan memasukkan data pribadi siswa atau guru di kolom
            topik dan catatan.
          </li>
          <li>
            Alamat IP dicatat sementara (maksimal 7 hari) hanya untuk membatasi jumlah
            pemakaian per minggu.
          </li>
          <li>
            Tanpa login, soal yang dihasilkan tidak kami simpan di server. Data kop (nama sekolah, guru)
            hanya tersimpan di browser Anda (sebagai profil kop, bisa lebih dari satu) jika Anda
            mencentang opsi simpan profil saat mengunduh.
          </li>
        </ul>

        <h2 className="mt-6 mb-2 text-lg font-bold text-ink">Dengan login Google (opsional)</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Kami menerima nama dan alamat email dari akun Google Anda. Kata sandi Google tidak pernah kami lihat.</li>
          <li>
            Admin SiapAjar dapat melihat nama, email, sekolah (jika Anda simpan), waktu daftar
            dan masuk, jumlah pemakaian mingguan akun Anda, serta siapa mengundang siapa lewat
            kode undangan, untuk mengatur kuota dan menjaga layanan. Panel admin tidak
            menampilkan isi soal yang Anda buat.
          </li>
          <li>
            Soal yang Anda buat saat login disimpan di akun Anda sebagai Riwayat (30 soal
            terakhir; yang lebih lama dihapus otomatis) supaya bisa dibuka dan diunduh lagi.
            Riwayat hanya bisa dibaca dan dihapus oleh akun Anda sendiri.
          </li>
          <li>
            Kode undangan: setiap akun punya kode untuk mengajak teman. Kami mencatat akun
            mana yang memakai kode siapa, dan kapan, hanya untuk menghitung tambahan jatah
            bagi pengundang dan diskon pembelian pertama bagi teman yang diundang.
          </li>
          <li>
            Jika Anda mencentang opsi simpan profil saat mengunduh, data kop (sekolah, nama guru, NIP,
            kepala sekolah) disimpan di akun Anda sebagai profil kop agar terisi otomatis. Anda
            bisa menyimpan beberapa profil dan menghapusnya kapan saja. Data ini hanya bisa dibaca
            dan diubah oleh akun Anda sendiri.
          </li>
        </ul>

        <h2 className="mt-6 mb-2 text-lg font-bold text-ink">Pihak ketiga</h2>
        <p>
          Aplikasi berjalan di Vercel, login dan penyimpanan akun memakai Supabase, dan soal
          disusun oleh layanan AI (misalnya Google Gemini atau penyedia lain yang kami
          hubungkan). Pembayaran paket berbayar diproses oleh Midtrans; kami tidak melihat
          maupun menyimpan nomor kartu, saldo e-wallet, atau data rekening Anda, hanya catatan
          pesanan (paket, jumlah, status, waktu, dan jenis pembayaran). Masing-masing punya
          kebijakan privasinya sendiri.
        </p>

        <h2 className="mt-6 mb-2 text-lg font-bold text-ink">Permintaan hapus data</h2>
        <p>
          Anda bisa keluar kapan saja, dan menghapus data kop di browser lewat pengaturan
          browser. Untuk menghapus akun beserta datanya, hubungi pengembang (Dimas Andhika).
        </p>

        <p className="mt-8">
          <Link href="/" className="font-semibold">
            ← Kembali ke beranda
          </Link>
        </p>
      </article>
    </main>
  );
}
