from fastapi import FastAPI, HTTPException, Request, Query
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
import uvicorn
import os
import time
import threading
from services import nba_service
import database as db
from worker import worker_loop, refresh_all

# Hide docs in production
environment = os.getenv("ENVIRONMENT", "development")
app = FastAPI(
    title="NBA Stats API", 
    description="API para la app de estadísticas de la NBA (Clon prop.cash)", 
    version="1.0.0",
    docs_url=None if environment == "production" else "/docs",
    redoc_url=None if environment == "production" else "/redoc"
)

# Rate limiter
limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter
app.add_exception_handler(429, _rate_limit_exceeded_handler)

# CORS config — restringido al frontend en producción
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL, "http://host.docker.internal:3000"],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup():
    db.init_pool()
    if db.is_available():
        db.migrate()
        # Limpiar cache viejo (antes de versionado _v2)
        db.clear_old_trending_cache()
        if os.getenv("RUN_WORKER_THREAD", "1") != "0":
            t = threading.Thread(target=worker_loop, daemon=True)
            t.start()
            print("[App] Worker thread started with Supabase", flush=True)
        else:
            print("[App] Worker thread disabled (RUN_WORKER_THREAD=0); use /api/cron/refresh", flush=True)
    else:
        print("[App] Supabase not configured, using direct NBA API", flush=True)


@app.get("/")
def read_root():
    return {"message": "Welcome to the NBA Stats API"}

@app.get("/api/health")
def health_check():
    return {"status": "ok", "supabase": db.is_available()}

@app.get("/api/players/search")
@limiter.limit("30/minute")
def search_players(request: Request, q: str):
    if not q or len(q) < 3:
        raise HTTPException(status_code=400, detail="Search query must be at least 3 characters")
    players = nba_service.search_players(q)
    return {"results": players}

@app.get("/api/leaders")
@limiter.limit("60/minute")
def get_leaders(request: Request, stat: str = "pts"):
    leaders = db.get_league_leaders(stat)
    if leaders:
        return {"leaders": leaders[:5], "source": "db"}
    leaders = nba_service.get_league_leaders_for_stat(stat, limit=5)
    return {"leaders": leaders, "source": "nba_api"}

@app.get("/api/meta")
def get_meta():
    meta = db.get_meta()
    if not meta:
        return {"last_update": None, "last_game_date": None}
    return meta

@app.get("/api/players/{player_id}/games")
@limiter.limit("60/minute")
def get_player_games(request: Request, player_id: int, limit: int = 30):
    if db.is_available():
        games = db.get_game_logs(player_id, limit=limit)
        if games:
            return {"games": games, "source": "supabase"}

    games = nba_service.get_player_recent_games(player_id, limit=limit)
    if not games:
        raise HTTPException(status_code=404, detail="Gamelog not found or player has no recent games")
    return {"games": games, "source": "nba_api"}

@app.get("/api/players/{player_id}/last10")
@limiter.limit("60/minute")
def get_last_10(request: Request, player_id: int):
    if db.is_available():
        games = db.get_game_logs(player_id, limit=30)
        if games:
            return {"games": games, "source": "supabase"}

    games = nba_service.get_player_recent_games(player_id, limit=30)
    if not games:
        raise HTTPException(status_code=404, detail="Gamelog not found or player has no recent games")
    return {"games": games, "source": "nba_api"}

# Cache simple en memoria como fallback (para cuando no hay Supabase)
trending_cache = {}
TRENDING_CACHE_TTL = 300  # 5 minutos

def get_trending_from_supabase(stat, sample, limit, season_type='all'):
    try:
        pool = nba_service.get_all_players_pool(season_type)
        if not pool:
            print(f"[Trending] Empty pool for {season_type}", flush=True)
            return None

        player_ids = [p["player_id"] for p in pool]

        # Determinar qué season_type usar para promedios y game logs
        if season_type == 'playoffs':
            avgs_season_type = 'Regular Season'
            gl_season_type = 'Playoffs'
        elif season_type == 'regular':
            avgs_season_type = 'Regular Season'
            gl_season_type = 'Regular Season'
        else:
            avgs_season_type = 'Regular Season'
            gl_season_type = None  # Todos los season_types

        db_avgs = db.get_player_avgs_batch(player_ids, avgs_season_type)
        if not db_avgs:
            # Fallback: intentar sin filtro de season_type (datos viejos sin season_type)
            db_avgs = db.get_player_avgs_batch(player_ids, None)
        if not db_avgs:
            print(f"[Trending] No avgs in DB for {season_type}", flush=True)
            return None

        db_games = db.get_game_logs_batch(player_ids, limit=sample, season_type=gl_season_type)
        if not db_games and gl_season_type is not None:
            # Fallback: intentar sin filtro de season_type
            db_games = db.get_game_logs_batch(player_ids, limit=sample, season_type=None)
        if not db_games:
            print(f"[Trending] No games in DB for {season_type}", flush=True)
            return None

        # Construir lista tipo leaders con season_avg desde DB
        leaders = []
        for p in pool:
            pid = p["player_id"]
            avg_data = db_avgs.get(pid)
            if not avg_data:
                continue
            season_avg = avg_data.get(f"{stat}_avg", 0)
            if not season_avg or season_avg == 0:
                continue
            leaders.append({
                "player_id": pid,
                "name": p["name"],
                "team": p.get("team", ""),
                "season_avg": season_avg,
            })

        if not leaders:
            return None

        result = nba_service.compute_trending_from_data(
            leaders, stat, sample, limit, games_by_player=db_games
        )
        return result
    except Exception as e:
        print(f"[Trending] Error in get_trending_from_supabase: {e}", flush=True)
        return None

@app.get("/api/trending")
@limiter.limit("30/minute")
def get_trending(
    request: Request,
    stat: str = Query('pts', description="Estadística (pts, reb, ast, stl, blk, fg3m, tov, etc.)"),
    sample: int = Query(10, description="Cantidad de partidos recientes a evaluar"),
    limit: int = Query(10, description="Cantidad de jugadores a retornar"),
    season_type: str = Query('all', description="Tipo de temporada: all, regular, playoffs")
):
    cache_key = f"{stat}_{sample}_{limit}_{season_type}_v2"
    now = time.time()

    # Step 1: cache en memoria (más rápido: <1ms)
    cached = trending_cache.get(cache_key)
    if cached and (now - cached['timestamp']) < TRENDING_CACHE_TTL:
        return {"trending": cached['data'], "source": "memory_cache"}

    # Steps 2 & 3: Supabase
    if db.is_available():
        # Step 2: trending_cache precomputado en DB (~500ms)
        data = db.get_trending_from_db(stat, sample, limit, season_type)
        if data:
            trending_cache[cache_key] = {'data': data, 'timestamp': now}
            return {"trending": data, "source": "trending_cache"}

        # Step 3: compute desde Supabase sobre la marcha (~3-4s)
        data = get_trending_from_supabase(stat, sample, limit, season_type)
        if data:
            trending_cache[cache_key] = {'data': data, 'timestamp': now}
            return {"trending": data, "source": "supabase_computed"}

    # Step 4: NBA API directa (funciona con todos los season_type)
    trending = nba_service.get_trending_for_stat(stat=stat, sample=sample, limit=limit, season_type=season_type)
    if not trending:
        raise HTTPException(status_code=404, detail="No se pudieron obtener datos de tendencias")

    trending_cache[cache_key] = {
        'data': trending,
        'timestamp': now
    }

    return {"trending": trending, "source": "nba_api"}

# ---- Cron refresh (GCP Cloud Scheduler) ----
refresh_lock = threading.Lock()


def _verify_oidc_token(bearer_token, audience):
    """Valida un JWT OIDC de Cloud Scheduler contra Google JWKS."""
    try:
        from google.oauth2 import id_token
        from google.auth.transport import requests as google_requests
        id_token.verify_oauth2_token(bearer_token, google_requests.Request(), audience=audience)
        return True
    except Exception:
        return False


@app.get("/api/cron/refresh")
@limiter.limit("10/minute")
def cron_refresh(request: Request):
    cron_token = os.getenv("CRON_TOKEN", "")
    if not cron_token:
        raise HTTPException(status_code=403, detail="Cron endpoint not configured")
    if request.headers.get("X-Cron-Token") != cron_token:
        raise HTTPException(status_code=403, detail="Invalid cron token")

    if os.getenv("CRON_REQUIRE_OIDC", "0") == "1":
        audience = f"{request.base_url}api/cron/refresh"
        bearer = request.headers.get("Authorization", "")
        if not bearer.startswith("Bearer ") or not _verify_oidc_token(bearer[7:], audience):
            raise HTTPException(status_code=401, detail="Invalid OIDC token")

    if not refresh_lock.acquire(blocking=False):
        return {"status": "already_running"}

    try:
        start = time.time()
        refresh_all()
        return {"status": "ok", "elapsed_s": round(time.time() - start, 1)}
    finally:
        refresh_lock.release()

if __name__ == "__main__":
    reload_enabled = os.getenv("ENVIRONMENT") != "production"
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=reload_enabled)

