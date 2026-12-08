/** Small shared UI pieces: loading spinner, error box, empty state, info tooltip. */
import { useEffect, useRef, useState } from "react";

export function Spinner({ label = "Loading..." }) {
  return (
    <div className="flex items-center gap-3 text-slate-400" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-ink-600 border-t-neon-cyan" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function ErrorBox({ message }) {
  if (!message) return null;
  return (
    <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">
      {message}
    </div>
  );
}

export function EmptyState({ icon = "◎", title, children }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-ink-600 px-6 py-12 text-center">
      <span className="text-3xl text-neon-cyan/70">{icon}</span>
      <p className="font-semibold text-slate-200">{title}</p>
      {children && <div className="muted max-w-md">{children}</div>}
    </div>
  );
}

/**
 * A little "?" button that opens a plain-English explanation.
 * Works with click/tap (mobile) and closes on outside click or Escape.
 */
export function InfoTip({ text, label = "Learn more" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (e.type === "keydown" ? e.key === "Escape" : !ref.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <span className="relative inline-block align-middle" ref={ref}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-5 w-5 items-center justify-center rounded-full border border-ink-600 text-[11px] font-bold text-slate-400 transition hover:border-neon-cyan hover:text-neon-cyan"
      >
        ?
      </button>
      {open && (
        <span className="animate-rise absolute left-1/2 top-7 z-30 block w-64 -translate-x-1/2 rounded-xl border border-ink-600 bg-ink-800 p-3 text-left text-xs font-normal leading-relaxed text-slate-300 shadow-glow sm:w-72">
          {text}
        </span>
      )}
    </span>
  );
}

export function Badge({ children, color = "#22d3ee" }) {
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold"
      style={{ color, backgroundColor: `${color}1a`, border: `1px solid ${color}55` }}
    >
      {children}
    </span>
  );
}
