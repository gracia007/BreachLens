/** About the Model: how it works, how well it works, and where it falls short. */
import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { EmptyState, ErrorText, Spinner, Stat } from "../components/ui.jsx";
import { COLORS } from "../utils/format.js";

const pct = (v) => `${(v * 100).toFixed(1)}%`;

export default function About() {
  const [m, setM] = useState(null);
  const [error, setError] = useState("");
  const [details, setDetails] = useState(false);

  useEffect(() => {
    api
      .modelMetrics()
      .then(setM)
      .catch((err) => setError(err.message));
  }, []);

  if (error) {
    return (
      <div className="page">
        {error.includes("not trained") ? (
          <EmptyState title="Model not trained yet.">
            Run <code>python ml/train.py</code>, then refresh.
          </EmptyState>
        ) : (
          <ErrorText message={error} />
        )}
      </div>
    );
  }
  if (!m) {
    return (
      <div className="page">
        <Spinner />
      </div>
    );
  }

  const chosen = m.models[0];

  return (
    <div className="page">
      <h1 className="display">About the model</h1>
      <p className="lead">A small classifier that labels passwords weak, medium or strong.</p>

      <div className="mt-12 grid grid-cols-2 gap-6">
        <Stat label="Accuracy" value={pct(chosen.accuracy)} />
        <Stat label="F1 score" value={pct(chosen.f1_macro)} />
      </div>

      <Section title="How it works">
        <ol className="space-y-3 text-sm text-muted">
          <li>
            <span className="text-faint">01</span>&nbsp; Split the password into 1–3 character chunks:{" "}
            <code className="text-fg">pa, as, ss1…</code>
          </li>
          <li>
            <span className="text-faint">02</span>&nbsp; Weight each chunk with TF-IDF — rare chunks count more.
          </li>
          <li>
            <span className="text-faint">03</span>&nbsp; Logistic Regression turns the weights into weak / medium /
            strong.
          </li>
        </ol>
      </Section>

      <button className="link mt-16 text-sm" onClick={() => setDetails((d) => !d)}>
        {details ? "Hide technical details" : "Show technical details"}
      </button>
      {details && (
        <div className="fade-in">
          <Section title="Compared with Random Forest">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-faint">
                  <th className="pb-3 font-normal" />
                  {["Accuracy", "F1", "Train time"].map((h) => (
                    <th key={h} className="pb-3 text-right font-normal">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {m.models.map((model) => (
                  <tr key={model.name} className="border-t border-line">
                    <td className="py-3 text-fg">
                      {model.name}
                      {model.name === m.selected_model && <span className="ml-2 text-xs text-faint">in use</span>}
                    </td>
                    <td className="py-3 text-right text-muted">{pct(model.accuracy)}</td>
                    <td className="py-3 text-right text-muted">{pct(model.f1_macro)}</td>
                    <td className="py-3 text-right text-muted">{model.train_seconds}s</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4 text-xs text-faint">
              Logistic Regression is nearly as accurate, smaller, faster and explainable.
            </p>
          </Section>

          <Section title="Confusion matrix">
            <ConfusionMatrix matrix={chosen.confusion_matrix} labels={m.labels} />
            <p className="mt-4 text-xs text-faint">Rows are the true label, columns the prediction.</p>
          </Section>

          <Section title="What it learned">
            <div className="space-y-4">
              {m.labels.map((label) => (
                <div key={label} className="flex gap-4 text-sm">
                  <span className="w-16 shrink-0 capitalize text-faint">{label}</span>
                  <span className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs text-muted">
                    {m.top_ngrams[label].slice(0, 10).map((g, i) => (
                      <span key={i}>{JSON.stringify(g)}</span>
                    ))}
                  </span>
                </div>
              ))}
            </div>
          </Section>

          <p className="mt-6 text-xs text-faint">
            {m.dataset.source} · {m.dataset.rows.toLocaleString()} passwords · 80/20 train/test split
          </p>
          <Section title="Limitations">
            <ul className="space-y-2 text-sm text-muted">
              {m.limitations.map((l) => (
                <li key={l}>— {l}</li>
              ))}
            </ul>
          </Section>
        </div>
      )}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="mt-16 border-t border-line pt-8">
      <h2 className="mb-6 font-serif text-2xl">{title}</h2>
      {children}
    </section>
  );
}

function ConfusionMatrix({ matrix, labels }) {
  const max = Math.max(...matrix.flat());
  return (
    <table className="text-center text-xs">
      <thead>
        <tr>
          <th />
          {labels.map((l) => (
            <th key={l} className="px-2 pb-2 font-normal capitalize text-faint">
              {l}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {matrix.map((row, i) => (
          <tr key={i}>
            <th className="pr-3 text-right font-normal capitalize text-faint">{labels[i]}</th>
            {row.map((v, j) => (
              <td key={j} className="p-0.5">
                {/* Brighter cell = more passwords. The diagonal is the correct predictions. */}
                <div
                  className="flex h-12 w-16 items-center justify-center rounded font-mono sm:w-20"
                  style={{
                    backgroundColor: `rgba(77,163,255,${0.06 + 0.5 * (v / max)})`,
                    color: i === j ? COLORS.fg : COLORS.muted,
                  }}
                >
                  {v}
                </div>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
