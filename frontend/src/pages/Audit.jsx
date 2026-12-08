/** Company Audit (admin only): upload hashed employee CSV, see dashboard, download reports. */
import { useEffect, useState } from "react";
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { api } from "../api/client.js";
import { Badge, EmptyState, ErrorBox, InfoTip, Spinner } from "../components/ui.jsx";
import { GLOSSARY } from "../utils/glossary.js";
import { formatDate, saveBlob } from "../utils/format.js";

const STATUS_COLORS = { common: "#ef4444", breached: "#f97316", ok: "#3dff9a" };

export default function Audit() {
  const [file, setFile] = useState(null);
  const [checkBreaches, setCheckBreaches] = useState(true);
  const [audit, setAudit] = useState(null);
  const [past, setPast] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadPast = () => api.listAudits().then(setPast).catch(() => {});
  useEffect(() => {
    loadPast();
  }, []);

  const upload = async (e) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      setAudit(await api.uploadAudit(file, checkBreaches));
      loadPast();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const open = async (id) => {
    setError("");
    try {
      setAudit(await api.getAudit(id));
    } catch (err) {
      setError(err.message);
    }
  };

  const download = async (kind) => {
    try {
      const blob = await api.downloadReport(audit.id, kind);
      saveBlob(blob, `breachlens-audit.${kind}`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
      <h1 className="text-2xl font-bold text-white sm:text-3xl">Company Audit</h1>
      <p className="muted mt-1">
        Audit password hygiene from SHA-1 hashes only <InfoTip text={GLOSSARY.hash} /> - no plaintext passwords are
        ever uploaded. Use demo data only.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <form onSubmit={upload} className="card space-y-4 lg:col-span-1">
          <h2 className="section-title">Upload CSV</h2>
          <p className="text-xs text-slate-500">
            Columns: <code className="text-slate-300">employee_id, sha1_hash</code>. Try{" "}
            <code className="text-slate-300">samples/demo_employees.csv</code> or create one with{" "}
            <code className="text-slate-300">scripts/make_demo_audit_csv.py</code>.
          </p>
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-ink-600 px-4 py-6 text-center text-sm text-slate-400 transition hover:border-neon-cyan">
            <span className="text-2xl">📄</span>
            {file ? <span className="break-all text-slate-200">{file.name}</span> : "Choose a .csv file (max 1 MB)"}
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
          <label className="flex items-start gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              className="mt-1 accent-cyan-400"
              checked={checkBreaches}
              onChange={(e) => setCheckBreaches(e.target.checked)}
            />
            <span>
              Also check HaveIBeenPwned (k-anonymity, only 5-char prefixes sent)
            </span>
          </label>
          <button className="btn-primary w-full" disabled={!file || loading}>
            {loading ? "Auditing..." : "Run audit"}
          </button>
          {loading && <Spinner label="Checking hashes..." />}
          <ErrorBox message={error} />

          {past.length > 0 && (
            <div className="border-t border-ink-700 pt-4">
              <p className="mb-2 text-xs uppercase tracking-wider text-slate-500">Previous audits</p>
              <ul className="space-y-1">
                {past.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => open(p.id)}
                      className="w-full rounded-lg px-2 py-1.5 text-left text-xs text-slate-300 hover:bg-ink-800"
                    >
                      {p.filename} · {formatDate(p.created_at)} · {p.summary.percent_weak_or_breached}% flagged
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </form>

        <div className="lg:col-span-2">
          {!audit ? (
            <EmptyState icon="🏢" title="No audit selected">
              Upload a CSV of employee IDs and SHA-1 hashes to see the dashboard.
            </EmptyState>
          ) : (
            <AuditDashboard audit={audit} onDownload={download} />
          )}
        </div>
      </div>
    </div>
  );
}

function AuditDashboard({ audit, onDownload }) {
  const s = audit.summary;
  const pieData = [
    { name: "Common password", key: "common", value: s.common },
    { name: "Breached", key: "breached", value: s.breached },
    { name: "OK", key: "ok", value: s.ok },
  ].filter((d) => d.value > 0);
  const flagged = audit.rows.filter((r) => r.status !== "ok");

  return (
    <div className="animate-rise space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Employees" value={s.total} />
        <Stat label="Flagged" value={`${s.percent_weak_or_breached}%`} color="#ef4444" />
        <Stat label="Common" value={s.common} color={STATUS_COLORS.common} />
        <Stat label="Breached" value={s.breached} color={STATUS_COLORS.breached} />
      </div>
      {!s.breach_check_ran && (
        <p className="text-xs text-yellow-300">Breach check was skipped or unavailable - only the common-password check ran.</p>
      )}
      {s.invalid_rows > 0 && <p className="text-xs text-slate-500">{s.invalid_rows} invalid row(s) were skipped.</p>}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="card">
          <h3 className="section-title mb-2">Breakdown</h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3} animationDuration={900}>
                {pieData.map((d) => (
                  <Cell key={d.key} fill={STATUS_COLORS[d.key]} stroke="#070d1a" />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: "#0d1628", border: "1px solid #24344f", borderRadius: 12, fontSize: 12 }} itemStyle={{ color: "#e2e8f0" }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </section>
        <section className="card flex flex-col justify-between gap-4">
          <div>
            <h3 className="section-title mb-2">Reports</h3>
            <p className="muted">Download a report for the security team. It contains employee IDs and flags only.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row md:flex-col">
            <button className="btn-primary" onClick={() => onDownload("pdf")}>
              Download PDF report
            </button>
            <button className="btn-ghost" onClick={() => onDownload("csv")}>
              Download CSV
            </button>
          </div>
        </section>
      </div>

      <section className="card overflow-x-auto">
        <h3 className="section-title mb-3">Flagged employees ({flagged.length})</h3>
        {flagged.length === 0 ? (
          <p className="text-sm text-neon-green">✓ No common or breached passwords found.</p>
        ) : (
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr>
                <th className="pb-2">Employee ID</th>
                <th className="pb-2">Status</th>
                <th className="pb-2">Common-list rank</th>
                <th className="pb-2">Times breached</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-700">
              {flagged.map((r) => (
                <tr key={r.employee_id}>
                  <td className="py-2 font-mono">{r.employee_id}</td>
                  <td className="py-2">
                    <Badge color={STATUS_COLORS[r.status]}>{r.status}</Badge>
                  </td>
                  <td className="py-2 font-mono text-slate-400">{r.common_rank ? `#${r.common_rank}` : "-"}</td>
                  <td className="py-2 font-mono text-slate-400">{r.breach_count ? r.breach_count.toLocaleString() : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, color = "#e2e8f0" }) {
  return (
    <div className="card py-4">
      <p className="text-xs uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-1 font-mono text-2xl font-bold" style={{ color }}>
        {value}
      </p>
    </div>
  );
}
