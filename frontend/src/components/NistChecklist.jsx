/** NIST SP 800-63B pass/fail checklist. */
import { GLOSSARY } from "../utils/glossary.js";
import { InfoTip } from "./ui.jsx";

export default function NistChecklist({ nist }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="muted">
          Official US guidelines for passwords <InfoTip text={GLOSSARY.nist} />
        </p>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${
            nist.compliant ? "bg-neon-green/15 text-neon-green" : "bg-red-500/15 text-red-300"
          }`}
        >
          {nist.passed}/{nist.total} required · {nist.compliant ? "Compliant" : "Not compliant"}
        </span>
      </div>
      <ul className="divide-y divide-ink-700 rounded-xl border border-ink-700">
        {nist.checks.map((c) => (
          <li key={c.id} className="flex items-start gap-3 px-3 py-2.5">
            <span
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                c.passed
                  ? "bg-neon-green/15 text-neon-green"
                  : c.required
                    ? "bg-red-500/15 text-red-300"
                    : "bg-yellow-500/15 text-yellow-300"
              }`}
            >
              {c.passed ? "✓" : c.required ? "✕" : "!"}
            </span>
            <div>
              <p className="text-sm text-slate-200">
                {c.rule}
                {!c.required && <span className="ml-2 text-[10px] uppercase text-slate-500">recommended</span>}
              </p>
              <p className="text-xs text-slate-500">{c.explanation}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="text-xs text-slate-500">{nist.note}</p>
    </div>
  );
}
