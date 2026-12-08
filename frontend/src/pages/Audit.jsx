/** Company Audit (admin only): upload hashed employee CSV, see results, download reports. */
import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { ErrorText, InfoTip, Spinner, Stat } from "../components/ui.jsx";
import { GLOSSARY } from "../utils/glossary.js";
import { COLORS, formatDate, saveBlob } from "../utils/format.js";

const STATUS_COLORS = { common: COLORS.bad, breached: COLORS.warn, ok: COLORS.line };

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
    try {
      setAudit(await api.getAudit(id));
    } catch (err) {
      setError(err.message);
    }
  };

  const download = async (kind) => {
    try {
      saveBlob(await api.downloadReport(audit.id, kind), `breachlens-audit.${kind}`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page-wide">
      <h1 className="display">Company audit</h1>
      <p className="lead flex items-center gap-1.5">
        Upload employee IDs with SHA-1 hashes — never passwords. <InfoTip text={GLOSSARY.hash} />
      </p>

      <form onSubmit={upload} className="mt-12 flex flex-col gap-6 sm:flex-row sm:items-center">
        <label className="field flex flex-1 cursor-pointer items-center justify-between text-sm">
          <span className={file ? "truncate text-fg" : "text-faint"}>
            {file ? file.name : "Choose a CSV (employee_id, sha1_hash)"}
          </span>
          <span className="shrink-0 text-xs text-faint">Browse</span>
          <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        </label>
        <label className="flex shrink-0 items-center gap-2 text-sm text-muted">
          <input type="checkbox" className="accent-[#4da3ff]" checked={checkBreaches} onChange={(e) => setCheckBreaches(e.target.checked)} />
          Check breaches
        </label>
        <button className="btn-primary shrink-0" disabled={!file || loading}>
          {loading ? "Auditing" : "Run audit"}
        </button>
      </form>
      <p className="mt-3 text-xs text-faint">
        Try <code>samples/demo_employees.csv</code>, or make one with <code>scripts/make_demo_audit_csv.py</code>.
      </p>

      <div className="mt-6">
        {loading && <Spinner label="Checking hashes" />}
        <ErrorText message={error} />
      </div>

      {audit && <AuditResult audit={audit} onDownload={download} />}

      {past.length > 0 && (
        <section className="mt-20">
          <p className="eyebrow mb-3">Previous audits</p>
          <ul>
            {past.map((p) => (
              <li key={p.id}>
                <button
                  onClick={() => open(p.id)}
                  className="flex w-full justify-between gap-4 border-b border-line py-3 text-left text-sm text-muted hover:text-fg"
                >
                  <span className="truncate">{p.filename}</span>
                  <span className="shrink-0 text-faint">
                    {formatDate(p.created_at)} · {p.summary.percent_weak_or_breached}%
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/**
 * A 10 x 10 grid of pixels: each square is 1% of employees.
 * Red = common password, amber = found in breaches, dark = OK.
 */
function PixelGrid({ summary: s }) {
  const total = s.total || 1;
  const common = Math.round((s.common / total) * 100);
  const breached = Math.round((s.breached / total) * 100);
  const cells = Array.from({ length: 100 }, (_, i) =>
    i < common ? STATUS_COLORS.common : i < common + breached ? STATUS_COLORS.breached : STATUS_COLORS.ok
  );
  return (
    <div className="shrink-0">
      <div className="grid w-36 grid-cols-10 gap-[3px]" aria-label={`${s.percent_weak_or_breached}% flagged`}>
        {cells.map((c, i) => (
          <span key={i} className="aspect-square" style={{ backgroundColor: c }} />
        ))}
      </div>
      <p className="mt-3 font-pixel text-xs uppercase text-fg">
        {s.percent_weak_or_breached}% <span className="text-faint">flagged</span>
      </p>
    </div>
  );
}

function AuditResult({ audit, onDownload }) {
  const s = audit.summary;
  const flagged = audit.rows.filter((r) => r.status !== "ok");

  return (
    <div className="fade-in mt-14 space-y-14">
      <div className="flex flex-col gap-10 sm:flex-row sm:items-center">
        <PixelGrid summary={s} />
        <div className="grid flex-1 grid-cols-2 gap-6 sm:grid-cols-4">
          <Stat label="Employees" value={s.total} />
          <Stat label="Common" value={s.common} color={COLORS.bad} />
          <Stat label="Breached" value={s.breached} color={COLORS.warn} />
          <Stat label="OK" value={s.ok} />
        </div>
      </div>

      {(!s.breach_check_ran || s.invalid_rows > 0) && (
        <p className="text-xs text-faint">
          {!s.breach_check_ran && "Breach check skipped — common-password check only. "}
          {s.invalid_rows > 0 && `${s.invalid_rows} invalid row(s) skipped.`}
        </p>
      )}

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <p className="eyebrow">Flagged ({flagged.length})</p>
          <div className="flex gap-5 text-sm">
            <button className="link" onClick={() => onDownload("pdf")}>
              PDF
            </button>
            <button className="link" onClick={() => onDownload("csv")}>
              CSV
            </button>
          </div>
        </div>
        {flagged.length === 0 ? (
          <p className="text-sm text-good">No common or breached passwords.</p>
        ) : (
          <ul>
            {flagged.map((r) => (
              <li key={r.employee_id} className="flex justify-between gap-4 border-b border-line py-3 text-sm">
                <span className="font-mono text-fg">{r.employee_id}</span>
                <span style={{ color: STATUS_COLORS[r.status] }}>
                  {r.status === "common" ? `common · #${r.common_rank}` : `breached · ${r.breach_count.toLocaleString()}×`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
