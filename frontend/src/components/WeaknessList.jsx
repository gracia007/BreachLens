/**
 * Weaknesses as short chips. Tap/click a chip to read why it matters
 * (keeps the page quiet but still explains everything).
 */
import { useState } from "react";

export default function WeaknessList({ weaknesses }) {
  const [openCode, setOpenCode] = useState(null);

  if (!weaknesses.length) {
    return <p className="text-sm text-good">No obvious weaknesses.</p>;
  }
  const open = weaknesses.find((w) => w.code === openCode);

  return (
    <div>
      <ul className="flex flex-wrap gap-2">
        {weaknesses.map((w) => (
          <li key={w.code}>
            <button
              onClick={() => setOpenCode(openCode === w.code ? null : w.code)}
              aria-expanded={openCode === w.code}
              className={`border px-3 py-1 text-xs transition ${
                openCode === w.code ? "border-fg text-fg" : "border-line text-muted hover:border-muted hover:text-fg"
              }`}
            >
              {w.title}
            </button>
          </li>
        ))}
      </ul>
      {open && <p className="fade-in mt-3 text-sm text-muted">{open.detail}</p>}
    </div>
  );
}
