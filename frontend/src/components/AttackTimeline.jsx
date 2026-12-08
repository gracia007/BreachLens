/**
 * Attack Simulator: one thin bar per attack showing how long the password survives.
 *
 * Each bar is drawn as arcade-style blocks. Its length uses a LOGARITHMIC scale
 * (log10 of seconds): otherwise "1 second" and "1,000 years" could never fit on the
 * same line. The blocks light up one by one when they first appear.
 */
import { useEffect, useState } from "react";
import { COLORS, timeColor } from "../utils/format.js";
import { HealthBar } from "./PixelArt.jsx";
import { InfoTip } from "./ui.jsx";

const MAX_LOG = 12; // 10^12 seconds (~30,000 years) = a full bar

/** Seconds -> bar width in %. "Not crackable this way" = full bar. */
function barWidth(seconds) {
  if (seconds === null || seconds === undefined) return 100;
  if (seconds < 1) return 1.5; // a sliver = "instantly"
  return Math.min(100, (Math.log10(seconds) / MAX_LOG) * 100);
}

export const SHORT_NAMES = {
  dictionary: "Dictionary",
  hybrid: "Rule-based",
  smart: "Smart guessing",
  stuffing: "Credential stuffing",
  brute_force: "Brute force",
};

function Row({ name, seconds, crackable, display, muted, grow }) {
  const color = muted ? COLORS.faint : timeColor(crackable ? seconds : null);
  return (
    <div className="grid grid-cols-[7.5rem_1fr_5.5rem] items-center gap-3 py-2.5 sm:grid-cols-[10rem_1fr_7rem] sm:gap-4">
      <span className="text-sm text-muted">{name}</span>
      {/* Segmented "survival" bar: more blocks = the password holds out longer */}
      <HealthBar
        fraction={grow ? barWidth(crackable ? seconds : null) / 100 : 0}
        color={color}
        segments={24}
        height="h-1.5"
      />
      <span className="hud text-right text-xs" style={{ color: muted ? COLORS.faint : COLORS.fg }}>
        {display}
      </span>
    </div>
  );
}

export default function AttackTimeline({ simulation }) {
  // Start bars at 0 width, then grow them on the next frame (animation)
  const [grow, setGrow] = useState(false);
  const [showSpeeds, setShowSpeeds] = useState(false);
  useEffect(() => {
    setGrow(false);
    const id = requestAnimationFrame(() => setGrow(true));
    return () => cancelAnimationFrame(id);
  }, [simulation]);

  return (
    <div className="space-y-10">
      <section>
        <p className="mb-2 flex items-center gap-1.5 text-xs text-faint">
          If your password leaked from a hacked site
          <InfoTip text={simulation.scenario} />
        </p>
        {simulation.attacks.map((a) => (
          <Row
            key={a.id}
            name={SHORT_NAMES[a.id]}
            seconds={a.seconds}
            crackable={a.crackable}
            display={a.time_display}
            muted={a.time_display === "not checked"}
            grow={grow}
          />
        ))}
      </section>

      <button className="link text-sm" onClick={() => setShowSpeeds((s) => !s)}>
        {showSpeeds ? "Hide attacker speeds" : "Show attacker speeds"}
      </button>
      {showSpeeds && (
        <section className="fade-in">
          {simulation.brute_force.map((b) => (
            <Row key={b.id} name={b.name} seconds={b.seconds} crackable display={b.time_display} grow={grow} />
          ))}
        </section>
      )}
    </div>
  );
}
