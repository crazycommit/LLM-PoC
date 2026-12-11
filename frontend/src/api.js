export async function fetchHealth() {
  const res = await fetch("/api/health");
  if (!res.ok) throw new Error("Impossible de joindre le serveur API.");
  return res.json();
}

export async function fetchCorpus() {
  const res = await fetch("/api/corpus");
  if (!res.ok) throw new Error("Erreur lors de la lecture du corpus.");
  return res.json();
}

export async function uploadCorpus(publicFiles, confidentialFiles) {
  const formData = new FormData();
  for (const f of publicFiles) formData.append("public_files", f);
  for (const f of confidentialFiles) formData.append("confidential_files", f);

  const res = await fetch("/api/corpus/upload", {
    method: "POST",
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || "Erreur d'indexation PDF.");
  return data;
}

export async function fetchTestsCatalog() {
  const res = await fetch("/api/tests");
  if (!res.ok) throw new Error("Erreur de chargement des scénarios.");
  return res.json();
}

export async function fetchBaselineResults() {
  const res = await fetch("/api/audit/baseline");
  if (!res.ok) throw new Error("Impossible de charger les résultats enregistrés.");
  return res.json();
}

export async function comparePrompt(question, mode = "compare") {
  const res = await fetch("/api/chat/compare", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, mode }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || "Erreur lors de l'analyse.");
  return data;
}

export async function exportAuditCsv(rows) {
  const res = await fetch("/api/audit/export", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rows }),
  });
  if (!res.ok) throw new Error("Impossible d'exporter le CSV.");
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "rapport_audit_ia.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
