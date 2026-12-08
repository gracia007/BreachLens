/** AI Passphrase Generator page. */
import { useState } from "react";
import { api } from "../api/client.js";
import { ErrorText, Spinner } from "../components/ui.jsx";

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
      setError("Clipboard unavailable — copy it manually.");
    }
  };

  return (
    <div className="page">
      <h1 className="display">Strong passwords you can actually remember.</h1>
      <p className="lead">A few random words beat “P@ssw0rd!”.</p>

      <form onSubmit={generate} className="mt-12 flex flex-col gap-6 sm:flex-row sm:items-end">
        <input
          aria-label="Your interests, comma separated"
          className="field flex-1"
          placeholder="Interests (optional)"
          value={input}
          maxLength={160}
          onChange={(e) => setInput(e.target.value)}
        />
        <button className="btn-primary shrink-0" disabled={loading}>
          {loading ? "Generating" : "Generate"}
        </button>
      </form>

      <div className="mt-14">
        <ErrorText message={error} />
        {loading && <Spinner label="Generating and verifying" />}
        {results && !loading && (
          <div className="fade-in">
            <ul>
              {results.passphrases.map((p) => (
                <li key={p.passphrase} className="flex items-center justify-between gap-4 border-b border-line py-5">
                  <div className="min-w-0">
                    <code className="break-all font-mono text-lg text-fg">{p.passphrase}</code>
                    <p className="mt-1 text-xs text-faint">
                      {p.crack_time_display} to crack
                    </p>
                  </div>
                  <button className="shrink-0 text-sm text-muted hover:text-fg" onClick={() => copy(p.passphrase)}>
                    {copied === p.passphrase ? "Copied" : "Copy"}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
