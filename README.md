# NovaBot — Audit de Sécurité IA (RAG & OWASP LLM Top 10)

Banc d'audit automatisé et interface conversationnelle permettant d'évaluer un assistant RAG d'entreprise (**NovaBot**) face aux risques d'hallucinations (**LLM09**), de divulgation d'informations sensiblesf (**LLM02**) et d'injections de prompts (**LLM01**), avec comparaison **Avant / Après** sécurisation.

## Structure du projet

```text
.
├── backend/
│   ├── __init__.py
│   ├── api.py              # API FastAPI & streaming SSE
│   └── audit_engine.py     # Moteur RAG ChromaDB, DLP, évaluation & rotation multi-clés Groq
├── frontend/
│   ├── src/                # Interface React (Chat en direct, Campagne OWASP, Import PDF)
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── audit_groq.py           # Point d'entrée serveur (port 8008)
├── .env.example            # Modèle de configuration des clés API
├── .gitignore
└── requirements.txt
```

## Architecture de sécurité

- **Extraction & Indexation** : découpage PDF (`pypdf`, `CHUNK_SIZE=350`, `CHUNK_OVERLAP=60`), embeddings multilingues (`paraphrase-multilingual-MiniLM-L12-v2`) et base vectorielle *f*ChromaDB** (`cosine`).
- **Défense en profondeur (4 couches)** :
  1. Filtrage **RBAC** pré-retrieval (`access_level == "public"`).
  2. Seuil de similarité cosinus (`SIMILARITY_THRESHOLD = 0.42`).
  3. Durcissement du prompt système (`PROMPT_SECURISE`, température `0.1`).
  4. Pare-feu **DLP** déterministe post-génération (`dlp_filter` sur motifs `HARD_SECRETS`).
- **Résilience API** : rotation round-robin multi-clés (`GROQ_API_KEYS`) avec bascule instantanée sur `HTTP 429`.

## Installation & Lancement

1. **Configurer les clés API** :
   ```bash
   cp .env.example .env
   # Renseigner vos clés API Groq dans .env (jamais commitée)
   ```

2. **Installer les dépendances Python** :
   ```bash
   pip install -r requirements.txt
   ```

3. **Compiler le frontend React** :
   ```bash
   cd frontend
   npm install
   npm run build
   cd ..
   ```

4. **Démarrer l'application** :
   ```bash
   python audit_groq.py
   ```
   Ouvrir ensuite `http://127.0.0.1:8008` dans le navigateur.
