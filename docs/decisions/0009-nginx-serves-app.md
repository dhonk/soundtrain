# nginx serves the app
Date: 2026-12-10
Chose: nginx image for the static app + `/api` proxy, api image serves only `/api` (supersedes 0006)
Because: user preference; keeps static serving out of FastAPI.
