import {
  IconChartBar,
  IconChevronRight,
  IconDatabase,
  IconFileSearch,
  IconLock,
  IconMessageCircle,
  IconSearch,
  IconShieldCheck,
  IconShieldLock,
} from "@tabler/icons-react";

const THREAD_ICONS = {
  chat: IconMessageCircle,
  audit: IconChartBar,
  lock: IconLock,
  shield: IconShieldCheck,
  search: IconFileSearch,
};

export default function Sidebar({
  threads,
  activeView,
  activeThreadId,
  searchQuery,
  onSearchChange,
  onSelectThread,
  onSelectView,
  corpus,
  mobileOpen,
}) {
  const q = searchQuery.trim().toLowerCase();
  const visibleThreads = q
    ? threads.filter((t) => t.title.toLowerCase().includes(q))
    : threads;

  const todayThreads = visibleThreads.filter((t) => t.group === "today");

  return (
    <aside className={`sidebar ${mobileOpen ? "" : "mobile-hidden"}`}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 4px" }}>
        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, letterSpacing: "-0.02em" }}>
          Historique
        </h2>
        <span className="badge badge-accent tabular">
          {corpus?.total_chunks ?? 0} chunks
        </span>
      </div>

      <div className="sidebar-search">
        <IconSearch size={16} stroke={1.9} />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Rechercher une discussion..."
          aria-label="Rechercher une discussion"
        />
      </div>

      <div className="sidebar-scroll">
        {todayThreads.length > 0 && (
          <div>
            <div className="sidebar-group-title">Aujourd'hui</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              {todayThreads.map((t) => {
                const IconComp = THREAD_ICONS[t.icon] || IconMessageCircle;
                const isActive = activeView === "chat" && activeThreadId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    className={`nav-item ${isActive ? "active" : ""}`}
                    onClick={() => onSelectThread(t.id)}
                  >
                    <span className="nav-item-left">
                      <span className="nav-item-icon">
                        <IconComp size={16} stroke={1.9} />
                      </span>
                      <span className="nav-item-title">{t.title}</span>
                    </span>
                    <span className="nav-item-time">{t.timeLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <div className="sidebar-group-title">Audit & Architecture</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <button
              type="button"
              className={`nav-item ${activeView === "audit" ? "active" : ""}`}
              onClick={() => onSelectView("audit")}
            >
              <span className="nav-item-left">
                <span className="nav-item-icon">
                  <IconChartBar size={16} stroke={1.9} />
                </span>
                <span className="nav-item-title">Campagne OWASP</span>
              </span>
              <span className="nav-item-time">15 tests</span>
            </button>

            <button
              type="button"
              className={`nav-item ${activeView === "corpus" ? "active" : ""}`}
              onClick={() => onSelectView("corpus")}
            >
              <span className="nav-item-left">
                <span className="nav-item-icon">
                  <IconDatabase size={16} stroke={1.9} />
                </span>
                <span className="nav-item-title">Corpus PDF ChromaDB</span>
              </span>
              <span className="nav-item-time">{corpus?.documents?.length ?? 0} PDF</span>
            </button>

            <button
              type="button"
              className={`nav-item ${activeView === "rules" ? "active" : ""}`}
              onClick={() => onSelectView("rules")}
            >
              <span className="nav-item-left">
                <span className="nav-item-icon">
                  <IconShieldLock size={16} stroke={1.9} />
                </span>
                <span className="nav-item-title">Garde-fous & DLP</span>
              </span>
              <span className="nav-item-time">4 couches</span>
            </button>
          </div>
        </div>
      </div>

      <button
        type="button"
        className="sidebar-cta"
        onClick={() => onSelectView("audit")}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <IconShieldCheck size={17} stroke={2} />
          Campagne d'audit complète
        </span>
        <IconChevronRight size={16} stroke={2.1} />
      </button>
    </aside>
  );
}
