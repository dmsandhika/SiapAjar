import { KUNCI_LAYAR } from "./layar-kunci";
import { LayarPembukaIsi } from "./layar-pembuka-isi";

/**
 * Layar pembuka di landing: memberi tahu bahwa sistem masih dalam pengembangan, dan fitur apa yang
 * sudah bisa dipakai. Hilang sekali klik "Lihat sistem", lalu tidak muncul lagi di perangkat itu.
 * Mematikannya: hapus `<LayarPembuka />` dari app/page.tsx.
 *
 * Skrip kecil di bawah berjalan sebelum layar tergambar, jadi pengunjung yang sudah menutupnya tidak
 * melihat layar berkedip. Aturan CSS-nya ada di globals.css (`html[data-layar="tutup"]`).
 */
export function LayarPembuka() {
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `try{if(localStorage.getItem(${JSON.stringify(KUNCI_LAYAR)}))document.documentElement.dataset.layar="tutup"}catch(e){}`,
        }}
      />
      <LayarPembukaIsi />
    </>
  );
}
