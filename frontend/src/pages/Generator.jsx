/** AI Passphrase Generator page. */
import { useState } from "react";
import { api } from "../api/client.js";
import { MeterBar } from "../components/StrengthMeter.jsx";
import { Badge, EmptyState, ErrorBox, Spinner } from "../components/ui.jsx";

const SOURCE_LABELS = { gemini: "Google Gemini", groq: "Groq (Llama)", offline: "Offline generator" };

export default function Generator() {
  const [input, setInput] = useState("");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  const interests = input
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 5);

  const generate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      setResults(await api.generate(interests));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      setError("Clipboard not available - select and copy the text manually.");
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
      <h1 className="text-2xl font-bold text-white sm:text-3xl">AI Passphrase Generator</h1>
      <p className="muted mt-1">
        Several random words are stronger <em>and</em> easier to remember than "P@ssw0rd!". Every suggestion is
        re-checked with zxcvbn - only "very strong" (score 4) ones are shown.
      </p>

      <form onSubmit={generate} className="card mt-6 space-y-4">
        <div>
          <label htmlFor="interests" className="label">
            Your interests (optional, comma separated)
          </label>
          <input
            id="interests"
            className="input"
            placeholder="cricket, music, chai"
            value={input}
            maxLength={160}
            onChange={(e) => setInput(e.target.value)}
          />
          {interests.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {interests.map((i) => (
                <Badge key={i}>{i}</Badge>
              ))}
            </div>
          )}
        </div>
        <button className="btn-primary w-full sm:w-auto" disabled={loading}>
          {loading ? "Generating..." : "Generate 3 passphrases"}
        </button>
        <p className="text-xs text-slate-500">
          Interests just make phrases memorable - the random words are what make them strong.
        </p>
      </form>

      <div className="mt-6 space-y-3">
        <ErrorBox message={error} />
        {loading && <Spinner label="Asking the generator and verifying strength..." />}
        {!loading && !results && (
          <EmptyState icon="✦" title="No passphrases yet">
            Add a few interests (or leave it blank) and hit generate.
          </EmptyState>
        )}
        {results && !loading && (
          <>
            <p className="text-xs text-slate-500">
              Source: <span className="text-slate-300">{SOURCE_LABELS[results.source] || results.source}</span>
            </p>
            {results.passphrases.map((p, i) => (
              <div key={p.passphrase} className="card animate-rise" style={{ animationDelay: `${i * 80}ms` }}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <code className="break-all font-mono text-lg text-neon-green">{p.passphrase}</code>
                  <button className="btn-ghost shrink-0 py-1.5 text-sm" onClick={() => copy(p.passphrase)}>
                    {copied === p.passphrase ? "✓ Copied" : "Copy"}
                  </button>
                </div>
                <div className="mt-3">
                  <MeterBar score={p.score} />
                </div>
                <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-400">
                  <span>Score {p.score}/4</span>
                  <span>{p.entropy_bits} bits</span>
                  <span>Offline crack time (bcrypt): {p.crack_time_display}</span>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
