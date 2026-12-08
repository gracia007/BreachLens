/**
 * Analyzer page: live strength meter + attack simulator + breach check +
 * personal-info leak check + NIST grader.
 *
 * Flow: user types -> wait 400 ms after the last keystroke (debounce) ->
 * POST /api/analyze -> render the result. The breach check runs in the browser
 * and its yes/no result is passed along so the attack simulator can use it.
 */
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import AttackTimeline from "../components/AttackTimeline.jsx";
import BreachCheck from "../components/BreachCheck.jsx";
import LeakCheck from "../components/LeakCheck.jsx";
import NistChecklist from "../components/NistChecklist.jsx";
import StrengthMeter from "../components/StrengthMeter.jsx";
import WeaknessList from "../components/WeaknessList.jsx";
import { EmptyState, ErrorBox, Spinner } from "../components/ui.jsx";
import { useAuth } from "../utils/auth.jsx";
import { useDebounce } from "../utils/useDebounce.js";

export default function Analyzer() {
  const { isLoggedIn } = useAuth();
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [personal, setPersonal] = useState({});
  const [breached, setBreached] = useState(null); // null = not checked yet
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saveMsg, setSaveMsg] = useState("");
  const latestRequest = useRef(0);

  // Debounce each piece of state separately. (Don't debounce a new object like
  // {password, personal}: it would be a "different" value on every render and
  // the API would be called in an endless loop.)
  const debouncedPassword = useDebounce(password, 400);
  const debouncedPersonal = useDebounce(personal, 400);

  const buildPayload = (extra = {}) => {
    // Only send personal fields that have a value
    const personal_info = Object.fromEntries(Object.entries(debouncedPersonal).filter(([, v]) => v));
    return {
      password: debouncedPassword,
      personal_info: Object.keys(personal_info).length ? personal_info : null,
      breached,
      ...extra,
    };
  };

  useEffect(() => {
    if (!debouncedPassword) {
      setResult(null);
      setError("");
      return;
    }
    // Ignore out-of-order responses: only the newest request may update the screen
    const requestId = ++latestRequest.current;
    setLoading(true);
    setSaveMsg("");
    const isLatest = () => requestId === latestRequest.current;
    api
      .analyze(buildPayload())
      .then((data) => {
        if (isLatest()) {
          setResult(data);
          setError("");
        }
      })
      .catch((err) => {
        if (isLatest()) setError(err.message);
      })
      .finally(() => {
        if (isLatest()) setLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedPassword, debouncedPersonal, breached]);

  const saveToHistory = async () => {
    try {
      await api.analyze(buildPayload({ save_history: true }));
      setSaveMsg("Saved! Only the score, length, entropy and weakness types were stored - never the password.");
    } catch (err) {
      setSaveMsg(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Password Analyzer</h1>
        <p className="muted mt-1">
          See your password the way an attacker does. Analysis happens over HTTPS and nothing you type is stored.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Left column: input + strength */}
        <div className="space-y-6 lg:col-span-3">
          <section className="card space-y-5">
            <div>
              <label htmlFor="password" className="label">
                Password to test
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={visible ? "text" : "password"}
                  className="input pr-20 font-mono text-lg"
                  placeholder="Type a password..."
                  value={password}
                  maxLength={128}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setVisible((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-400 hover:text-neon-cyan"
                  aria-label={visible ? "Hide password" : "Show password"}
                >
                  {visible ? "Hide" : "Show"}
                </button>
              </div>
              <div className="mt-2 flex h-5 items-center justify-between text-xs text-slate-500">
                <span>{password.length}/128 characters</span>
                {loading && <Spinner label="Analysing..." />}
              </div>
            </div>
            <StrengthMeter result={password ? result : null} />
            <ErrorBox message={error} />
          </section>

          {result && password ? (
            <>
              <section className="card animate-rise">
                <h2 className="section-title mb-4">Weaknesses found</h2>
                <WeaknessList weaknesses={result.weaknesses} feedback={result.feedback} />
              </section>

              <section className="card animate-rise">
                <h2 className="section-title mb-1">⚔ Attack Simulator</h2>
                <p className="muted mb-4">How long would your password survive each type of attack?</p>
                <AttackTimeline simulation={result.attacks} />
              </section>
            </>
          ) : (
            <EmptyState icon="⌨" title="Type a password to see the attack simulation">
              Try a few: <code className="text-neon-cyan">password123</code>,{" "}
              <code className="text-neon-cyan">Rahul@123</code>,{" "}
              <code className="text-neon-cyan">Lantern-Orbit-Velvet-73!</code>
            </EmptyState>
          )}
        </div>

        {/* Right column: breach check, leak check, NIST */}
        <div className="space-y-6 lg:col-span-2">
          <section className="card">
            <h2 className="section-title mb-3">🔒 Breach Check</h2>
            <BreachCheck password={password} onResult={setBreached} />
          </section>

          <section className="card">
            <h2 className="section-title mb-3">🎯 Personal Info Leak Check</h2>
            <LeakCheck values={personal} onChange={setPersonal} result={password ? result?.personal_info : null} />
          </section>

          {result && password && (
            <section className="card animate-rise">
              <h2 className="section-title mb-3">📋 NIST SP 800-63B Grade</h2>
              <NistChecklist nist={result.nist} />
            </section>
          )}

          {result && password && (
            <section className="card">
              {isLoggedIn ? (
                <>
                  <button className="btn-ghost w-full" onClick={saveToHistory}>
                    Save result to my history
                  </button>
                  {saveMsg && <p className="mt-2 text-xs text-slate-400">{saveMsg}</p>}
                </>
              ) : (
                <p className="muted text-center">
                  <Link to="/login" className="text-neon-cyan hover:underline">
                    Log in
                  </Link>{" "}
                  to track your password hygiene over time.
                </p>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
