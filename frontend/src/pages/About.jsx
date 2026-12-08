/** About the Model: dataset, metrics, comparison chart, confusion matrix, explainability. */
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api/client.js";
import { EmptyState, ErrorBox, Spinner } from "../components/ui.jsx";

const pct = (v) => `${(v * 100).toFixed(1)}%`;

export default function About() {
  const [m, setM] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.modelMetrics().then(setM).catch((err) => setError(err.message));
  }, []);

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        {error.includes("not trained") ? (
          <EmptyState icon="🧠" title="Model not trained yet">
            Run <code className="text-neon-cyan">python ml/train.py</code> from the project root, then refresh.
          </EmptyState>
        ) : (
          <ErrorBox message={error} />
        )}
      </div>
    );
  }
  if (!m) return <div className="mx-auto max-w-3xl px-4 py-10"><Spinner /></div>;

  const chosen = m.models[0];
  const comparison = ["accuracy", "precision_macro", "recall_macro", "f1_macro"].map((key) => ({
    metric: key.replace("_macro", "").replace(/^\w/, (c) => c.toUpperCase()),
    ...Object.fromEntries(m.models.map((model) => [model.name, model[key]])),
  }));

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:py-10">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">About the Model</h1>
        <p className="muted mt-1">
          Alongside zxcvbn, BreachLens uses its own machine-learning classifier that labels passwords as weak, medium or
          strong. Here's exactly how well it works - and where it doesn't.
        </p>
      </div>

      <section className="card grid gap-6 md:grid-cols-2">
        <div>
          <h2 className="section-title mb-3">How it works</h2>
          <ol className="space-y-3 text-sm text-slate-300">
            <li>
              <span className="font-mono text-neon-cyan">1.</span> Split the password into character chunks (n-grams of
              1-3 chars): <code className="text-slate-400">"pass1" → p, a, pa, as, pas, ss1 …</code>
            </li>
            <li>
              <span className="font-mono text-neon-cyan">2.</span> Weight each chunk with <b>TF-IDF</b>, so distinctive
              chunks count more than ones that appear everywhere.
            </li>
            <li>
              <span className="font-mono text-neon-cyan">3.</span> A <b>Logistic Regression</b> learns one weight per
              chunk per class and outputs probabilities for weak / medium / strong.
            </li>
          </ol>
        </div>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <Info label="Dataset" value={m.dataset.source} />
          <Info label="Rows" value={m.dataset.rows.toLocaleString()} />
          <Info label="Train / test" value={`${m.dataset.train_rows.toLocaleString()} / ${m.dataset.test_rows.toLocaleString()}`} />
          <Info label="Selected model" value={m.selected_model} />
          <Info label="Features" value={m.features} wide />
        </dl>
      </section>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Accuracy", chosen.accuracy],
          ["Precision", chosen.precision_macro],
          ["Recall", chosen.recall_macro],
          ["F1 score", chosen.f1_macro],
        ].map(([label, v]) => (
          <div key={label} className="card py-4">
            <p className="text-xs uppercase tracking-wider text-slate-500">{label}</p>
            <p className="mt-1 font-mono text-2xl font-bold text-neon-green">{pct(v)}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="card">
          <h2 className="section-title mb-3">Logistic Regression vs Random Forest</h2>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={comparison} margin={{ left: -15 }}>
              <CartesianGrid stroke="#16223a" vertical={false} />
              <XAxis dataKey="metric" tick={{ fill: "#94a3b8", fontSize: 11 }} />
              <YAxis domain={[0, 1]} tickFormatter={(v) => `${v * 100}%`} tick={{ fill: "#64748b", fontSize: 11 }} />
              <Tooltip formatter={(v) => pct(v)} contentStyle={{ background: "#0d1628", border: "1px solid #24344f", borderRadius: 12, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Logistic Regression" fill="#22d3ee" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Random Forest" fill="#3dff9a" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <p className="mt-2 text-xs text-slate-500">
            We ship Logistic Regression: nearly as accurate, a much smaller file, faster predictions, and its weights are
            explainable (see below).
          </p>
        </section>

        <section className="card">
          <h2 className="section-title mb-1">Confusion matrix</h2>
          <p className="mb-3 text-xs text-slate-500">Rows = true label, columns = predicted. The diagonal is correct.</p>
          <ConfusionMatrix matrix={chosen.confusion_matrix} labels={m.labels} />
        </section>
      </div>

      <section className="card">
        <h2 className="section-title mb-3">What the model learned (top character n-grams)</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {m.labels.map((label) => (
            <div key={label}>
              <p className="mb-2 text-sm font-semibold capitalize text-slate-200">→ {label}</p>
              <div className="flex flex-wrap gap-1.5">
                {m.top_ngrams[label].map((g, i) => (
                  <code key={i} className="rounded bg-ink-800 px-1.5 py-0.5 font-mono text-xs text-slate-300">
                    {JSON.stringify(g)}
                  </code>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2 className="section-title mb-3">Limitations (be honest!)</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-400">
          {m.limitations.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-slate-500">Trained {new Date(m.trained_at).toLocaleString()}.</p>
      </section>
    </div>
  );
}

function Info({ label, value, wide }) {
  return (
    <div className={`rounded-xl border border-ink-700 bg-ink-800/50 p-3 ${wide ? "col-span-2" : ""}`}>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-slate-200">{value}</dd>
    </div>
  );
}

function ConfusionMatrix({ matrix, labels }) {
  const max = Math.max(...matrix.flat());
  return (
    <div className="overflow-x-auto">
      <table className="mx-auto text-center text-xs">
        <thead>
          <tr>
            <th className="p-2" />
            {labels.map((l) => (
              <th key={l} className="p-2 font-medium capitalize text-slate-400">
                {l}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.map((row, i) => (
            <tr key={i}>
              <th className="p-2 text-right font-medium capitalize text-slate-400">{labels[i]}</th>
              {row.map((v, j) => (
                <td
                  key={j}
                  className="h-14 w-16 rounded font-mono text-sm sm:w-20"
                  style={{
                    backgroundColor: i === j ? `rgba(61,255,154,${0.15 + 0.6 * (v / max)})` : `rgba(239,68,68,${0.08 + 0.5 * (v / max)})`,
                    color: "#f1f5f9",
                  }}
                >
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
