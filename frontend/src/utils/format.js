/** Shared colours and labels for strength scores. */

export const SCORE_COLORS = ["#ef4444", "#f97316", "#eab308", "#22d3ee", "#3dff9a"];
export const SCORE_LABELS = ["Very weak", "Weak", "Fair", "Strong", "Very strong"];

export const ML_COLORS = { weak: "#ef4444", medium: "#eab308", strong: "#3dff9a" };

/** Colour for a crack time in seconds: red (instant) -> green (centuries). */
export function timeColor(seconds) {
  if (seconds === null || seconds === undefined) return "#3dff9a";
  if (seconds < 60) return "#ef4444";
  if (seconds < 86400) return "#f97316";
  if (seconds < 86400 * 365) return "#eab308";
  if (seconds < 86400 * 365 * 100) return "#22d3ee";
  return "#3dff9a";
}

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
