/**
 * Password "HP" bar under the input, plus the three key numbers:
 * zxcvbn score, our ML model's opinion, and entropy.
 */
import { GLOSSARY } from "../utils/glossary.js";
import { ML_COLORS, SCORE_COLORS, SCORE_LABELS } from "../utils/format.js";
import { HealthBar } from "./PixelArt.jsx";
import { Stat } from "./ui.jsx";

/** Segmented health bar: score 0 -> 1/5 full, score 4 -> completely full. */
export function MeterBar({ score }) {
  const has = score !== null;
  return (
    <div aria-label={has ? `Strength ${score} of 4` : "No score yet"}>
      <HealthBar fraction={has ? (score + 1) / 5 : 0} color={has ? SCORE_COLORS[score] : undefined} />
      <div className="mt-2 flex justify-between">
        <span className="eyebrow">Password HP</span>
        <span className="eyebrow" style={has ? { color: SCORE_COLORS[score] } : undefined}>
          {has ? SCORE_LABELS[score] : "—"}
        </span>
      </div>
    </div>
  );
}

export default function KeyNumbers({ result }) {
  const ml = result.ml;
  return (
    <div className="fade-in grid grid-cols-3 gap-6">
      <Stat label="zxcvbn" tip={GLOSSARY.zxcvbn} value={`${result.score}/4`} color={SCORE_COLORS[result.score]} />
      <Stat
        label="ML model"
        tip={GLOSSARY.ml}
        value={ml.available ? ml.label : "—"}
        color={ml.available ? ML_COLORS[ml.label] : undefined}
      />
      <Stat
        label="Entropy"
        tip={`${GLOSSARY.entropy} Realistic estimate from zxcvbn: ${result.zxcvbn_entropy_bits} bits.`}
        value={`${Math.round(result.entropy_bits)} bits`}
      />
    </div>
  );
}
