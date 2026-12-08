/** Small shared UI pieces. Kept visually quiet on purpose. */
import { useEffect, useRef, useState } from "react";

export function Spinner({ label = "Loading" }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs text-faint" role="status">
      {/* three blocks blinking in turn, like an 8-bit loading screen */}
      <span className="flex gap-[3px]" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className="blink h-2 w-2 bg-accent" style={{ animationDelay: `${i * 0.25}s` }} />
        ))}
      </span>
      {label}
    </span>
  );
}

export function ErrorText({ message }) {
  if (!message) return null;
  return (
    <p className="text-sm text-bad" role="alert">
      {message}
    </p>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className="py-16 text-center">
      <p className="font-serif text-2xl text-fg">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-sm text-sm text-muted">{children}</div>}
    </div>
  );
}

/** A small number with a label above it. */
export function Stat({ label, value, color, tip }) {
  return (
    <div>
      <div className="eyebrow flex items-center gap-1.5">
        {label}
        {tip && <InfoTip text={tip} />}
      </div>
      <div className="hud mt-2 text-base text-fg" style={color ? { color } : undefined}>
        {value}
      </div>
    </div>
  );
}

/**
 * Tiny "?" that opens a plain-English explanation.
 * Works with click/tap and closes on outside click or Escape.
 */
export function InfoTip({ text, label = "What does this mean?" }) {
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
    <span className="relative inline-flex normal-case tracking-normal" ref={ref}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-4 w-4 items-center justify-center border-2 border-line font-pixel text-[10px] text-faint transition hover:border-muted hover:text-fg"
      >
        ?
      </button>
      {open && (
        <span className="fade-in absolute left-1/2 top-6 z-30 block w-64 -translate-x-1/2 pixel-box p-3 text-left text-xs font-normal leading-relaxed text-muted">
          {text}
        </span>
      )}
    </span>
  );
}

/** Text tabs with an underline on the active one. */
export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="flex gap-6 overflow-x-auto border-b border-line" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={active === t.id}
          onClick={() => onChange(t.id)}
          className={`-mb-px shrink-0 border-b py-3 font-pixel text-xs uppercase transition ${
            active === t.id ? "border-fg text-fg" : "border-transparent text-faint hover:text-muted"
          }`}
        >
          {active === t.id && <span className="mr-1">▸</span>}
          {t.label}
        </button>
      ))}
    </div>
  );
}
