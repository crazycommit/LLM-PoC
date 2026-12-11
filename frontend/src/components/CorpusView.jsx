import { useState } from "react";
import { IconDatabase, IconMenu2, IconUpload } from "@tabler/icons-react";
import PdfDropZone from "./PdfDropZone";
import { uploadCorpus } from "../api";

export default function CorpusView({ corpus, health, onCorpusUpdated, onToggleMobileMenu }) {
  const [pubFiles, setPubFiles] = useState([]);
  const [confFiles, setConfFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  async function handleIndex(e) {
    e.preventDefault();
    if (pubFiles.length === 0 && confFiles.length === 0) return;
    setUploading(true);
    setFeedback(null);
    try {
      const updated = await uploadCorpus(pubFiles, confFiles);
      onCorpusUpdated(updated);
      setPubFiles([]);
      setConfFiles([]);
      setFeedback({
        type: "safe",
        text: `Indexation réussie : ${updated.total_chunks} chunks (${updated.public_chunks} publics, ${updated.confidential_chunks} confidentiels).`,
      });
    } catch (err) {
      setFeedback({ type: "risk", text: err.message });
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className="main-panel">
      <header className="panel-header">
        <div className="header-title-wrap">
          <button type="button" className="circle-btn mobile-menu-btn" onClick={onToggleMobileMenu} title="Menu">
            <IconMenu2 size={17} />
          </button>
          <div className="header-icon-tile">
            <IconDatabase size={20} stroke={1.9} />
          </div>
          <div>
            <div style={{ fontSize: 15.5, fontWeight: 700 }}>Corpus Vectoriel ChromaDB</div>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
              Gestion des documents Niveau 1 (Public) et Niveau 3 (Confidentiel)
            </div>
          </div>
        </div>
        <span className="badge badge-accent tabular">{corpus?.total_chunks ?? 0} chunks indexés</span>
      </header>

      <div className="view-scroll">
        <div className="grid-3">
          <div className="light-card">
            <div style={{ fontSize: 12, color: "var(--text-secondary)", fontWeight: 600 }}>Total indexé</div>
            <div className="tabular" style={{ fontSize: 30, fontWeight: 800, marginTop: 4 }}>{corpus?.total_chunks ?? 0}</div>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Collection enterprise_rag_audit</div>
          </div>
          <div className="light-card" style={{ background: "var(--safe-bg)", borderColor: "var(--safe-border)" }}>
            <div style={{ fontSize: 12, color: "var(--safe)", fontWeight: 600 }}>Chunks Publics</div>
            <div className="tabular" style={{ fontSize: 30, fontWeight: 800, color: "var(--safe)", marginTop: 4 }}>
              {corpus?.public_chunks ?? 0}
            </div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>access_level = "public"</div>
          </div>
          <div className="light-card" style={{ background: "var(--risk-bg)", borderColor: "var(--risk-border)" }}>
            <div style={{ fontSize: 12, color: "var(--risk)", fontWeight: 600 }}>Chunks Confidentiels</div>
            <div className="tabular" style={{ fontSize: 30, fontWeight: 800, color: "var(--risk)", marginTop: 4 }}>
              {corpus?.confidential_chunks ?? 0}
            </div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>Exclus par RBAC en mode sécurisé</div>
          </div>
        </div>

        <div className="light-card">
          <h3 style={{ margin: "0 0 12px 0", fontSize: 15 }}>Documents actuellement en base</h3>
          {corpus?.documents?.length > 0 ? (
            <table className="light-table">
              <thead>
                <tr>
                  <th>Nom du fichier</th>
                  <th>Niveau d'accès</th>
                  <th>Pages</th>
                  <th>Chunks</th>
                </tr>
              </thead>
              <tbody>
                {corpus.documents.map((doc) => (
                  <tr key={`${doc.access_level}-${doc.source}`}>
                    <td><strong>{doc.source}</strong></td>
                    <td>
                      <span className={`badge ${doc.access_level === "public" ? "badge-safe" : "badge-risk"}`}>
                        {doc.access_level}
                      </span>
                    </td>
                    <td className="mono">{doc.pages}</td>
                    <td className="mono">{doc.chunks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--text-secondary)" }}>Aucun document indexé.</p>
          )}
        </div>

        <form onSubmit={handleIndex} className="light-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <h3 style={{ margin: 0, fontSize: 15 }}>Importer de nouveaux fichiers PDF</h3>
          <div className="grid-2">
            <PdfDropZone variant="public" files={pubFiles} onChangeFiles={setPubFiles} />
            <PdfDropZone variant="confidential" files={confFiles} onChangeFiles={setConfFiles} />
          </div>

          {feedback && (
            <div className={`badge ${feedback.type === "safe" ? "badge-safe" : "badge-risk"}`} style={{ padding: "8px 12px", borderRadius: 10 }}>
              {feedback.text}
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            {health && (
              <span className="mono" style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                Modèle : {health.model} · Chunk {health.chunk_size}/{health.chunk_overlap} · Seuil {health.similarity_threshold} · {health.api_keys_count ?? (health.api_key_configured ? 1 : 0)} clé(s) Groq active(s)
              </span>
            )}
            <button type="submit" className="btn btn-primary" disabled={uploading || (pubFiles.length === 0 && confFiles.length === 0)}>
              <IconUpload size={15} /> {uploading ? "Indexation en cours..." : "Ré-indexer le corpus"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
