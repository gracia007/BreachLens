/**
 * Personal-info leak check. Values live only in React state; the server never stores or logs them.
 */
import { COLORS } from "../utils/format.js";
import { GLOSSARY } from "../utils/glossary.js";
import { InfoTip } from "./ui.jsx";

const FIELDS = [
  { key: "first_name", label: "First name" },
  { key: "birth_year", label: "Birth year", inputMode: "numeric", maxLength: 4 },
  { key: "pet_name", label: "Pet" },
  { key: "city", label: "City" },
  { key: "favourite_team", label: "Team" },
];

export default function LeakCheck({ values, onChange, result }) {
  const update = (key, value) => {
    const clean = key === "birth_year" ? value.replace(/\D/g, "") : value;
    onChange({ ...values, [key]: clean });
  };

  return (
    <div className="space-y-6">
      <p className="flex items-center gap-1.5 text-sm text-muted">
        Optional. Attackers who know you try these first. <InfoTip text={GLOSSARY.targeted} />
      </p>
      <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <input
            key={f.key}
            aria-label={f.label}
            className="field text-sm"
            placeholder={f.label}
            value={values[f.key] || ""}
            maxLength={f.maxLength || 64}
            inputMode={f.inputMode}
            autoComplete="off"
            onChange={(e) => update(f.key, e.target.value)}
          />
        ))}
      </div>

      {result && result.checked.length > 0 && (
        <p className="fade-in font-serif text-2xl" style={{ color: result.leaked ? COLORS.bad : COLORS.good }}>
          {result.leaked
            ? `Contains your ${result.matches.map((m) => m.label.toLowerCase()).join(" and ")}.`
            : "None of your details appear in it."}
        </p>
      )}
    </div>
  );
}
