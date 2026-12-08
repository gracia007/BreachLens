/**
 * Strength meter: zxcvbn score (0-4) as 5 animated segments,
 * shown next to our ML model's prediction and the entropy numbers.
 */
import { GLOSSARY } from "../utils/glossary.js";
import { ML_COLORS, SCORE_COLORS, SCORE_LABELS } from "../utils/format.js";
import { Badge, InfoTip } from "./ui.jsx";

export function MeterBar({ score }) {
  return (
    <div className="flex gap-1.5" aria-label={`Strength ${score} of 4`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="h-2.5 flex-1 overflow-hidden rounded-full bg-ink-700">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{
              width: score !== null && i <= score ? "100%" : "0%",
              backgroundColor: score !== null ? SCORE_COLORS[score] : "transparent",
              transitionDelay: `${i * 60}ms`,
            }}
          />
        </div>
      ))}
    </div>
  );
}

export default function StrengthMeter({ result }) {
  const score = result ? result.score : null;
  const ml = result?.ml;

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-medium text-slate-300">Strength</span>
          <span className="font-semibold transition-colors" style={{ color: score !== null ? SCORE_COLORS[score] : "#64748b" }}>
            {score !== null ? SCORE_LABELS[score] : "Start typing..."}
          </span>
        </div>
        <MeterBar score={score} />
      </div>

      {result && (
        <div className="animate-rise grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat
            title="zxcvbn score"
            tip={GLOSSARY.zxcvbn}
            value={<span style={{ color: SCORE_COLORS[score] }}>{score}/4</span>}
          />
          <Stat
            title="ML model"
            tip={GLOSSARY.ml}
            value={
              ml?.available ? (
                <span style={{ color: ML_COLORS[ml.label] }} className="capitalize">
                  {ml.label}
                </span>
              ) : (
                <span className="text-slate-500">n/a</span>
              )
            }
            sub={ml?.available ? `${Math.round(ml.confidence * 100)}% confident` : "model not trained"}
          />
          <Stat
            title="Entropy"
            tip={GLOSSARY.entropy}
            value={`${result.entropy_bits} bits`}
            sub={`${result.length} chars × log2(${result.pool_size})`}
          />
          <Stat
            title="Realistic entropy"
            tip={GLOSSARY.zxcvbnEntropy}
            value={`${result.zxcvbn_entropy_bits} bits`}
            sub="based on zxcvbn guesses"
          />
        </div>
      )}

      {result?.ml?.available && result.ml.label !== mapScore(score) && (
        <p className="text-xs text-slate-500">
          <Badge color="#eab308">Note</Badge>{" "}
          The ML model and zxcvbn disagree - the model only sees character patterns, while zxcvbn
          also knows dictionaries and dates.
        </p>
      )}
    </div>
  );
}

/** zxcvbn 0-1 = weak, 2 = medium, 3-4 = strong (same mapping used to label training data). */
function mapScore(score) {
  if (score === null) return null;
  return score <= 1 ? "weak" : score === 2 ? "medium" : "strong";
}

function Stat({ title, tip, value, sub }) {
  return (
    <div className="rounded-xl border border-ink-700 bg-ink-800/60 p-3">
      <div className="mb-1 flex items-center gap-1.5 text-xs text-slate-400">
        {title} {tip && <InfoTip text={tip} />}
      </div>
      <div className="font-mono text-lg font-semibold text-white">{value}</div>
      {sub && <div className="mt-0.5 text-[11px] text-slate-500">{sub}</div>}
    </div>
  );
}
