/**
 * Attack Simulator visual: animated horizontal bars showing how long the
 * password survives each attack, on a LOGARITHMIC time axis
 * (each tick is ~10-100x longer than the previous one - otherwise "1 second"
 * and "1000 years" couldn't fit on the same chart).
 */
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { GLOSSARY } from "../utils/glossary.js";
import { timeColor } from "../utils/format.js";
import { InfoTip } from "./ui.jsx";

const MAX_POS = 12; // right edge of the chart = "survives / resists"
const TICKS = [
  { pos: 0, label: "now" },
  { pos: Math.log10(60), label: "1 min" },
  { pos: Math.log10(3600), label: "1 hr" },
  { pos: Math.log10(86400), label: "1 day" },
  { pos: Math.log10(31536000), label: "1 yr" },
  { pos: Math.log10(3153600000), label: "100 yrs" },
];

/** Seconds -> position on the log axis. */
function toPosition(seconds) {
  if (seconds === null || seconds === undefined) return MAX_POS;
  if (seconds < 1) return 0.15; // tiny visible sliver = "instantly"
  return Math.min(Math.log10(seconds), MAX_POS);
}

const ATTACK_TIPS = {
  dictionary: GLOSSARY.dictionary,
  hybrid: GLOSSARY.hybrid,
  smart: GLOSSARY.zxcvbn,
  stuffing: GLOSSARY.stuffing,
  brute_force: GLOSSARY.bruteForce,
};

function TimeChart({ rows, height }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 90, left: 0, bottom: 4 }}>
        <XAxis
          type="number"
          domain={[0, MAX_POS]}
          ticks={TICKS.map((t) => t.pos)}
          tickFormatter={(v) => TICKS.find((t) => t.pos === v)?.label ?? ""}
          tick={{ fill: "#64748b", fontSize: 11 }}
          axisLine={{ stroke: "#24344f" }}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="name"
          width={130}
          tick={{ fill: "#cbd5e1", fontSize: 12 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          cursor={{ fill: "rgba(34,211,238,0.06)" }}
          contentStyle={{ background: "#0d1628", border: "1px solid #24344f", borderRadius: 12, fontSize: 12 }}
          labelStyle={{ color: "#e2e8f0" }}
          formatter={(_, __, item) => [item.payload.display, "Time to crack"]}
        />
        <Bar dataKey="pos" radius={[0, 6, 6, 0]} barSize={18} animationDuration={1100} animationEasing="ease-out">
          {rows.map((r) => (
            <Cell key={r.id} fill={r.color} fillOpacity={r.muted ? 0.25 : 0.9} />
          ))}
          <LabelList dataKey="display" position="right" fill="#e2e8f0" fontSize={12} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export default function AttackTimeline({ simulation }) {
  const attackRows = simulation.attacks.map((a) => ({
    id: a.id,
    name: a.name.replace(" (zxcvbn model)", "").replace("Rule-based / hybrid attack", "Hybrid attack"),
    pos: toPosition(a.crackable ? a.seconds : null),
    display: a.time_display,
    color: a.id === "stuffing" && a.time_display === "not checked" ? "#64748b" : timeColor(a.crackable ? a.seconds : null),
    muted: a.time_display === "not checked",
  }));

  const bruteRows = simulation.brute_force.map((b) => ({
    id: b.id,
    name: b.name,
    pos: toPosition(b.seconds),
    display: b.time_display,
    color: timeColor(b.seconds),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-ink-700 bg-ink-800/50 p-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-slate-500">Weakest link</p>
          <p className="text-lg font-semibold text-white">
            Cracked <span className="text-neon-cyan">{simulation.overall_time_display}</span> by{" "}
            {simulation.fastest_attack.toLowerCase()}
          </p>
        </div>
        <p className="max-w-sm text-xs text-slate-500">{simulation.scenario}</p>
      </div>

      <div>
        <h4 className="mb-2 text-sm font-semibold text-slate-300">Time to crack, by attack</h4>
        <TimeChart rows={attackRows} height={230} />
      </div>

      <div>
        <h4 className="mb-1 flex items-center gap-2 text-sm font-semibold text-slate-300">
          Brute force at different attacker speeds <InfoTip text={GLOSSARY.bcrypt} />
        </h4>
        <p className="mb-2 text-xs text-slate-500">
          Search space: about 10<sup>{simulation.keyspace_log10.toFixed(1)}</sup> combinations.
        </p>
        <TimeChart rows={bruteRows} height={190} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {simulation.attacks.map((a) => (
          <div key={a.id} className="rounded-xl border border-ink-700 bg-ink-800/40 p-3">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-100">
                {a.name} <InfoTip text={ATTACK_TIPS[a.id]} />
              </span>
              <span className="font-mono text-xs" style={{ color: timeColor(a.crackable ? a.seconds : null) }}>
                {a.time_display}
              </span>
            </div>
            <p className="text-xs text-slate-400">{a.description}</p>
            <p className="mt-1 text-xs text-slate-500">{a.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
