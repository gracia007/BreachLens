/**
 * Pixel art drawn from text.
 *
 * A sprite is a list of strings - one string per row, one character per pixel.
 * Each character is looked up in a palette to get its colour; "." = transparent.
 * We draw one SVG <rect> per pixel. `shape-rendering="crispEdges"` keeps the
 * edges sharp, so it looks like real pixel art at any size.
 *
 * No image files needed, and you can "draw" a new sprite just by typing.
 */
import { COLORS } from "../utils/format.js";

const PALETTE = {
  o: COLORS.fg,      // outline
  g: COLORS.good,    // green fill
  r: COLORS.bad,     // red fill
  y: COLORS.warn,    // amber
  m: COLORS.faint,   // muted grey
  k: COLORS.bg,      // darkest navy (eyes, keyhole)
  w: "#ffffff",      // white (eye shine)
  b: COLORS.glow,    // bright blue rim light
  B: COLORS.accent,  // glowing blue
  d: "#1f5fd1",      // shaded blue
  H: "#0a1430",      // silhouette (hacker's hoodie)
  s: COLORS.surface, // panel blue (inside the logo shield)
};

/** The hero: a little padlock with a face. It's your password. */
export const PADLOCK = [
  "....oooo....",
  "...o....o...",
  "..o......o..",
  "..o......o..",
  ".oooooooooo.",
  ".oggggggggo.",
  ".ogkwggkwgo.",
  ".ogkkggkkgo.",
  ".oggggggggo.",
  ".ogggkkgggo.",
  ".oggggggggo.",
  ".oooooooooo.",
];

/** The enemy: a "web crawler" bug. It's the attacker. */
export const CRAWLER = [
  "..m......m..",
  "...m....m...",
  "...rrrrrr...",
  "..rrrrrrrr..",
  "m.rwkrrwkr.m",
  ".mrkkrrkkrm.",
  "..rrrrrrrr..",
  "m.rrkkkkrr.m",
  ".m.rrrrrr.m.",
  "..m......m..",
];

/** A glowing security shield with a keyhole - the thing attackers try to break. */
export const SHIELD = [
  ".bbbbbbbbbbbbb.",
  "bBBBBBBBBBBBBdb",
  "bBBBBBBBBBBBBdb",
  "bBBBBBkkkBBBBdb",
  "bBBBBkkkkkBBBdb",
  "bBBBBkkkkkBBBdb",
  "bBBBBBkkkBBBBdb",
  "bBBBBBBkBBBBBdb",
  "bBBBBBkkkBBBBdb",
  ".bBBBBkkkBBBdb.",
  ".bBBBBBBBBBBdb.",
  "..bBBBBBBBBdb..",
  "...bBBBBBBdb...",
  "....bBBBBdb....",
  ".....bBBdb.....",
  "......bdb......",
  ".......b.......",
];

/** A hooded hacker seen from behind, lit by the shield's blue glow. */
export const HACKER = [
  "...bbb...",
  "..bHHHb..",
  ".bHHHHHb.",
  ".bHHHHHb.",
  ".bHHHHHb.",
  "bHHHHHHHb",
  "bHHHHHHHb",
  "bHHHHHHHb",
  "bHHHHHHHb",
  ".HHH.HHH.",
  ".HH...HH.",
  ".HH...HH.",
];

/**
 * The BreachLens logo: a security shield with a magnifying lens inside
 * ("looking into breaches"). Also used for the browser tab icon (public/favicon.svg).
 */
export const LOGO = [
  ".bbbbbbbbbb.",
  "bssssssssssb",
  "bssooosssssb",
  "bsosssossssb",
  "bsosssossssb",
  "bsosssossssb",
  "bssooosBsssb",
  ".bssssssBsb.",
  ".bsssssssBb.",
  "..bssssssb..",
  "...bssssb...",
  "....bssb....",
  ".....bb.....",
];

/** Tiny magnifying glass. */
export const LENS = [
  ".oooo...",
  "o....o..",
  "o....o..",
  "o....o..",
  ".oooo...",
  ".....o..",
  "......o.",
  ".......o",
];

export default function PixelSprite({ rows, scale = 4, className = "", title, flip = false }) {
  const height = rows.length;
  const width = rows[0].length;

  // Turn every coloured character into a rectangle
  const pixels = [];
  rows.forEach((row, y) => {
    [...row].forEach((char, x) => {
      if (char !== "." && PALETTE[char]) {
        pixels.push(<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={PALETTE[char]} />);
      }
    });
  });

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width * scale}
      height={height * scale}
      shapeRendering="crispEdges"
      className={className}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {pixels}
    </svg>
  );
}

/* A 5x7 block-letter font for big pixel titles ("o" = filled square). */
const FONT = {
  A: [".ooo.", "o...o", "o...o", "ooooo", "o...o", "o...o", "o...o"],
  B: ["oooo.", "o...o", "o...o", "oooo.", "o...o", "o...o", "oooo."],
  C: [".oooo", "o....", "o....", "o....", "o....", "o....", ".oooo"],
  E: ["ooooo", "o....", "o....", "oooo.", "o....", "o....", "ooooo"],
  H: ["o...o", "o...o", "o...o", "ooooo", "o...o", "o...o", "o...o"],
  L: ["o....", "o....", "o....", "o....", "o....", "o....", "ooooo"],
  N: ["o...o", "oo..o", "o.o.o", "o.o.o", "o..oo", "o...o", "o...o"],
  R: ["oooo.", "o...o", "o...o", "oooo.", "o.o..", "o..o.", "o...o"],
  S: [".oooo", "o....", "o....", ".ooo.", "....o", "....o", "oooo."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
};

/**
 * Big title made of squares, e.g. <PixelText text="BREACHLENS" accentFrom={6} />.
 * Letters from index `accentFrom` onwards are drawn in glowing blue.
 */
export function PixelText({ text, accentFrom = Infinity, className = "", title }) {
  const letters = [...text.toUpperCase()];
  const width = letters.length * 6 - 1; // 5 columns + 1 gap per letter
  const rects = [];
  letters.forEach((ch, i) => {
    (FONT[ch] || FONT[" "]).forEach((row, y) => {
      [...row].forEach((c, x) => {
        if (c === "o") {
          rects.push(
            <rect key={`${i}-${x}-${y}`} x={i * 6 + x} y={y} width={1} height={1}
              fill={i >= accentFrom ? COLORS.accent : COLORS.fg} />
          );
        }
      });
    });
  });
  return (
    <svg viewBox={`0 0 ${width} 7`} className={className} shapeRendering="crispEdges" role="img" aria-label={title || text}
      style={{ filter: "drop-shadow(0 0 10px rgba(77,163,255,0.55))" }}>
      {rects}
    </svg>
  );
}

/**
 * A segmented "health bar" like in arcade games.
 * `fraction` is 0-1; filled blocks light up one after another (animated).
 */
export function HealthBar({ fraction, color, segments = 20, height = "h-2", animate = true, shimmer = true }) {
  const filled = Math.round(Math.max(0, Math.min(1, fraction)) * segments);
  return (
    <div className="flex w-full gap-[3px]">
      {Array.from({ length: segments }, (_, i) => (
        <div
          key={i}
          className={`${height} flex-1`}
          style={{
            backgroundColor: i < filled ? color : COLORS.line,
            transition: animate ? `background-color 0.15s ease ${i * 30}ms` : undefined,
            // a flash of light keeps running along the filled blocks ("energy")
            animation: shimmer && i < filled ? `hpflash 2.6s steps(1) ${i * 60}ms infinite` : undefined,
          }}
        />
      ))}
    </div>
  );
}
