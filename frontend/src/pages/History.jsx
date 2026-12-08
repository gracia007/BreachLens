/** History page: chart of score & entropy over time + table. No passwords exist here. */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api/client.js";
import { Badge, EmptyState, ErrorBox, Spinner } from "../components/ui.jsx";
import { ML_COLORS, SCORE_COLORS, SCORE_LABELS, formatDate } from "../utils/format.js";

export default function History() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  const load = () =>
    api
      .history()
      .then(setItems)
      .catch((err) => setError(err.message));

  useEffect(() => {
    load();
  }, []);

  const clear = async () => {
    if (!window.confirm("Delete all your saved analysis history? This cannot be undone.")) return;
    await api.clearHistory();
    load();
  };

  const chartData = (items || []).map((it, i) => ({
    name: `#${i + 1}`,
    date: formatDate(it.created_at),
    score: it.score,
    entropy: it.entropy_bits,
  }));

  const first = items?.[0];
  const last = items?.[items.length - 1];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">Your History</h1>
          <p className="muted mt-1">Only scores, lengths, entropy and weakness types are stored - never passwords.</p>
        </div>
        {items?.length > 0 && (
          <button className="btn-ghost text-sm" onClick={clear}>
            Clear history
          </button>
        )}
      </div>

      <ErrorBox message={error} />
      {!items && !error && <Spinner />}
      {items && items.length === 0 && (
        <EmptyState icon="📈" title="No saved analyses yet">
          Analyze a password and click "Save result to my history".{" "}
          <Link to="/analyzer" className="text-neon-cyan hover:underline">
            Go to the Analyzer
          </Link>
        </EmptyState>
      )}

      {items && items.length > 0 && (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <Summary label="Analyses saved" value={items.length} />
            <Summary label="First score" value={`${first.score}/4`} color={SCORE_COLORS[first.score]} />
            <Summary
              label="Latest score"
              value={`${last.score}/4`}
              color={SCORE_COLORS[last.score]}
              sub={last.score > first.score ? "▲ improving" : last.score < first.score ? "▼ worse" : "→ steady"}
            />
          </div>

          <section className="card">
            <h2 className="section-title mb-4">Improvement over time</h2>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid stroke="#16223a" />
                <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 11 }} />
                <YAxis yAxisId="score" domain={[0, 4]} ticks={[0, 1, 2, 3, 4]} tick={{ fill: "#64748b", fontSize: 11 }} />
                <YAxis yAxisId="entropy" orientation="right" tick={{ fill: "#64748b", fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ background: "#0d1628", border: "1px solid #24344f", borderRadius: 12, fontSize: 12 }}
                  labelFormatter={(_, p) => p?.[0]?.payload.date}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line yAxisId="score" type="monotone" dataKey="score" name="zxcvbn score" stroke="#3dff9a" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line yAxisId="entropy" type="monotone" dataKey="entropy" name="Entropy (bits)" stroke="#22d3ee" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </section>

          <section className="card overflow-x-auto">
            <h2 className="section-title mb-4">All analyses</h2>
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr>
                  <th className="pb-2">Date</th>
                  <th className="pb-2">Score</th>
                  <th className="pb-2">ML</th>
                  <th className="pb-2">Length</th>
                  <th className="pb-2">Entropy</th>
                  <th className="pb-2">Weaknesses</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-700">
                {[...items].reverse().map((it) => (
                  <tr key={it.id}>
                    <td className="py-2 text-slate-400">{formatDate(it.created_at)}</td>
                    <td className="py-2" style={{ color: SCORE_COLORS[it.score] }}>
                      {SCORE_LABELS[it.score]}
                    </td>
                    <td className="py-2 capitalize" style={{ color: ML_COLORS[it.ml_label] || "#64748b" }}>
                      {it.ml_label || "-"}
                    </td>
                    <td className="py-2 font-mono">{it.length}</td>
                    <td className="py-2 font-mono">{it.entropy_bits}</td>
                    <td className="py-2">
                      <div className="flex flex-wrap gap-1">
                        {it.weaknesses.length === 0 && <span className="text-neon-green">none</span>}
                        {it.weaknesses.map((w) => (
                          <Badge key={w} color="#f97316">
                            {w.replace(/_/g, " ")}
                          </Badge>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </div>
  );
}

function Summary({ label, value, color = "#e2e8f0", sub }) {
  return (
    <div className="card py-4">
      <p className="text-xs uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-1 font-mono text-2xl font-bold" style={{ color }}>
        {value}
      </p>
      {sub && <p className="text-xs text-slate-400">{sub}</p>}
    </div>
  );
}
