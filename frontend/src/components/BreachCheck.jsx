/**
 * Privacy-safe breach check (HaveIBeenPwned + k-anonymity), entirely in the browser.
 */
import { COLORS } from "../utils/format.js";
import { useEffect, useState } from "react";
import { checkPwned, sha1Hex } from "../utils/hibp.js";
import { Spinner } from "./ui.jsx";

export default function BreachCheck({ password, onResult }) {
  const [state, setState] = useState({ status: "idle" }); // idle | loading | done | error
  const [showHow, setShowHow] = useState(false);
  const [hash, setHash] = useState("");

  // A new password invalidates the previous result
  useEffect(() => {
    setState({ status: "idle" });
    onResult(null);
    if (password) sha1Hex(password).then(setHash);
    else setHash("");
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
    <div className="space-y-6">
      <p className="text-sm text-muted">Your password never leaves this device — only 5 characters of its hash do.</p>

      <div className="flex flex-wrap items-center gap-4">
        <button className="btn-quiet" onClick={run} disabled={!password || state.status === "loading"}>
          Check breaches
        </button>
        <button className="link text-sm" onClick={() => setShowHow((s) => !s)} aria-expanded={showHow}>
          {showHow ? "Hide" : "How does this protect me?"}
        </button>
      </div>

      {state.status === "loading" && <Spinner label="Checking" />}
      {state.status === "error" && <p className="text-sm text-bad">Couldn't reach HaveIBeenPwned.</p>}
      {state.status === "done" && (
        <p className="fade-in font-serif text-2xl" style={{ color: state.count > 0 ? COLORS.bad : COLORS.good }}>
          {state.count > 0 ? `Seen in breaches ${state.count.toLocaleString()} times.` : "Not found in any known breach."}
        </p>
      )}

      {showHow && <KAnonymityDiagram hash={hash || "5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8"} />}
    </div>
  );
}

/** Three-step explanation of k-anonymity. */
function KAnonymityDiagram({ hash }) {
  const prefix = hash.slice(0, 5);
  const suffix = hash.slice(5);
  const steps = [
    {
      title: "Hash it here",
      body: (
        <code className="break-all font-mono text-xs">
          <span className="text-fg">{prefix}</span>
          <span className="text-faint">{suffix}</span>
        </code>
      ),
    },
    {
      title: "Send only 5 characters",
      body: (
        <span>
          <span className="font-mono text-fg">{prefix}</span> → HaveIBeenPwned. Hundreds of leaked passwords share it.
        </span>
      ),
    },
    { title: "Compare locally", body: "~800 matches come back; your browser looks for the rest of the hash itself." },
  ];
  return (
    <ol className="fade-in space-y-4 border-l border-line pl-5">
      {steps.map((s, i) => (
        <li key={s.title} className="text-sm text-muted">
          <span className="eyebrow">0{i + 1}</span>
          <p className="mt-1 text-fg">{s.title}</p>
          <div className="mt-1">{s.body}</div>
        </li>
      ))}
    </ol>
  );
}
