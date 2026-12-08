/**
 * Personal-info leak check form. The values stay in React state only;
 * they're sent with the analyze request but never stored or logged by the server.
 */
import { GLOSSARY } from "../utils/glossary.js";
import { InfoTip } from "./ui.jsx";

const FIELDS = [
  { key: "first_name", label: "First name", placeholder: "e.g. Priya" },
  { key: "birth_year", label: "Birth year", placeholder: "e.g. 2002", inputMode: "numeric", maxLength: 4 },
  { key: "pet_name", label: "Pet name", placeholder: "e.g. Bruno" },
  { key: "city", label: "City", placeholder: "e.g. Chennai" },
  { key: "favourite_team", label: "Favourite team", placeholder: "e.g. CSK" },
];

export default function LeakCheck({ values, onChange, result }) {
  const update = (key, value) => {
    const clean = key === "birth_year" ? value.replace(/\D/g, "") : value;
    onChange({ ...values, [key]: clean });
  };

  return (
    <div className="space-y-4">
      <p className="muted">
        Optional. Hackers who know you try your name, pet and birthday first.{" "}
        <InfoTip text={GLOSSARY.targeted} /> These details are never saved.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <div key={f.key}>
            <label className="label" htmlFor={f.key}>
              {f.label}
            </label>
            <input
              id={f.key}
              className="input py-2"
              placeholder={f.placeholder}
              value={values[f.key] || ""}
              maxLength={f.maxLength || 64}
              inputMode={f.inputMode}
              autoComplete="off"
              onChange={(e) => update(f.key, e.target.value)}
            />
          </div>
        ))}
      </div>

      {result && result.checked.length > 0 && (
        <div
          className={`animate-rise rounded-xl border p-4 text-sm ${
            result.leaked ? "border-red-500/40 bg-red-500/10" : "border-neon-green/40 bg-neon-green/5"
          }`}
        >
          {result.leaked ? (
            <>
              <p className="font-semibold text-red-300">
                ⚠ Your password contains your {result.matches.map((m) => m.label.toLowerCase()).join(", ")}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Tools like CUPP build wordlists from exactly this kind of information - including leetspeak versions
                (Bruno → Br0n0). Anyone who follows you on social media could guess it.
              </p>
            </>
          ) : (
            <p className="font-semibold text-neon-green">✓ None of your personal details appear in the password</p>
          )}
        </div>
      )}
    </div>
  );
}
