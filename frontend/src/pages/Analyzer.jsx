/**
 * Analyzer page.
 *
 * Layout (top to bottom): one big password field -> thin strength line ->
 * one-sentence verdict -> three key numbers -> weaknesses -> tabs with details
 * (attacks, breach check, personal info, NIST).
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
import PixelSprite, { CRAWLER, PADLOCK } from "../components/PixelArt.jsx";
import KeyNumbers, { MeterBar } from "../components/StrengthMeter.jsx";
import WeaknessList from "../components/WeaknessList.jsx";
import { ErrorText, Spinner, Tabs } from "../components/ui.jsx";
import { useAuth } from "../utils/auth.jsx";
import { timeColor } from "../utils/format.js";
import { useDebounce } from "../utils/useDebounce.js";

const TABS = [
  { id: "attacks", label: "Attacks" },
  { id: "breach", label: "Breaches" },
  { id: "personal", label: "Personal info" },
  { id: "nist", label: "NIST" },
];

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
  const [tab, setTab] = useState("attacks");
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
    const isLatest = () => requestId === latestRequest.current;
    setLoading(true);
    setSaveMsg("");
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
      setSaveMsg("Saved — only the score and stats, never the password.");
    } catch (err) {
      setSaveMsg(err.message);
    }
  };

  const shown = password && result; // hide stale results when the field is cleared
  const fastest = shown && result.attacks.attacks.find((a) => a.name === result.attacks.fastest_attack);

  return (
    <div className="page">
      <h1 className="display">How long would your password survive?</h1>

      {/* Password field */}
      <div className="mt-12">
        <div className="relative">
          <input
            id="password"
            aria-label="Password to test"
            type={visible ? "text" : "password"}
            className="field pr-16 font-mono text-xl"
            placeholder="Type a password — never stored"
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
            className="absolute right-0 top-1/2 -translate-y-1/2 text-xs text-faint hover:text-fg"
            aria-label={visible ? "Hide password" : "Show password"}
          >
            {visible ? "Hide" : "Show"}
          </button>
        </div>
        <MeterBar score={shown ? result.score : null} />
        <div className="mt-3 flex h-4 justify-end">{loading && <Spinner label="Analysing" />}</div>
      </div>

      <ErrorText message={error} />

      {shown && (
        <div className="fade-in">
          {/* Verdict */}
          <section className="mt-14 flex items-center gap-6">
            {/* Arcade touch: a bug if it falls within a day, a padlock if it holds */}
            <PixelSprite
              rows={fastest?.crackable && fastest.seconds < 86400 ? CRAWLER : PADLOCK}
              scale={4}
              className="bob shrink-0"
            />
            <div>
              <p className="font-serif text-3xl leading-tight sm:text-4xl">
                Cracked{" "}
                <span style={{ color: timeColor(fastest?.seconds) }}>
                  {result.attacks.overall_time_display === "instantly"
                    ? "instantly"
                    : `in ${result.attacks.overall_time_display}`}
                </span>
                .
              </p>
            </div>
          </section>

          <section className="mt-10">
            <KeyNumbers result={result} />
          </section>

          <section className="mt-10">
            <WeaknessList weaknesses={result.weaknesses} />
          </section>

          {/* Details */}
          <section className="mt-16">
            <Tabs tabs={TABS} active={tab} onChange={setTab} />
            <div className="pt-8">
              {tab === "attacks" && <AttackTimeline simulation={result.attacks} />}
              {tab === "nist" && <NistChecklist nist={result.nist} />}
              {/* Hidden instead of removed, so a breach result survives switching tabs */}
              <div className={tab === "breach" ? "" : "hidden"}>
                <BreachCheck password={password} onResult={setBreached} />
              </div>
              <div className={tab === "personal" ? "" : "hidden"}>
                <LeakCheck values={personal} onChange={setPersonal} result={result.personal_info} />
              </div>
            </div>
          </section>

          <div className="mt-16 text-sm">
            {isLoggedIn ? (
              <>
                <button className="link" onClick={saveToHistory}>
                  Save to history
                </button>
                {saveMsg && <span className="ml-3 text-faint">{saveMsg}</span>}
              </>
            ) : (
              <span className="text-faint">
                <Link to="/login" className="link">
                  Log in
                </Link>{" "}
                to track progress over time.
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
