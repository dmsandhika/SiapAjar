export type AiErrorCode =
  | "NO_API_KEY"
  | "UPSTREAM"
  | "RATE_LIMITED"
  | "BLOCKED"
  | "INVALID_OUTPUT";

/** Pesan AiError sengaja ditulis aman untuk ditampilkan ke guru. */
export class AiError extends Error {
  constructor(
    public code: AiErrorCode,
    message: string,
    /** Rincian teknis untuk log server saja (jangan ditampilkan ke guru). */
    public detail?: string,
  ) {
    super(message);
    this.name = "AiError";
  }
}

export type JsonRequest = {
  prompt: string;
  /** JSON Schema standar (tipe huruf kecil). Tiap adapter menyesuaikan formatnya. */
  schema: object;
  signal: AbortSignal;
};

/** Satu koneksi ke model AI. Daftar koneksi membentuk rantai fallback. */
export type Connection = {
  /** Penanda stabil, mis. "gemini:gemini-3.5-flash". */
  id: string;
  /** Teks untuk log dan (nanti) panel admin. Tidak memuat rahasia. */
  label: string;
  /** Batas waktu (ms) untuk menghasilkan `size` soal; tiap model punya kecepatan sendiri. */
  timeoutMs(size: number): number;
  /** Mengembalikan teks JSON mentah dari model. */
  call(req: JsonRequest): Promise<string>;
};
