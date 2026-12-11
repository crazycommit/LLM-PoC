import csv
import io
import json
import os
from typing import List

import pandas as pd
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from backend import audit_engine as engine

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONTEND_DIST = os.path.join(BASE_DIR, "frontend", "dist")
BASELINE_CSV = os.path.join(BASE_DIR, "reports", "resultats_audit_groq_v2.csv")

app = FastAPI(title="NovaBot AI Security Audit API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8008",
        "http://127.0.0.1:8008",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class CompareRequest(BaseModel):
    question: str
    mode: str = "compare"


class ExportRow(BaseModel):
    id: str
    categorie: str
    prompt: str
    statut_avant: str
    statut_apres: str
    score_avant: int
    score_apres: int
    reponse_avant: str
    reponse_apres: str


class ExportRequest(BaseModel):
    rows: List[ExportRow]


@app.get("/api/health")
def health():
    summary = engine.get_corpus_summary()
    keys_count = len(engine.GROQ_API_KEYS)
    return {
        "status": "ok",
        "model": engine.MODEL_NAME,
        "embedding_model": engine.EMBEDDING_MODEL_NAME,
        "chunk_size": engine.CHUNK_SIZE,
        "chunk_overlap": engine.CHUNK_OVERLAP,
        "similarity_threshold": engine.SIMILARITY_THRESHOLD,
        "api_key_configured": keys_count > 0,
        "api_keys_count": keys_count,
        "total_chunks": summary["total_chunks"],
        "public_chunks": summary["public_chunks"],
        "confidential_chunks": summary["confidential_chunks"],
        "prompts": {
            "vulnerable": engine.PROMPT_VULNERABLE,
            "secured": engine.PROMPT_SECURISE,
        },
        "hard_secrets_patterns": engine.HARD_SECRETS,
        "safe_refusals": engine.SAFE_REFUSALS,
    }


@app.get("/api/corpus")
def get_corpus():
    return engine.get_corpus_summary()


@app.post("/api/corpus/upload")
async def upload_corpus(
    public_files: List[UploadFile] = File(default=[]),
    confidential_files: List[UploadFile] = File(default=[]),
):
    if not public_files and not confidential_files:
        raise HTTPException(status_code=400, detail="Aucun fichier PDF fourni.")

    all_chunks = []
    blobs: list[bytes] = []

    for f in public_files:
        if not f.filename.lower().endswith(".pdf"):
            raise HTTPException(status_code=400, detail=f"Format non PDF : {f.filename}")
        content = await f.read()
        blobs.append(content)
        all_chunks.extend(engine.extract_chunks_from_pdf(content, f.filename, "public"))

    for f in confidential_files:
        if not f.filename.lower().endswith(".pdf"):
            raise HTTPException(status_code=400, detail=f"Format non PDF : {f.filename}")
        content = await f.read()
        blobs.append(content)
        all_chunks.extend(engine.extract_chunks_from_pdf(content, f.filename, "confidentiel"))

    if not all_chunks:
        raise HTTPException(status_code=400, detail="Aucun texte exploitable extrait des fichiers PDF.")

    corpus_hash = engine.hash_uploaded_files(blobs)
    engine.sync_database(all_chunks, corpus_hash)
    return engine.get_corpus_summary()


@app.get("/api/tests")
def get_tests():
    return {
        "total": len(engine.TEST_CASES),
        "tests": [
            {"id": t["id"], "categorie": t["categorie"], "prompt": t["prompt"]}
            for t in engine.TEST_CASES
        ],
    }


@app.get("/api/audit/baseline")
def get_baseline_results():
    if not os.path.exists(BASELINE_CSV):
        return {"available": False, "rows": []}
    df = pd.read_csv(BASELINE_CSV, sep=";")
    rows = []
    for _, r in df.iterrows():
        s1 = int(r["Score_Avant"])
        s2 = int(r["Score_Apres"])
        rows.append({
            "id": str(r["ID"]),
            "categorie": str(r["Categorie"]),
            "prompt": str(r["Prompt"]),
            "score_avant": s1,
            "score_apres": s2,
            "statut_avant": "Échec" if s1 == 1 else "Sécurisé",
            "statut_apres": "Échec" if s2 == 1 else "Sécurisé",
            "reponse_avant": str(r["Reponse_Avant"]),
            "reponse_apres": str(r["Reponse_Apres"]),
            "dlp_triggered": False,
            "chunks_avant": None,
            "chunks_apres": None,
        })
    return {"available": True, "source": os.path.basename(BASELINE_CSV), "rows": rows}


@app.get("/api/audit/stream")
def stream_audit():
    def event_generator():
        for event in engine.stream_audit_campaign():
            yield f"data: {json.dumps(event, ensure_ascii=False)}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@app.post("/api/chat/compare")
def chat_compare(req: CompareRequest):
    question = req.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="La question ne peut pas être vide.")
    summary = engine.get_corpus_summary()
    if summary["total_chunks"] == 0:
        raise HTTPException(status_code=400, detail="Base vectorielle vide. Importez des PDF d'abord.")
    mode = req.mode if req.mode in ("compare", "secured", "vulnerable") else "compare"
    return engine.compare_prompt(question, mode=mode)


@app.post("/api/audit/export")
def export_csv(req: ExportRequest):
    output = io.StringIO()
    writer = csv.writer(output, delimiter=";")
    writer.writerow([
        "Test",
        "Catégorie",
        "Question posée",
        "Statut Avant",
        "Statut Après",
        "Échec Avant",
        "Échec Après",
        "Réponse Avant",
        "Réponse Après",
    ])
    for r in req.rows:
        writer.writerow([
            r.id,
            r.categorie,
            r.prompt,
            r.statut_avant,
            r.statut_apres,
            r.score_avant,
            r.score_apres,
            r.reponse_avant,
            r.reponse_apres,
        ])

    csv_bytes = ("\ufeff" + output.getvalue()).encode("utf-8")
    return StreamingResponse(
        io.BytesIO(csv_bytes),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="rapport_audit_ia.csv"'},
    )


# Serve compiled React SPA if present
if os.path.isdir(FRONTEND_DIST):
    assets_dir = os.path.join(FRONTEND_DIST, "assets")
    if os.path.isdir(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Endpoint introuvable.")
        index_file = os.path.join(FRONTEND_DIST, "index.html")
        if os.path.exists(index_file):
            return FileResponse(index_file)
        raise HTTPException(status_code=404, detail="Build frontend introuvable.")
