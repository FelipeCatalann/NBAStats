# Nba Stats Feliwestt — Agent Instructions

## Language Rule
- **Idioma:** español neutro (no argentino). Usar "tú" o "usted" según contexto, evitar modismos rioplatenses (voseo, "che", "boludo", etc.).
- **Prohibido el voseo:** conjugar SIEMPRE con "tú" (ej.: "tú necesitas", "tú aprendes", "tú corres"), nunca con "vos" (prohibido: necesitás, aprendés, corrés, tenés, podés, querés, hacés).
- **Errores comunes a evitar:** "tenés" → "tienes", "podés" → "puedes", "querés" → "quieres", "hacés" → "haces", "vas a" → "irás a" o reestructurar la frase.
- Aplicar también en el código (mensajes, logs, comentarios, texto de UI en español).

## Code Comments Rule
- **Prohibido agregar comentarios en el código** a menos que el usuario lo solicite explícitamente ("no usar comentarios en código si no te lo pido").
- Mantener el código limpio, legible y autoexplicativo sin comentarios innecesarios (`// ...`, `/* ... */`, `# ...`).

## Project Overview
NBA sports betting analytics app (player props, inspired by prop.cash). Shows trending players ranked by hit rate with player images from NBA CDN, detailed player dashboards with game logs, interactive charts, configurable betting lines, and combo stats (PRA, PR, PA, RA, STL+BLK). Redesign v2 with bento grid layout, animations (`tailwindcss-animate`), and responsive breakpoints.

## Developer Commands

### Regla de ejecución (Docker / Deploys)
- **El usuario ejecuta SIEMPRE los comandos** de Docker, `docker compose`, `docker push`, deploys, migraciones de datos, etc.
- El agente NO debe ejecutar ni automatizar esos comandos: solo prepara archivos (Dockerfile, compose, env), explica cada comando uno a uno y guía el resultado esperado.
- Si un comando falla, el usuario reporta el error y se resuelve antes de continuar.
- Excepción: comandos locales de desarrollo sin riesgo (pytest, lectura de estado, git en dev) que el usuario autorice.

### Backend (FastAPI / Python 3.10)
```powershell
cd backend
.\venv\Scripts\python -m uvicorn main:app --host 0.0.0.0 --port 8000
```
- venv is at `backend/venv/` (Python 3.10)
- Requires `SUPABASE_DB_URL` in `backend/.env` (loaded via `python-dotenv`). Falls back to `DATABASE_URL` first if set (Docker compose)
- Without DB URL, falls back to direct NBA API (slow: 3-6s per request)
- Startup prints `[DB] Migration applied` and `[App] Worker thread started with Supabase` when connected
- Worker runs every 15 min (thread) if `RUN_WORKER_THREAD=1` (default). With `RUN_WORKER_THREAD=0`, refresh only happens via `GET /api/cron/refresh` (patrón cron externo)
- Docker: `backend/Dockerfile` + root `docker-compose.yml` (postgres:16 + backend). Build: `docker build -t nba-api . backend/`

### Frontend (Next.js 14 / React 18)
```powershell
cd frontend
pnpm install
pnpm dev
```
- **Use `pnpm` only** — never `npm` or `npx` (see `docs/guides/rules.md`)
- Dependencies: `lucide-react`, `recharts`, `clsx`, `tailwind-merge`, `tailwindcss-animate`
- **Hosting principal: Cloudflare Pages** (`nbastatslan.pages.dev`) como sitio estático (`output: 'export'` en `next.config.mjs`). Vercel queda como fallback
- Deploy: `pnpm build` + `wrangler pages deploy out --project-name=nbastatslan` (o Git automático desde `main`; ver `docs/guides/deploy.md`). El usuario ejecuta los comandos de deploy
- Headers de seguridad en `frontend/public/_headers` (con `output: 'export'` los `headers()` de next.config se ignoran)
- Analytics: Cloudflare Web Analytics vía `NEXT_PUBLIC_CF_ANALYTICS_TOKEN` (sin la variable, el beacon no se renderiza)
- Connects to backend via `NEXT_PUBLIC_API_URL` env var (defaults to `http://localhost:8000`)
- Runs on `http://localhost:3000`
- Build: `pnpm build` (~20-30s) → genera `out/` (estático)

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
- **CORS backend:** permite `FRONTEND_URL` + regex `https://.*\.(vercel\.app|pages\.dev)`. Si se añade otro hosting del frontend, actualizar el regex en `backend/main.py`
- `database.py` uses `load_dotenv()` — `.env` must be in `backend/` directory
- `nba_service.py:67` emits `FutureWarning` from `pd.concat` — harmless
- Backend startup messages may be buffered by uvicorn — check `/api/health` to verify Supabase connection
- Worker takes ~30-40 min to complete first cycle (fetches data for ~143 players from 15 stat categories)
- **Cron refresh endpoint:** `GET /api/cron/refresh` ejecuta `refresh_all()` de forma síncrona. Protegido con `X-Cron-Token` (env `CRON_TOKEN`). Pensado para un cron externo que dispare el refresh cuando `RUN_WORKER_THREAD=0`. Lock no bloqueante: si hay corrida en curso responde `{"status": "already_running"}`. Requiere que la plataforma tenga timeout alto y una sola instancia para que el lock funcione.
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
- Backend: 40 tests with `pytest` + `httpx.TestClient` + `pytest-cov` (3 requieren DB y se saltan sin `DATABASE_URL`)
- Run: `cd backend && .\venv\Scripts\python -m pytest tests/ -v`
- Tests mock NBA API and Supabase (no external dependencies)
- CI: GitHub Actions runs tests on every push to dev/main (`.github/workflows/tests.yml`)
