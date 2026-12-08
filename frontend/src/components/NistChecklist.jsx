/** NIST SP 800-63B checklist: rule names only; the reason is in each "?". */
import { GLOSSARY } from "../utils/glossary.js";
import { InfoTip } from "./ui.jsx";

export default function NistChecklist({ nist }) {
  return (
    <div className="space-y-6">
      <p className="flex items-center gap-1.5 text-sm text-muted">
        {nist.passed} of {nist.total} required rules passed
        <InfoTip text={`${GLOSSARY.nist} ${nist.note}`} />
      </p>
      <ul>
        {nist.checks.map((c) => (
          <li key={c.id} className="flex items-center gap-3 border-b border-line py-3 text-sm last:border-0">
            <span className={`w-4 text-center ${c.passed ? "text-good" : c.required ? "text-bad" : "text-warn"}`}>
              {c.passed ? "✓" : c.required ? "✕" : "·"}
            </span>
            <span className={c.passed ? "text-muted" : "text-fg"}>{c.rule}</span>
            <InfoTip text={c.explanation} />
          </li>
        ))}
      </ul>
    </div>
  );
}
