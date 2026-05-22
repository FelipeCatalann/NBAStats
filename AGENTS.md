# NBA Props FeliWesttcp — Agent Instructions

## Language Rule
- **Idioma:** español neutro (no argentino). Usar "tú" o "usted" según contexto, evitar modismos rioplatenses (voseo, "che", "boludo", etc.).

## Project Overview
NBA sports betting analytics app (player props, inspired by prop.cash). Shows trending players ranked by hit rate with player images from NBA CDN, detailed player dashboards with game logs, interactive charts, configurable betting lines, and combo stats (PRA, PR, PA, RA, STL+BLK). Redesign v2 with bento grid layout, animations (`tailwindcss-animate`), and responsive breakpoints.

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
- Dependencies: `lucide-react`, `recharts`, `clsx`, `tailwind-merge`, `tailwindcss-animate`, `@vercel/analytics`, `@vercel/speed-insights`
- Connects to backend via `NEXT_PUBLIC_API_URL` env var (defaults to `http://localhost:8000`)
- Runs on `http://localhost:3000`
- Build: `pnpm build` (~20-30s)

### Local Setup (both)
1. Backend: ensure `backend/.env` has `SUPABASE_DB_URL=postgresql://...`
2. Start backend first, then frontend in a separate terminal

## Architecture
- **Backend:** `backend/main.py` (FastAPI app), `backend/database.py` (Supabase CRUD), `backend/worker.py` (background data refresh), `backend/services/nba_service.py` (NBA API logic)
- **Frontend:** `frontend/src/app/page.tsx` (main page: trending + player dashboard), components in `frontend/src/components/`
- **Data flow:** Supabase DB (when populated) → in-memory cache (5min TTL) → Supabase computed → NBA API fallback
- **Styling:** Tailwind CSS + custom breakpoint `desktop: 1040px` defined in `frontend/tailwind.config.ts`. Uses `tailwindcss-animate` for enter/exit animations (`animate-in`, `fade-in`, `slide-in-from-*`).
- **Components:**
  - `PlayerSearch.tsx` — search with debounce, avatars from NBA CDN (260x190), arrow keys nav, empty state
  - `TrendingCard.tsx` — card with player photo + rank badge (medals for top 3), stat grid, hit rate bar, glow effects
  - `TrendingGrid.tsx` — responsive grid (1→2→3→4 cols), loading skeletons with photo placeholders, staggered animations
  - `StatNav.tsx` — stat selector chips (primary + secondary), sample size toggle (U5/U10)
  - `StatChart.tsx` — recharts bar chart with responsive barSize (16 mobile, 28 desktop), tooltip with OVER/UNDER badge, reference lines for line & avg
  - `PlayerCard.tsx` — player photo + name + team/position, responsive sizing with `desktop:` breakpoint

## Git Workflow
- **`main`** = production (auto-deploys to Render). DO NOT push to main without explicit user permission.
- **`dev`** = daily work branch. Safe to push changes here.
- Deploy: merge `dev` → `main` (only when user says "push to main" or "deploy")
- Rollback via Render Dashboard (preferred) or `git revert` (never `--force`)
- Tag `before-redesign` at `416447b` for safe rollback point before redesign v2

## Key Gotchas
- `database.py` uses `load_dotenv()` — `.env` must be in `backend/` directory
- `nba_service.py:67` emits `FutureWarning` from `pd.concat` — harmless
- Backend startup messages may be buffered by uvicorn — check `/api/health` to verify Supabase connection
- Worker takes ~30-40 min to complete first cycle (fetches data for ~143 players from 15 stat categories)
- `backend/.env` is gitignored — each developer must create their own
- **Frontend search:** endpoint returns `{"results": players}`, frontend maps `full_name` → `name`. Team field is not available from NBA API search. Minimum 3 characters required (400 otherwise). Uses debounced fetch (250ms).
- **Dashboard stat coherence:** opening a player from trending uses `trendingStat` (the active stat button), not `'pts'`
- Combo stats (PRA, PR, PA, RA, STL+BLK) are computed client-side in `page.tsx`, not in the API
- **Never push to `main` without asking first** — always push to `dev` and let the user decide.
- Supabase region: **us-east-1** (N. Virginia). If recreating the project, choose a US region close to Render.
- `/api/trending` has 4 fallback levels: memory_cache → trending_cache (DB, 6h TTL) → supabase_computed → NBA API
- `database.py:get_game_logs_batch()` uses `ROW_NUMBER() OVER (PARTITION BY player_id)` — single query for all 30 players
- **Responsive design:** custom `desktop: 1040px` breakpoint. Chart bars are `barSize={16}` below 1040px, `barSize={28}` above.
- **Player images URL format:** `https://cdn.nba.com/headshots/nba/latest/260x190/${player_id}.png` (search thumbnails), `https://cdn.nba.com/headshots/nba/latest/1040x760/${player_id}.png` (profile)

## Testing
- Backend: 26 tests with `pytest` + `httpx.TestClient` + `pytest-cov`
- Run: `cd backend && .\venv\Scripts\python -m pytest tests/ -v`
- Tests mock NBA API and Supabase (no external dependencies)
- CI: GitHub Actions runs tests on every push to dev/main (`.github/workflows/tests.yml`)

## Benchmarks
- `/api/trending` — cold (1st request): ~4.5s (supabase_computed) | warm: ~273ms (memory_cache) | trending_cache hit: ~500ms
- `/api/players/{id}/games` — via Supabase: ~2s | via NBA API: 3-6s
- Worker first cycle: ~30-40 min (143 players × 2 game log calls each)
- Supabase US East → Render latency: ~50-100ms per query (vs ~200-500ms from Brazil)
