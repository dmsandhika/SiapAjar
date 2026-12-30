import { DIMENSI_PROFIL, faseDariKelas, PENGALAMAN, TAHAP } from "./fase";
import { menitPertemuan, type Asesmen, type Langkah, type Pertemuan, type Rangka, type RpmDokumen, type RpmInput } from "./schemas";

// Menyusun dokumen RPM dari masukan guru dan keluaran AI. Tanpa kode server-only (bisa dites dan dipakai klien).
// Kegagalan struktur melempar Error (hasil AI dianggap rusak dan diulang). Kekurangan mutu hanya jadi peringatan
// untuk guru, karena menolak seluruh dokumen karena satu kata terlalu mahal bagi guru yang sudah menunggu.

const rapat = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z\s]/g, "").replace(/\s+/g, " ").trim();

/** Cocokkan nama dimensi dari AI ke nama resmi; null bila bukan salah satu dari delapan. */
export function dimensiResmi(nama: string): string | null {
  const n = rapat(nama);
  if (!n) return null;
  for (const d of DIMENSI_PROFIL) {
    const r = rapat(d);
    if (n === r || n.startsWith(r) || r.startsWith(n)) return d;
  }
  // Variasi umum: "Keimanan dan ketakwaan" tanpa "kepada Tuhan YME", "Penalaran kritis" ditulis "Bernalar kritis".
  if (n.includes("iman") || n.includes("takwa")) return DIMENSI_PROFIL[0];
  if (n.includes("nalar")) return DIMENSI_PROFIL[2];
  return null;
}

/** Skalakan durasi langkah agar jumlahnya tepat `total` menit; tiap langkah minimal 1 menit. */
export function normalisasiDurasi(langkah: Langkah[], total: number): Langkah[] {
  const n = langkah.length;
  if (n === 0 || total < n) return langkah;
  let bobot = langkah.map((l) => Math.max(0, l.durasiMenit));
  if (bobot.reduce((a, b) => a + b, 0) <= 0) {
    const porsi = { awal: 15, inti: 70, penutup: 15 } as const;
    const per = TAHAP.map((t) => langkah.filter((l) => l.tahap === t).length);
    bobot = langkah.map((l) => porsi[l.tahap] / Math.max(1, per[TAHAP.indexOf(l.tahap)]));
  }
  const jumlah = bobot.reduce((a, b) => a + b, 0);
  const hasil = bobot.map((b) => Math.max(1, Math.round((b / jumlah) * total)));
  let selisih = total - hasil.reduce((a, b) => a + b, 0);
  // Sisa dibebankan ke langkah terpanjang (aman: tidak pernah di bawah 1 menit).
  while (selisih !== 0) {
    const i = hasil.indexOf(Math.max(...hasil));
    const geser = selisih > 0 ? selisih : -Math.min(-selisih, hasil[i] - 1);
    if (geser === 0) break;
    hasil[i] += geser;
    selisih -= geser;
  }
  return langkah.map((l, i) => ({ ...l, durasiMenit: hasil[i] }));
}

export function rakitRpm(input: RpmInput, ai: Rangka & { pertemuan: Pertemuan[] }): RpmDokumen {
  // ---- Struktur (keras)
  if (ai.pertemuan.length !== input.jumlahPertemuan) {
    throw new Error(`Jumlah pertemuan ${ai.pertemuan.length}, diminta ${input.jumlahPertemuan}`);
  }
  const idTujuan = ai.tujuan.map((t) => t.id);
  if (new Set(idTujuan).size !== idTujuan.length) throw new Error("ID tujuan ganda");
  const dikenal = new Set(idTujuan);

  const pertemuan: Pertemuan[] = ai.pertemuan.map((p, i) => {
    for (const t of TAHAP) {
      if (!p.langkah.some((l) => l.tahap === t)) throw new Error(`Pertemuan ${i + 1} tanpa kegiatan ${t}`);
    }
    // Urutan langkah harus awal → inti → penutup.
    const urut = [...p.langkah].sort((a, b) => TAHAP.indexOf(a.tahap) - TAHAP.indexOf(b.tahap));
    const tujuan = p.tujuan.filter((t) => dikenal.has(t));
    return {
      pertemuan: i + 1,
      tujuan: tujuan.length ? tujuan : idTujuan,
      langkah: normalisasiDurasi(urut, menitPertemuan(input)),
    };
  });

  // ---- Dimensi profil: hanya dari delapan nama resmi
  const dimensi: { dimensi: string; alasan: string }[] = [];
  for (const d of ai.dimensi) {
    const resmi = dimensiResmi(d.dimensi);
    if (resmi && !dimensi.some((x) => x.dimensi === resmi)) dimensi.push({ dimensi: resmi, alasan: d.alasan });
  }
  if (dimensi.length === 0) throw new Error("Dimensi profil tidak dikenal");
  const dimensiAkhir = dimensi.slice(0, 3);

  // ---- Asesmen: buang rujukan tujuan yang tidak ada
  const asesmen: Asesmen[] = ai.asesmen.map((a) => ({ ...a, tujuan: a.tujuan.filter((t) => dikenal.has(t)) }));

  const dokumen: RpmDokumen = {
    identitas: {
      mapel: input.mapel, jenjang: input.jenjang, fase: faseDariKelas(input.jenjang, input.kelas), kelas: input.kelas,
      semester: input.semester, tahunAjaran: input.tahunAjaran, topik: input.topik, jumlahPertemuan: input.jumlahPertemuan,
      jpPerPertemuan: input.jpPerPertemuan, menitPerJp: input.menitPerJp,
    },
    // Disalin dari masukan, bukan dari AI.
    capaianPembelajaran: input.capaianPembelajaran,
    asesmenAwal: ai.asesmenAwal,
    dimensi: dimensiAkhir,
    tujuan: ai.tujuan,
    praktik: ai.praktik,
    lingkungan: ai.lingkungan,
    kemitraan: ai.kemitraan,
    digital: ai.digital,
    pertemuan,
    asesmen,
    catatan: ai.catatan,
    peringatan: [],
  };
  dokumen.peringatan = periksaMutu(dokumen, input.dimensi);
  return dokumen;
}

/**
 * Kekurangan mutu yang perlu diperiksa guru (lunak, hanya tampil di layar). Dipakai saat RPM dibuat dan dihitung ulang
 * setelah guru mengedit, jadi daftar di layar selalu sesuai isi dokumen terbaru.
 */
export function periksaMutu(
  d: Pick<RpmDokumen, "dimensi" | "tujuan" | "pertemuan" | "asesmen" | "identitas">,
  dimensiDipilih: readonly string[],
): string[] {
  const peringatan: string[] = [];
  for (const dipilih of dimensiDipilih) {
    if (!d.dimensi.some((x) => x.dimensi === dipilih)) peringatan.push(`Dimensi “${dipilih}” yang Anda pilih belum tampak di hasil.`);
  }
  const { pertemuan, asesmen } = d;
  for (const t of d.tujuan) {
    if (/\b(mengetahui|mengerti)\b/i.test(t.rumusan)) {
      peringatan.push(`Tujuan ${t.id} memakai kata kerja yang kabur (“mengetahui” atau “mengerti”). Ganti dengan kata kerja yang bisa diamati.`);
    }
  }
  const semuaLangkah = pertemuan.flatMap((p) => p.langkah);
  for (const e of PENGALAMAN) {
    if (!semuaLangkah.some((l) => l.pengalaman === e)) peringatan.push(`Pengalaman belajar “${e}” belum muncul di langkah mana pun.`);
  }
  for (const p of pertemuan) {
    if (p.langkah.some((l) => l.tahap === "inti" && l.prinsip.length === 0)) {
      peringatan.push(`Pertemuan ${p.pertemuan}: ada kegiatan inti yang belum menyebut prinsip (berkesadaran, bermakna, menggembirakan).`);
    }
  }
  const inti = semuaLangkah.filter((l) => l.tahap === "inti");
  if (inti.length > 1 && inti.every((l) => l.prinsip.length === 3)) {
    peringatan.push("Semua kegiatan inti mencantumkan ketiga prinsip sekaligus. Periksa apakah ketiganya benar-benar tampak.");
  }
  for (const t of d.tujuan) {
    if (!pertemuan.some((p) => p.tujuan.includes(t.id))) peringatan.push(`Tujuan ${t.id} belum dipakai di pertemuan mana pun.`);
    if (!asesmen.some((a) => a.tujuan.includes(t.id))) peringatan.push(`Tujuan ${t.id} belum dinilai oleh asesmen mana pun.`);
  }
  if (!asesmen.some((a) => a.waktu === "proses")) peringatan.push("Belum ada asesmen proses pembelajaran.");
  if (!asesmen.some((a) => a.waktu === "akhir")) peringatan.push("Belum ada asesmen akhir pembelajaran.");
  const seharusnya = menitPertemuan(d.identitas);
  for (const p of pertemuan) {
    const total = p.langkah.reduce((a, l) => a + l.durasiMenit, 0);
    if (total !== seharusnya) peringatan.push(`Pertemuan ${p.pertemuan}: jumlah waktu ${total} menit, sedangkan alokasinya ${seharusnya} menit.`);
  }
  return peringatan;
}
