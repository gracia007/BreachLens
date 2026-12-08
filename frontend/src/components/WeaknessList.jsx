/** List of weaknesses found + zxcvbn's suggestions. */
export default function WeaknessList({ weaknesses, feedback }) {
  if (!weaknesses.length) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-neon-green/30 bg-neon-green/5 p-4 text-sm">
        <span className="text-neon-green">✓</span>
        <span className="text-slate-300">No obvious weaknesses found. Nice work!</span>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {weaknesses.map((w, i) => (
          <li
            key={w.code}
            className="animate-rise flex gap-3 rounded-xl border border-ink-700 bg-ink-800/50 p-3"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <span className="mt-0.5 text-orange-400">⚠</span>
            <div>
              <p className="text-sm font-semibold text-slate-100">{w.title}</p>
              <p className="text-xs text-slate-400">{w.detail}</p>
            </div>
          </li>
        ))}
      </ul>
      {feedback?.suggestions?.length > 0 && (
        <div className="rounded-xl bg-ink-800/40 p-3 text-xs text-slate-400">
          <span className="font-semibold text-neon-cyan">Tips: </span>
          {feedback.suggestions.join(" ")}
        </div>
      )}
    </div>
  );
}
