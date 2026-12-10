# Deployment shape
Date: 2026-12-10
Superseded by 0009.
Chose: one image (FastAPI serves the built app plus /api), SQLite on a volume, env vars injected at runtime, over nginx + api containers
Because: simplest to run and host; one port, no CORS.
