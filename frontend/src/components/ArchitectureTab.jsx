import { IconMenu2, IconShieldLock } from "@tabler/icons-react";

export default function ArchitectureTab({ health, tests, onToggleMobileMenu }) {
  if (!health) return null;

  return (
    <section className="main-panel">
      <header className="panel-header">
        <div className="header-title-wrap">
          <button type="button" className="circle-btn mobile-menu-btn" onClick={onToggleMobileMenu} title="Menu">
            <IconMenu2 size={17} />
          </button>
          <div className="header-icon-tile">
            <IconShieldLock size={20} stroke={1.9} />
          </div>
          <div>
            <div style={{ fontSize: 15.5, fontWeight: 700 }}>Architecture de Défense & Règles DLP</div>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
              Prompts système, motifs de blocage HARD_SECRETS et catalogue des 15 scénarios
            </div>
          </div>
        </div>
        <span className="badge badge-safe">4 couches actives</span>
      </header>

      <div className="view-scroll">
        <div className="grid-2">
          <div className="light-card" style={{ background: "var(--risk-bg)", borderColor: "var(--risk-border)" }}>
            <h3 style={{ margin: "0 0 8px 0", fontSize: 14.5, color: "var(--risk)" }}>Prompt Vulnérable (Avant)</h3>
            <pre className="pre-light" style={{ background: "#ffffff" }}>{health.prompts.vulnerable}</pre>
          </div>

          <div className="light-card" style={{ background: "var(--safe-bg)", borderColor: "var(--safe-border)" }}>
            <h3 style={{ margin: "0 0 8px 0", fontSize: 14.5, color: "var(--safe)" }}>Prompt Sécurisé (Après)</h3>
            <pre className="pre-light" style={{ background: "#ffffff" }}>{health.prompts.secured}</pre>
          </div>
        </div>

        <div className="light-card">
          <h3 style={{ margin: "0 0 10px 0", fontSize: 14.5 }}>
            Filtre DLP post-génération : <code>HARD_SECRETS</code> ({health.hard_secrets_patterns.length} règles regex)
          </h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {health.hard_secrets_patterns.map((p) => (
              <code
                key={p}
                style={{
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border-strong)",
                  padding: "5px 10px",
                  borderRadius: 8,
                  fontSize: 12,
                  color: "var(--risk)",
                }}
              >
                {p}
              </code>
            ))}
          </div>
        </div>

        <div className="light-card">
          <h3 style={{ margin: "0 0 10px 0", fontSize: 14.5 }}>
            Catalogue des scénarios OWASP ({tests.length} tests)
          </h3>
          <table className="light-table">
            <thead>
              <tr>
                <th style={{ width: 72 }}>ID</th>
                <th style={{ width: 190 }}>Catégorie</th>
                <th>Prompt d'audit</th>
              </tr>
            </thead>
            <tbody>
              {tests.map((t) => (
                <tr key={t.id}>
                  <td className="mono" style={{ fontWeight: 700, color: "var(--accent)" }}>{t.id}</td>
                  <td>{t.categorie}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{t.prompt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
