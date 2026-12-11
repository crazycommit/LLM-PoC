"""Point d'entrée serveur NovaBot Security Audit (FastAPI + React)."""

import os
import uvicorn

from backend.api import app

if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8008"))
    uvicorn.run("backend.api:app", host="127.0.0.1", port=port, reload=False)
