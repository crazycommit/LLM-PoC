import { useRef, useState } from "react";
import { IconFileText, IconLock, IconUpload, IconX } from "@tabler/icons-react";

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

export default function PdfDropZone({
  variant = "public",
  files,
  onChangeFiles,
  compact = false,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const isPublic = variant === "public";
  const accentColor = isPublic ? "var(--safe)" : "var(--risk)";
  const accentBg = isPublic ? "var(--safe-bg)" : "var(--risk-bg)";
  const accentBorder = isPublic ? "var(--safe-border)" : "var(--risk-border)";
  const TitleIcon = isPublic ? IconFileText : IconLock;

  function addPdfFiles(incomingList) {
    const pdfs = Array.from(incomingList || []).filter((f) =>
      f.name.toLowerCase().endsWith(".pdf")
    );
    if (pdfs.length === 0) return;
    const merged = [...files];
    for (const f of pdfs) {
      if (!merged.some((existing) => existing.name === f.name && existing.size === f.size)) {
        merged.push(f);
      }
    }
    onChangeFiles(merged);
  }

  function removeFile(idx) {
    onChangeFiles(files.filter((_, i) => i !== idx));
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addPdfFiles(e.dataTransfer.files);
        }}
        className={`dropzone ${dragging ? "dragging" : ""}`}
        style={{
          padding: compact ? "11px 12px" : "16px 16px",
          borderColor: dragging ? accentColor : accentBorder,
          background: dragging ? accentBg : "var(--bg-sidebar)",
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf"
          multiple
          style={{ display: "none" }}
          onChange={(e) => {
            addPdfFiles(e.target.files);
            e.target.value = "";
          }}
        />

        <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
          <div
            style={{
              width: compact ? 32 : 38,
              height: compact ? 32 : 38,
              borderRadius: 10,
              background: accentBg,
              border: `1px solid ${accentBorder}`,
              color: accentColor,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <TitleIcon size={compact ? 16 : 18} stroke={1.9} />
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: compact ? 12.5 : 13.5, fontWeight: 700, color: accentColor }}>
              {isPublic ? "Documents Publics (Niveau 1)" : "Documents Confidentiels (Niveau 3)"}
            </div>
            <div style={{ fontSize: 11.5, color: "var(--text-secondary)", marginTop: 2 }}>
              Glissez des PDF ici ou <span style={{ color: "var(--accent)", fontWeight: 600 }}>parcourir</span>
            </div>
          </div>

          <IconUpload size={16} color="var(--text-muted)" />
        </div>
      </div>

      {files.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          {files.map((f, idx) => (
            <div key={`${f.name}-${f.size}`} className="file-chip">
              <div style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0 }}>
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: "50%",
                    background: accentColor,
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: "var(--text-primary)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {f.name}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                  {formatSize(f.size)}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFile(idx);
                  }}
                  title="Retirer ce fichier"
                  style={{
                    appearance: "none",
                    border: "none",
                    background: "transparent",
                    color: "var(--text-muted)",
                    cursor: "pointer",
                    display: "inline-flex",
                    padding: 2,
                  }}
                >
                  <IconX size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
