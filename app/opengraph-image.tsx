import { ImageResponse } from "next/og";

// Gambar pratinjau saat tautan dibagikan (WhatsApp, Facebook, X, dsb). Dipakai semua halaman yang tidak punya sendiri.
export const alt = "SiapAjar: soal dan RPM untuk guru, siap unduh";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#f7f7f4",
          color: "#14161a",
          padding: "72px 80px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <svg width="84" height="84" viewBox="0 0 100 100">
            <rect width="100" height="100" rx="24" fill="#2340b8" />
            <g transform="translate(20 18) scale(.6)">
              <path d="M50 94 L20 52 C20 30 33 10 50 10 C67 10 80 30 80 52 Z" fill="#fff" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
              <circle cx="50" cy="46" r="8" fill="#2340b8" />
              <path d="M50 56 L50 86" stroke="#2340b8" strokeWidth="5" strokeLinecap="round" />
            </g>
          </svg>
          <div style={{ display: "flex", fontSize: 60, fontWeight: 800, letterSpacing: -2 }}>siapajar</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 84, fontWeight: 800, lineHeight: 1.05, letterSpacing: -3 }}>
            <div style={{ display: "flex" }}>Soal dan RPM untuk guru,</div>
            <div style={{ display: "flex" }}>siap unduh</div>
          </div>
          <div style={{ display: "flex", fontSize: 34, color: "#3d414a" }}>
            Soal lengkap dengan kunci dan kisi-kisi, serta RPM Pembelajaran Mendalam. Word dan PDF.
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", fontSize: 30, color: "#2340b8", fontWeight: 700 }}>www.siap-ajar.id</div>
          <div style={{ display: "flex", height: 10, width: 220, background: "#2340b8" }} />
        </div>
      </div>
    ),
    { ...size },
  );
}
