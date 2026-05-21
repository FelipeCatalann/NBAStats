# NBA Props FeliWesttcp — Agent Instructions

## Project Overview
NBA sports betting analytics app (player props, inspired by prop.cash). Shows trending players ranked by hit rate, detailed player dashboards with game logs, interactive charts, configurable betting lines, and combo stats (PRA, PR, PA, RA, STL+BLK).

## Developer Commands

### Backend (FastAPI / Python 3.10)
```powershell
cd backend
.\venv\Scripts\python -m uvicorn main:app --host 0.0.0.0 --port 8000
```
- venv is at `backend/venv/` (Python 3.10)
- Requires `SUPABASE_DB_URL` in `backend/.env` (loaded via `python-dotenv`)
- Without DB URL, falls back to direct NBA API (slow: 3-6s per request)
- Startup prints `[DB] Migration applied` and `[App] Worker thread started with Supabase` when connected
- Worker runs every 15 min, pre-fetches league leaders + game logs + pre-computes trending

### Frontend (Next.js 14 / React 18)
```powershell
cd frontend
pnpm install
pnpm dev
```
- **Use `pnpm` only** — never `npm` or `npx` (see `docs/guides/rules.md`)
- Connects to backend via `NEXT_PUBLIC_API_URL` env var (defaults to `http://localhost:8000`)
- Runs on `http://localhost:3000`

### Local Setup (both)
1. Backend: ensure `backend/.env` has `SUPABASE_DB_URL=postgresql://...`
2. Start backend first, then frontend in a separate terminal

## Architecture
- **Backend:** `backend/main.py` (FastAPI app), `backend/database.py` (Supabase CRUD), `backend/worker.py` (background data refresh), `backend/services/nba_service.py` (NBA API logic)
- **Frontend:** `frontend/src/app/page.tsx` (main page: trending + player dashboard), components in `frontend/src/components/`
- **Data flow:** Supabase DB (when populated) → in-memory cache (5min TTL) → NBA API fallback

## Git Workflow
- **`main`** = production (auto-deploys to Render + Vercel). NEVER commit directly.
- **`dev`** = daily work branch. Pushes generate Vercel Preview URLs.
- Deploy: merge `dev` → `main` (see `WORKFLOW.md`, `docs/guides/deploy.md`)
- Rollback via Render Dashboard (preferred) or `git revert` (never `--force`)

## Key Gotchas
- `database.py` uses `load_dotenv()` — `.env` must be in `backend/` directory
- `nba_service.py:67` emits `FutureWarning` from `pd.concat` — harmless
- Backend startup messages may be buffered by uvicorn — check `/api/health` to verify Supabase connection
- Worker takes several minutes to complete first cycle (fetches data for ~30 players)
- `backend/.env` is gitignored — each developer must create their own
- Frontend search requires minimum 3 characters (returns 400 otherwise)
- Combo stats (PRA, PR, PA, RA, STL+BLK) are computed client-side in `page.tsx`, not in the API

## Testing (planned, not implemented)
- Backend: `pytest` + `httpx.TestClient` + `pytest-cov` (see `docs/guides/testing.md`)
- No `backend/tests/` directory exists yet

## Benchmarks
- `/api/trending` via NBA API: ~6s | via Supabase: ~20ms (target)
- `/api/players/{id}/games` via NBA API: 3-6s | via Supabase: ~20ms (target)
- See `docs/benchmarks/benchmark.md`
