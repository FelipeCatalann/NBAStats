from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import os
from services import nba_service

# Hide docs in production
environment = os.getenv("ENVIRONMENT", "development")
app = FastAPI(
    title="NBA Stats API", 
    description="API para la app de estadísticas de la NBA (Clon prop.cash)", 
    version="1.0.0",
    docs_url=None if environment == "production" else "/docs",
    redoc_url=None if environment == "production" else "/redoc"
)

# CORS config to allow frontend
frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_url],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API Key Middleware
@app.middleware("http")
async def verify_api_key_middleware(request: Request, call_next):
    # Let OPTIONS requests through for CORS preflight
    if request.method == "OPTIONS":
        return await call_next(request)
        
    # Only protect /api routes, excluding health check
    if request.url.path.startswith("/api/") and request.url.path != "/api/health":
        expected_key = os.getenv("API_SECRET_KEY")
        # Only enforce if the environment variable is set
        if expected_key:
            api_key = request.headers.get("x-api-key")
            if api_key != expected_key:
                return JSONResponse(status_code=403, content={"detail": "Not authenticated or invalid API Key"})
    
    response = await call_next(request)
    return response

@app.get("/")
def read_root():
    return {"message": "Welcome to the NBA Stats API"}

@app.get("/api/health")
def health_check():
    return {"status": "ok"}

@app.get("/api/players/search")
def search_players(q: str):
    if not q or len(q) < 3:
        raise HTTPException(status_code=400, detail="Search query must be at least 3 characters")
    players = nba_service.search_players(q)
    return {"results": players}

@app.get("/api/leaders")
def get_leaders():
    leaders = nba_service.get_top_5_leaders()
    return {"leaders": leaders}

@app.get("/api/players/{player_id}/last10")
def get_last_10(player_id: int):
    games = nba_service.get_player_last_10_games(player_id)
    if not games:
        raise HTTPException(status_code=404, detail="Gamelog not found or player has no recent games")
    return {"games": games}

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

