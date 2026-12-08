/**
 * The landing-page backdrop: a pixel-art night scene.
 *
 * A glowing security shield floats in a beam of light between old pillars,
 * and a hooded hacker stands in front of it, trying to break in.
 *
 * Everything is drawn on a tiny 160 x 90 "pixel" grid (one SVG unit = one
 * pixel) and scaled up with crisp edges, so it looks like a retro game.
 */
import { COLORS } from "../utils/format.js";
import { HACKER, SHIELD } from "./PixelArt.jsx";

const W = 160;
const H = 90;
const GROUND = 76; // y where the floor starts

const SPRITE_COLORS = { b: COLORS.glow, B: COLORS.accent, d: "#1f5fd1", k: COLORS.bg, H: "#0a1430" };

/** Turn a text sprite into <rect>s placed at (ox, oy) on the scene grid. */
function sprite(rows, ox, oy, keyPrefix) {
  const out = [];
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c !== ".") {
        out.push(<rect key={`${keyPrefix}${x}-${y}`} x={ox + x} y={oy + y} width={1} height={1} fill={SPRITE_COLORS[c]} />);
      }
    })
  );
  return out;
}

/** Same "random" stars every time: a tiny seeded random number generator. */
function makeStars(count) {
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, (_, i) => ({
    x: Math.floor(rand() * W),
    y: Math.floor(rand() * (GROUND - 20)),
    bright: rand() > 0.75,
    delay: (i % 7) * 0.35,
  }));
}
const STARS = makeStars(48);

/** The light beam: stacked rows that get wider towards the floor. */
function beam() {
  const rows = [];
  for (let y = 0; y < GROUND; y += 2) {
    const half = Math.round(6 + y * 0.32);
    rows.push(<rect key={`beam${y}`} x={80 - half} y={y} width={half * 2} height={2} fill={COLORS.accent} opacity={0.05 + (y / GROUND) * 0.1} />);
    const core = Math.round(2 + y * 0.14);
    rows.push(<rect key={`core${y}`} x={80 - core} y={y} width={core * 2} height={2} fill={COLORS.glow} opacity={0.04 + (y / GROUND) * 0.1} />);
  }
  return rows;
}

/** A stone pillar: shaft with a lit edge, a capital on top and a base. */
function pillar(x, key) {
  return (
    <g key={key}>
      <rect x={x - 2} y={30} width={12} height={3} fill="#12245a" />
      <rect x={x} y={33} width={8} height={GROUND - 33} fill="#0c1a45" />
      <rect x={x} y={33} width={1} height={GROUND - 33} fill="#1d3a86" />
      <rect x={x + 3} y={33} width={1} height={GROUND - 33} fill="#0a1638" />
      <rect x={x - 2} y={GROUND - 3} width={12} height={3} fill="#12245a" />
    </g>
  );
}

/** Jagged rocks along the floor edges. */
const ROCKS = [
  [0, 66, 10, 10], [6, 70, 10, 6], [14, 72, 6, 4], [140, 69, 12, 7], [150, 64, 10, 12], [134, 72, 7, 4],
  [44, 73, 4, 3], [112, 73, 5, 3],
];

export default function PixelScene({ className = "" }) {
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMax slice"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {/* night sky, darker at the top (hard colour bands, no smooth gradient) */}
      <rect width={W} height={H} fill={COLORS.bg} />
      <rect y={30} width={W} height={46} fill="#071030" />
      <rect y={52} width={W} height={24} fill="#0a1640" />

      {STARS.map((s, i) => (
        <rect
          key={`s${i}`}
          x={s.x}
          y={s.y}
          width={1}
          height={1}
          fill={s.bright ? COLORS.glow : "#3a5cb0"}
          className={s.bright ? "twinkle" : undefined}
          style={s.bright ? { animationDelay: `${s.delay}s` } : undefined}
        />
      ))}

      {beam()}
      {[18, 36, 116, 134].map((x) => pillar(x, `p${x}`))}

      {/* floor, with a pool of light under the shield */}
      <rect y={GROUND} width={W} height={H - GROUND} fill="#081233" />
      <rect x={56} y={GROUND} width={48} height={2} fill="#10276a" />
      <rect x={66} y={GROUND} width={28} height={1} fill="#1d47a8" />
      <rect x={48} y={GROUND + 3} width={64} height={1} fill="#0c1c4c" />
      {ROCKS.map(([x, y, w, h], i) => (
        <g key={`r${i}`}>
          <rect x={x} y={y} width={w} height={h} fill="#0b183f" />
          <rect x={x} y={y} width={w} height={1} fill="#18337a" />
        </g>
      ))}

      {/* the shield, with a soft halo, gently bobbing */}
      <rect x={70} y={42} width={21} height={21} fill={COLORS.accent} opacity={0.12} />
      <rect x={68} y={45} width={25} height={15} fill={COLORS.accent} opacity={0.08} />
      <g className="bob">{sprite(SHIELD, 73, 44, "sh")}</g>

      {/* floating "data bits" in the beam */}
      {[[74, 38], [86, 34], [70, 58], [91, 52], [79, 28]].map(([x, y], i) => (
        <rect key={`bit${i}`} x={x} y={y} width={1} height={1} fill={COLORS.glow} className="twinkle" style={{ animationDelay: `${i * 0.5}s` }} />
      ))}

      {/* the attacker, seen from behind */}
      {sprite(HACKER, 76, GROUND - 11, "hk")}
    </svg>
  );
}
