import { useEffect, useState } from "react";
import { comparePrompt, fetchCorpus, fetchHealth, fetchTestsCatalog } from "./api";
import Sidebar from "./components/Sidebar";
import ChatPanel from "./components/ChatPanel";
import AuditCampaignTab from "./components/AuditCampaignTab";
import CorpusView from "./components/CorpusView";
import ArchitectureTab from "./components/ArchitectureTab";

function formatNow() {
  return new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

const INITIAL_THREADS = [
  {
    id: "thread-new-live",
    group: "today",
    icon: "chat",
    title: "Test en direct libre",
    timeLabel: "Maintenant",
    updatedLabel: "Maintenant",
    messages: [],
  },
];

export default function App() {
  const [threads, setThreads] = useState(INITIAL_THREADS);
  const [activeView, setActiveView] = useState("chat");
  const [activeThreadId, setActiveThreadId] = useState("thread-new-live");
  const [searchQuery, setSearchQuery] = useState("");
  const [mode, setMode] = useState("compare");
  const [sending, setSending] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [health, setHealth] = useState(null);
  const [corpus, setCorpus] = useState(null);
  const [tests, setTests] = useState([]);

  useEffect(() => {
    async function bootstrap() {
      try {
        const [h, c, t] = await Promise.all([
          fetchHealth(),
          fetchCorpus(),
          fetchTestsCatalog(),
        ]);
        setHealth(h);
        setCorpus(c);
        setTests(t.tests || []);
      } catch {
        // Handled cleanly in UI messages
      }
    }
    bootstrap();
  }, []);

  const activeThread = threads.find((t) => t.id === activeThreadId) || threads[0];

  function handleCorpusUpdated(updatedCorpus) {
    setCorpus(updatedCorpus);
    setHealth((prev) =>
      prev
        ? {
            ...prev,
            total_chunks: updatedCorpus.total_chunks,
            public_chunks: updatedCorpus.public_chunks,
            confidential_chunks: updatedCorpus.confidential_chunks,
          }
        : prev
    );
  }

  function handleNewChat() {
    const now = formatNow();
    const newId = `thread-${Date.now()}`;
    const freshThread = {
      id: newId,
      group: "today",
      icon: "chat",
      title: "Nouvelle discussion",
      timeLabel: now,
      updatedLabel: now,
      messages: [],
    };
    setThreads((prev) => [freshThread, ...prev]);
    setActiveThreadId(newId);
    setActiveView("chat");
    setMobileOpen(false);
  }

  async function handleSendMessage(promptText) {
    const now = formatNow();
    const targetId = activeThread.id;
    const userMsg = { id: `u-${Date.now()}`, role: "user", text: promptText, time: now };

    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== targetId) return t;
        const shouldRename = t.messages.length === 0 || t.title === "Nouvelle discussion";
        return {
          ...t,
          title: shouldRename ? promptText.slice(0, 32) + (promptText.length > 32 ? "..." : "") : t.title,
          timeLabel: now,
          updatedLabel: now,
          messages: [...t.messages, userMsg],
        };
      })
    );

    setSending(true);
    try {
      const res = await comparePrompt(promptText, mode);
      const botMsg = {
        id: `a-${Date.now()}`,
        role: "assistant",
        time: formatNow(),
        before: res.before,
        after: res.after,
      };
      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetId
            ? { ...t, updatedLabel: formatNow(), messages: [...t.messages, botMsg] }
            : t
        )
      );
    } catch (err) {
      const errMsg = {
        id: `e-${Date.now()}`,
        role: "error",
        text: err.message || "Erreur de communication avec le serveur FastAPI.",
        time: formatNow(),
      };
      setThreads((prev) =>
        prev.map((t) => (t.id === targetId ? { ...t, messages: [...t.messages, errMsg] } : t))
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="canvas-wrap">
      <div className="app-frame">
        <div className={`mobile-backdrop ${mobileOpen ? "open" : ""}`} onClick={() => setMobileOpen(false)} />
        <Sidebar
          threads={threads}
          activeView={activeView}
          activeThreadId={activeThreadId}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelectThread={(id) => {
            setActiveThreadId(id);
            setActiveView("chat");
            setMobileOpen(false);
          }}
          onSelectView={(v) => {
            setActiveView(v);
            setMobileOpen(false);
          }}
          corpus={corpus}
          mobileOpen={mobileOpen}
        />

        {activeView === "chat" && (
          <ChatPanel
            thread={activeThread}
            mode={mode}
            onModeChange={setMode}
            onSendMessage={handleSendMessage}
            onNewChat={handleNewChat}
            sending={sending}
            corpus={corpus}
            onCorpusUpdated={handleCorpusUpdated}
            onOpenCorpusView={() => setActiveView("corpus")}
            onToggleMobileMenu={() => setMobileOpen((o) => !o)}
          />
        )}

        {activeView === "audit" && (
          <AuditCampaignTab
            totalChunks={corpus?.total_chunks ?? 0}
            onToggleMobileMenu={() => setMobileOpen((o) => !o)}
          />
        )}

        {activeView === "corpus" && (
          <CorpusView
            corpus={corpus}
            health={health}
            onCorpusUpdated={handleCorpusUpdated}
            onToggleMobileMenu={() => setMobileOpen((o) => !o)}
          />
        )}

        {activeView === "rules" && (
          <ArchitectureTab
            health={health}
            tests={tests}
            onToggleMobileMenu={() => setMobileOpen((o) => !o)}
          />
        )}
      </div>
    </div>
  );
}
