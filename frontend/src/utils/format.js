/** Shared colours and labels. Colour always carries meaning: red = weak, green = strong. */

// Keep in sync with tailwind.config.js
export const COLORS = {
  good: "#6fe3a1",
  warn: "#ffd166",
  bad: "#ff6b6b",
  muted: "#adc2ee",
  faint: "#7690cc",
  line: "#1d3170",
  fg: "#e8f0ff",
  bg: "#050a1c",
  surface: "#0b1534",
  accent: "#4da3ff",
  glow: "#a8d8ff",
};

// Only a perfect 4 is green: a "3" can still fall to a smart attacker within days.
export const SCORE_COLORS = [COLORS.bad, COLORS.bad, COLORS.warn, COLORS.warn, COLORS.good];
export const SCORE_LABELS = ["Very weak", "Weak", "Fair", "Strong", "Very strong"];
export const ML_COLORS = { weak: COLORS.bad, medium: COLORS.warn, strong: COLORS.good };

/** Colour for a crack time in seconds: red (under a day) -> amber -> green (a century+). */
export function timeColor(seconds) {
  if (seconds === null || seconds === undefined) return COLORS.good;
  if (seconds < 86400) return COLORS.bad;
  if (seconds < 86400 * 365 * 100) return COLORS.warn;
  return COLORS.good;
}

/** Shared look for Recharts tooltips. */
export const TOOLTIP_STYLE = {
  background: COLORS.surface,
  border: `2px solid ${COLORS.line}`,
  borderRadius: 0,
  fontFamily: "Silkscreen, monospace",
  fontSize: 11,
  color: COLORS.fg,
};

export function formatDate(iso) {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Trigger a browser download for a Blob. */
export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
