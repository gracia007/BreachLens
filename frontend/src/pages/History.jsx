/** History page: score over time + a plain list. No passwords exist here. */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api/client.js";
import { EmptyState, ErrorText, Spinner, Stat } from "../components/ui.jsx";
import { COLORS, SCORE_COLORS, SCORE_LABELS, TOOLTIP_STYLE, formatDate } from "../utils/format.js";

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
    if (!window.confirm("Delete all saved history? This cannot be undone.")) return;
    await api.clearHistory();
    load();
  };

  const chartData = (items || []).map((it) => ({ date: formatDate(it.created_at), score: it.score }));
  const first = items?.[0];
  const last = items?.[items.length - 1];

  return (
    <div className="page">
      <h1 className="display">Your progress</h1>
      <p className="lead">Only scores and stats are saved — never passwords.</p>

      <div className="mt-12">
        <ErrorText message={error} />
        {!items && !error && <Spinner />}
        {items?.length === 0 && (
          <EmptyState title="Nothing saved yet.">
            Analyze a password, then choose “Save to history”.{" "}
            <Link to="/analyzer" className="link">
              Analyze
            </Link>
          </EmptyState>
        )}

        {items?.length > 0 && (
          <div className="fade-in space-y-14">
            <div className="grid grid-cols-3 gap-6">
              <Stat label="Saved" value={items.length} />
              <Stat label="First" value={`${first.score} / 4`} color={SCORE_COLORS[first.score]} />
              <Stat label="Latest" value={`${last.score} / 4`} color={SCORE_COLORS[last.score]} />
            </div>

            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={chartData} margin={{ top: 5, right: 5, left: -30, bottom: 0 }}>
                <XAxis dataKey="date" hide />
                <YAxis domain={[0, 4]} ticks={[0, 2, 4]} tick={{ fill: COLORS.faint, fontSize: 10, fontFamily: "Silkscreen" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={{ color: COLORS.muted }} />
                {/* "stepAfter" = flat steps instead of smooth curves (pixel look); square dots */}
                <Line
                  type="stepAfter"
                  dataKey="score"
                  name="Score"
                  stroke={COLORS.accent}
                  strokeWidth={3}
                  isAnimationActive={false}
                  dot={({ cx, cy, index }) => <rect key={index} x={cx - 3} y={cy - 3} width={6} height={6} fill={COLORS.glow} />}
                />
              </LineChart>
            </ResponsiveContainer>

            <ul>
              {[...items].reverse().map((it) => (
                <li key={it.id} className="flex items-baseline justify-between gap-4 border-b border-line py-4 text-sm">
                  <span className="text-faint">{formatDate(it.created_at)}</span>
                  <span className="flex-1 truncate text-muted">
                    {it.length} chars · {Math.round(it.entropy_bits)} bits
                    {it.weaknesses.length > 0 && ` · ${it.weaknesses.length} weakness${it.weaknesses.length > 1 ? "es" : ""}`}
                  </span>
                  <span style={{ color: SCORE_COLORS[it.score] }}>{SCORE_LABELS[it.score]}</span>
                </li>
              ))}
            </ul>

            <button className="link text-sm" onClick={clear}>
              Clear history
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
