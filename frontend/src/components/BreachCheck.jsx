/**
 * Privacy-safe breach check (HaveIBeenPwned + k-anonymity), entirely in the browser.
 * Includes the "How does this protect me?" diagram.
 */
import { useEffect, useState } from "react";
import { checkPwned, sha1Hex } from "../utils/hibp.js";
import { GLOSSARY } from "../utils/glossary.js";
import { InfoTip, Spinner } from "./ui.jsx";

export default function BreachCheck({ password, onResult }) {
  const [state, setState] = useState({ status: "idle" }); // idle | loading | done | error
  const [showHow, setShowHow] = useState(false);
  const [hashPreview, setHashPreview] = useState("");

  // A new password invalidates the previous result
  useEffect(() => {
    setState({ status: "idle" });
    onResult(null);
    if (password) sha1Hex(password).then(setHashPreview);
    else setHashPreview("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [password]);

  const run = async () => {
    setState({ status: "loading" });
    try {
      const result = await checkPwned(password);
      setState({ status: "done", ...result });
      onResult(result.count > 0);
    } catch {
      setState({ status: "error" });
    }
  };

  return (
    <div className="space-y-4">
      <p className="muted">
        Checks the HaveIBeenPwned database of 900M+ leaked passwords - without sending your
        password anywhere. <InfoTip text={GLOSSARY.kAnonymity} />
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-primary" onClick={run} disabled={!password || state.status === "loading"}>
          Check breaches
        </button>
        <button className="btn-ghost text-sm" onClick={() => setShowHow((s) => !s)} aria-expanded={showHow}>
          {showHow ? "Hide" : "How does this protect me?"}
        </button>
      </div>

      {state.status === "loading" && <Spinner label="Hashing locally and querying the range API..." />}
      {state.status === "error" && (
        <p className="text-sm text-orange-300">Couldn't reach HaveIBeenPwned. Check your internet connection.</p>
      )}
      {state.status === "done" &&
        (state.count > 0 ? (
          <div className="animate-rise rounded-xl border border-red-500/40 bg-red-500/10 p-4">
            <p className="font-semibold text-red-300">
              ⚠ Found in breaches {state.count.toLocaleString()} times
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Attackers try leaked passwords first (credential stuffing). Never use this password anywhere.
            </p>
          </div>
        ) : (
          <div className="animate-rise rounded-xl border border-neon-green/40 bg-neon-green/5 p-4">
            <p className="font-semibold text-neon-green">✓ Not found in any known breach</p>
            <p className="mt-1 text-xs text-slate-400">
              Compared against {state.suffixesReturned} hashes sharing prefix{" "}
              <span className="font-mono text-slate-300">{state.prefix}</span>. That doesn't make it strong - check the
              analysis too.
            </p>
          </div>
        ))}

      {showHow && <KAnonymityDiagram hash={hashPreview} />}
    </div>
  );
}

/** Simple 3-step diagram of what is sent where. */
function KAnonymityDiagram({ hash }) {
  const example = hash || "5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8";
  const prefix = example.slice(0, 5);
  const suffix = example.slice(5);
  return (
    <div className="animate-rise space-y-3 rounded-xl border border-neon-cyan/30 bg-ink-800/50 p-4 text-sm">
      <Step n="1" title="Your browser hashes the password (SHA-1)">
        <code className="block break-all font-mono text-xs">
          <span className="rounded bg-neon-cyan/20 px-0.5 text-neon-cyan">{prefix}</span>
          <span className="text-slate-500">{suffix}</span>
        </code>
      </Step>
      <Step n="2" title="Only the first 5 characters are sent">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="rounded border border-ink-600 px-2 py-1">Your device</span>
          <span className="text-neon-cyan">— "{prefix}" →</span>
          <span className="rounded border border-ink-600 px-2 py-1">api.pwnedpasswords.com</span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          There are only 16⁵ ≈ 1 million possible prefixes, so each one is shared by hundreds of leaked passwords
          (and countless others) - the server can't know which one is yours.
        </p>
      </Step>
      <Step n="3" title="HIBP returns ~800 matching suffixes; we compare locally">
        <p className="text-xs text-slate-400">
          The list (plus fake padding rows) comes back, and your browser checks whether{" "}
          <span className="font-mono text-slate-300">{suffix.slice(0, 10)}…</span> is in it. The full hash and the password
          never leave your device - not even to BreachLens's own server.
        </p>
      </Step>
    </div>
  );
}

function Step({ n, title, children }) {
  return (
    <div className="flex gap-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neon-cyan/15 text-xs font-bold text-neon-cyan">
        {n}
      </span>
      <div className="min-w-0 flex-1">
        <p className="mb-1 font-semibold text-slate-200">{title}</p>
        {children}
      </div>
    </div>
  );
}
