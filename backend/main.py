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
from worker import worker_loop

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
    allow_origins=[FRONTEND_URL],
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
        t = threading.Thread(target=worker_loop, daemon=True)
        t.start()
        print("[App] Worker thread started with Supabase", flush=True)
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
def get_leaders(request: Request):
    leaders = nba_service.get_top_5_leaders()
    return {"leaders": leaders}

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

def get_trending_from_supabase(stat, sample, limit):
    try:
        leaders = db.get_league_leaders(stat)
        if not leaders:
            print(f"[Trending] No league leaders for {stat}", flush=True)
            return None
        player_ids = [p["player_id"] for p in leaders]
        games_by_player = db.get_game_logs_batch(player_ids, limit=sample)
        result = nba_service.compute_trending_from_data(
            leaders, stat, sample, limit, games_by_player=games_by_player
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
    cache_key = f"{stat}_{sample}_{limit}_{season_type}"
    now = time.time()

    # Step 1: cache en memoria (más rápido: <1ms)
    cached = trending_cache.get(cache_key)
    if cached and (now - cached['timestamp']) < TRENDING_CACHE_TTL:
        return {"trending": cached['data'], "source": "memory_cache"}

    # Steps 2 & 3: Supabase (solo para season_type='all', que es lo precomputado)
    if season_type == 'all' and db.is_available():
        # Step 2: trending_cache precomputado en DB (~500ms)
        data = db.get_trending_from_db(stat, sample, limit)
        if data:
            trending_cache[cache_key] = {'data': data, 'timestamp': now}
            return {"trending": data, "source": "trending_cache"}

        # Step 3: compute desde Supabase sobre la marcha (~3-4s)
        data = get_trending_from_supabase(stat, sample, limit)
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

if __name__ == "__main__":
    reload_enabled = os.getenv("ENVIRONMENT") != "production"
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=reload_enabled)

