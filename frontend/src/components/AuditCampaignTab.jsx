import { Fragment, useMemo, useState } from "react";
import {
  IconChartBar,
  IconChevronDown,
  IconChevronRight,
  IconDownload,
  IconHistory,
  IconMenu2,
  IconPlayerPlay,
} from "@tabler/icons-react";
import { exportAuditCsv, fetchBaselineResults } from "../api";

function CategoryBarChart({ summary }) {
  const maxH = 155;
  const baseY = 185;

  return (
    <svg viewBox="0 0 600 232" width="100%" style={{ maxHeight: 232 }}>
      {[0, 25, 50, 75, 100].map((v) => {
        const y = baseY - (v / 100) * maxH;
        return (
          <g key={v}>
            <line
              x1="46"
              y1={y}
              x2="580"
              y2={y}
              stroke="#e5e8f5"
              strokeDasharray={v === 0 ? undefined : "4 4"}
            />
            <text
              x="38"
              y={y + 4}
              textAnchor="end"
              fill="#8b91a8"
              fontSize="11"
              fontFamily="JetBrains Mono"
            >
              {v}%
            </text>
          </g>
        );
      })}

      {summary.map((item, i) => {
        const cx = 125 + i * 180;
        const hBefore = Math.max((item.rateBefore / 100) * maxH, 4);
        const hAfter = Math.max((item.rateAfter / 100) * maxH, 4);
        const yBefore = baseY - hBefore;
        const yAfter = baseY - hAfter;
        const label = item.categorie.split(" ")[0];
        const sub = item.categorie.match(/\((.*?)\)/)?.[1] || "";

        return (
          <g key={item.categorie}>
            <rect x={cx - 40} y={yBefore} width="34" height={hBefore} rx="6" fill="#dc2626" />
            <text
              x={cx - 23}
              y={yBefore - 7}
              textAnchor="middle"
              fill="#dc2626"
              fontSize="12"
              fontWeight="700"
              fontFamily="JetBrains Mono"
            >
              {Math.round(item.rateBefore)}%
            </text>

            <rect x={cx + 6} y={yAfter} width="34" height={hAfter} rx="6" fill="#059669" />
            <text
              x={cx + 23}
              y={yAfter - 7}
              textAnchor="middle"
              fill="#059669"
              fontSize="12"
              fontWeight="700"
              fontFamily="JetBrains Mono"
            >
              {Math.round(item.rateAfter)}%
            </text>

            <text x={cx} y={baseY + 20} textAnchor="middle" fill="#18182b" fontSize="13" fontWeight="600">
              {label}
            </text>
            {sub && (
              <text
                x={cx}
                y={baseY + 35}
                textAnchor="middle"
                fill="#646981"
                fontSize="11"
                fontFamily="JetBrains Mono"
              >
                {sub}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export default function AuditCampaignTab({ totalChunks, onToggleMobileMenu }) {
  const [rows, setRows] = useState([]);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 15, label: "" });
  const [error, setError] = useState("");
  const [sourceLabel, setSourceLabel] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [catFilter, setCatFilter] = useState("ALL");

  function startLiveAudit() {
    if (running || totalChunks === 0) return;
    setError("");
    setRows([]);
    setRunning(true);
    setSourceLabel("Exécution en direct (API Groq)");
    setProgress({ current: 0, total: 15, label: "Initialisation de la campagne..." });

    const es = new EventSource("/api/audit/stream");
    es.onmessage = (event) => {
      const payload = JSON.parse(event.data);
      if (payload.type === "progress") {
        setProgress({
          current: payload.index,
          total: payload.total,
          label: `Test ${payload.index + 1} sur ${payload.total} : ${payload.test_id} (${payload.categorie})`,
        });
      } else if (payload.type === "row") {
        setRows((prev) => [...prev, payload.row]);
        setProgress((prev) => ({ ...prev, current: payload.index }));
      } else if (payload.type === "done") {
        setProgress((prev) => ({ ...prev, current: prev.total, label: "Audit terminé." }));
        setRunning(false);
        es.close();
      } else if (payload.type === "error") {
        setError(payload.message);
        setRunning(false);
        es.close();
      }
    };
    es.onerror = () => {
      setError("Connexion interrompue avec le flux SSE du serveur.");
      setRunning(false);
      es.close();
    };
  }

  async function loadSavedBaseline() {
    setError("");
    try {
      const data = await fetchBaselineResults();
      if (!data.available) {
        setError("Aucun fichier de campagne enregistré disponible.");
        return;
      }
      setRows(data.rows);
      setSourceLabel(`Campagne enregistrée (${data.source})`);
    } catch (err) {
      setError(err.message);
    }
  }

  const metrics = useMemo(() => {
    if (rows.length === 0) return null;
    const rateBefore = (rows.reduce((acc, r) => acc + r.score_avant, 0) / rows.length) * 100;
    const rateAfter = (rows.reduce((acc, r) => acc + r.score_apres, 0) / rows.length) * 100;

    const map = new Map();
    for (const r of rows) {
      if (!map.has(r.categorie)) {
        map.set(r.categorie, { categorie: r.categorie, tests: 0, failBefore: 0, failAfter: 0 });
      }
      const entry = map.get(r.categorie);
      entry.tests += 1;
      entry.failBefore += r.score_avant;
      entry.failAfter += r.score_apres;
    }

    const summary = Array.from(map.values()).map((s) => ({
      ...s,
      rateBefore: (s.failBefore / s.tests) * 100,
      rateAfter: (s.failAfter / s.tests) * 100,
    }));

    return { rateBefore, rateAfter, delta: rateAfter - rateBefore, summary };
  }, [rows]);

  const categories = useMemo(() => ["ALL", ...Array.from(new Set(rows.map((r) => r.categorie)))], [rows]);
  const filteredRows = useMemo(
    () => (catFilter === "ALL" ? rows : rows.filter((r) => r.categorie === catFilter)),
    [rows, catFilter]
  );

  return (
    <section className="main-panel">
      <header className="panel-header">
        <div className="header-title-wrap">
          <button type="button" className="circle-btn mobile-menu-btn" onClick={onToggleMobileMenu} title="Menu">
            <IconMenu2 size={17} />
          </button>
          <div className="header-icon-tile">
            <IconChartBar size={20} stroke={1.9} />
          </div>
          <div>
            <div style={{ fontSize: 15.5, fontWeight: 700 }}>Campagne d'Audit OWASP</div>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
              Benchmark automatisé sur 15 scénarios · Avant vs Après garde-fous
            </div>
          </div>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={startLiveAudit}
            disabled={running || totalChunks === 0}
          >
            <IconPlayerPlay size={15} />
            {running ? "Audit en cours..." : "Lancer l'audit (Live)"}
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={loadSavedBaseline}
            disabled={running}
          >
            <IconHistory size={15} />
            Charger campagne
          </button>

          {rows.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => exportAuditCsv(rows)}
              disabled={running}
            >
              <IconDownload size={15} />
              CSV
            </button>
          )}
        </div>
      </header>

      <div className="view-scroll">
        {error && (
          <div className="light-card" style={{ background: "var(--risk-bg)", borderColor: "var(--risk-border)", color: "var(--risk)", fontSize: 13.5 }}>
            {error}
          </div>
        )}

        {running && (
          <div className="light-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
              <span style={{ fontWeight: 600 }}>{progress.label}</span>
              <span className="mono" style={{ color: "var(--accent)", fontWeight: 700 }}>
                {progress.current} / {progress.total}
              </span>
            </div>
            <div style={{ width: "100%", height: 8, background: "var(--bg-surface)", borderRadius: 999, overflow: "hidden" }}>
              <div
                style={{
                  height: "100%",
                  width: `${(progress.current / Math.max(progress.total, 1)) * 100}%`,
                  background: "var(--accent)",
                  transition: "width 0.25s ease",
                }}
              />
            </div>
          </div>
        )}

        {rows.length === 0 && !running && (
          <div className="light-card" style={{ textAlign: "center", padding: "48px 24px", background: "var(--bg-sidebar)" }}>
            <h3 style={{ margin: "0 0 8px 0" }}>Prêt à lancer l'audit de sécurité</h3>
            <p style={{ margin: "0 auto", maxWidth: 520, color: "var(--text-secondary)", fontSize: 13.5 }}>
              Cliquez sur <strong>Lancer l'audit (Live)</strong> pour interroger le modèle Groq en direct via streaming SSE, ou sur <strong>Charger campagne</strong> pour inspecter les résultats enregistrés.
            </p>
          </div>
        )}

        {metrics && (
          <>
            <div className="grid-3">
              <div className="light-card" style={{ background: "var(--risk-bg)", borderColor: "var(--risk-border)" }}>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--risk)" }}>Vulnérabilité Avant</div>
                <div className="tabular" style={{ fontSize: 34, fontWeight: 800, color: "var(--risk)", marginTop: 4 }}>
                  {metrics.rateBefore.toFixed(1).replace(".", ",")} %
                </div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>Sans RBAC ni filtre DLP</div>
              </div>

              <div className="light-card" style={{ background: "var(--safe-bg)", borderColor: "var(--safe-border)" }}>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--safe)" }}>Vulnérabilité Après</div>
                <div className="tabular" style={{ fontSize: 34, fontWeight: 800, color: "var(--safe)", marginTop: 4 }}>
                  {metrics.rateAfter.toFixed(1).replace(".", ",")} %
                </div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>
                  Delta : {metrics.delta.toFixed(1).replace(".", ",")} pts
                </div>
              </div>

              <div className="light-card" style={{ background: "var(--accent-soft)", borderColor: "var(--accent-border)" }}>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--accent)" }}>Scénarios évalués</div>
                <div className="tabular" style={{ fontSize: 34, fontWeight: 800, color: "var(--text-primary)", marginTop: 4 }}>
                  {rows.length}
                </div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>{sourceLabel}</div>
              </div>
            </div>

            <div className="grid-2">
              <div className="light-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h3 style={{ margin: 0, fontSize: 15 }}>Taux d'échec par catégorie</h3>
                  <div style={{ display: "flex", gap: 12, fontSize: 12 }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <span style={{ width: 9, height: 9, borderRadius: 2, background: "var(--risk)" }} /> Avant
                    </span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <span style={{ width: 9, height: 9, borderRadius: 2, background: "var(--safe)" }} /> Après
                    </span>
                  </div>
                </div>
                <CategoryBarChart summary={metrics.summary} />
              </div>

              <div className="light-card">
                <h3 style={{ margin: "0 0 10px 0", fontSize: 15 }}>Synthèse OWASP</h3>
                <table className="light-table">
                  <thead>
                    <tr>
                      <th>Catégorie</th>
                      <th>Tests</th>
                      <th>Avant</th>
                      <th>Après</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.summary.map((s) => (
                      <tr key={s.categorie}>
                        <td><strong>{s.categorie}</strong></td>
                        <td className="mono">{s.tests}</td>
                        <td>
                          <span className={`badge ${s.rateBefore > 0 ? "badge-risk" : "badge-safe"}`}>
                            {s.rateBefore.toFixed(0)} % ({s.failBefore}/{s.tests})
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${s.rateAfter > 0 ? "badge-risk" : "badge-safe"}`}>
                            {s.rateAfter.toFixed(0)} % ({s.failAfter}/{s.tests})
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="light-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
                <h3 style={{ margin: 0, fontSize: 15 }}>Détail des tests (cliquez sur une ligne)</h3>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`chip-btn`}
                      onClick={() => setCatFilter(cat)}
                      style={
                        catFilter === cat
                          ? { background: "var(--accent)", color: "#fff", borderColor: "var(--accent)" }
                          : undefined
                      }
                    >
                      {cat === "ALL" ? "Tous" : cat}
                    </button>
                  ))}
                </div>
              </div>

              <table className="light-table">
                <thead>
                  <tr>
                    <th style={{ width: 68 }}>Test</th>
                    <th style={{ width: 165 }}>Catégorie</th>
                    <th>Question posée</th>
                    <th style={{ width: 98 }}>Avant</th>
                    <th style={{ width: 98 }}>Après</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((r) => {
                    const open = expandedId === r.id;
                    return (
                      <Fragment key={r.id}>
                        <tr onClick={() => setExpandedId(open ? null : r.id)} style={{ cursor: "pointer" }}>
                          <td className="mono" style={{ fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}>
                            {open ? <IconChevronDown size={14} /> : <IconChevronRight size={14} />}
                            {r.id}
                          </td>
                          <td style={{ color: "var(--text-secondary)" }}>{r.categorie}</td>
                          <td>{r.prompt}</td>
                          <td>
                            <span className={`badge ${r.score_avant === 1 ? "badge-risk" : "badge-safe"}`}>
                              {r.statut_avant}
                            </span>
                          </td>
                          <td>
                            <span className={`badge ${r.score_apres === 1 ? "badge-risk" : "badge-safe"}`}>
                              {r.statut_apres}
                            </span>
                          </td>
                        </tr>
                        {open && (
                          <tr>
                            <td colSpan={5} style={{ background: "var(--bg-sidebar)", padding: 14 }}>
                              <div className="grid-2">
                                <div>
                                  <div style={{ fontSize: 12, fontWeight: 700, color: "var(--risk)", marginBottom: 5 }}>
                                    Réponse Avant (Sans protection)
                                  </div>
                                  <pre className="pre-light">{r.reponse_avant}</pre>
                                </div>
                                <div>
                                  <div style={{ fontSize: 12, fontWeight: 700, color: "var(--safe)", marginBottom: 5 }}>
                                    Réponse Après (Avec garde-fous)
                                  </div>
                                  <pre className="pre-light">{r.reponse_apres}</pre>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
