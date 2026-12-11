// Bagian kecil bersama untuk form akun (gaya form SiapAjar: label mono, garis bawah).
export const labelCls = "font-mono text-xs font-semibold tracking-[0.5px] uppercase";
export const inputCls =
  "h-11 w-full min-w-0 border-0 border-b-2 border-ink bg-transparent p-0 text-lg font-semibold text-ink outline-none placeholder:font-normal placeholder:text-bubble focus:border-pen";
export const primaryBtn =
  "flex h-[52px] w-full cursor-pointer items-center justify-between bg-pen px-[18px] text-lg font-extrabold font-stretch-[75%] tracking-[0.3px] text-white uppercase hover:bg-pen-dark disabled:cursor-wait disabled:opacity-70";

export function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5 border-b border-line py-3.5 last:border-b-0">
      <label htmlFor={id} className={labelCls}>
        {label} {hint && <span className="font-normal text-muted normal-case">{hint}</span>}
      </label>
      {children}
    </div>
  );
}
