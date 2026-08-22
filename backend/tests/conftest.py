import pytest
from fastapi.testclient import TestClient


MOCK_PLAYERS = [
    {"id": 2544, "full_name": "LeBron James", "first_name": "LeBron", "last_name": "James", "is_active": True},
    {"id": 1629029, "full_name": "Luka Dončić", "first_name": "Luka", "last_name": "Dončić", "is_active": True},
    {"id": 201935, "full_name": "James Harden", "first_name": "James", "last_name": "Harden", "is_active": True},
]

MOCK_LEADERS = [
    {"player_id": 1629029, "name": "Luka Dončić", "team": "LAL", "pts": 2143, "gp": 64, "pts_per_game": 33.5},
    {"player_id": 1628983, "name": "Shai Gilgeous-Alexander", "team": "OKC", "pts": 2117, "gp": 68, "pts_per_game": 31.1},
    {"player_id": 1627759, "name": "Jaylen Brown", "team": "BOS", "pts": 2038, "gp": 71, "pts_per_game": 28.7},
    {"player_id": 201142, "name": "Kevin Durant", "team": "HOU", "pts": 2026, "gp": 78, "pts_per_game": 26.0},
    {"player_id": 1630178, "name": "Tyrese Maxey", "team": "PHI", "pts": 1980, "gp": 70, "pts_per_game": 28.3},
]

MOCK_GAMES = [
    {"game_id": "001", "game_date": "MAY 20, 2026", "matchup": "LAL vs. BOS", "wl": "W",
     "min": 36, "pts": 30, "reb": 8, "ast": 7, "stl": 1, "blk": 1, "tov": 3,
     "fgm": 10, "fga": 20, "fg_pct": 50.0, "fg3m": 3, "fg3a": 8, "fg3_pct": 37.5,
     "ftm": 7, "fta": 8, "oreb": 1, "dreb": 7, "home": True, "pra": 45},
    {"game_id": "002", "game_date": "MAY 18, 2026", "matchup": "LAL @ GSW", "wl": "L",
     "min": 38, "pts": 25, "reb": 5, "ast": 9, "stl": 2, "blk": 0, "tov": 4,
     "fgm": 9, "fga": 22, "fg_pct": 40.9, "fg3m": 2, "fg3a": 9, "fg3_pct": 22.2,
     "ftm": 5, "fta": 6, "oreb": 0, "dreb": 5, "home": False, "pra": 39},
    {"game_id": "003", "game_date": "MAY 15, 2026", "matchup": "LAL vs. DEN", "wl": "W",
     "min": 34, "pts": 35, "reb": 10, "ast": 6, "stl": 0, "blk": 2, "tov": 2,
     "fgm": 13, "fga": 24, "fg_pct": 54.2, "fg3m": 4, "fg3a": 10, "fg3_pct": 40.0,
     "ftm": 5, "fta": 5, "oreb": 2, "dreb": 8, "home": True, "pra": 51},
]

MOCK_LEADERS_STAT = [
    {"player_id": 1629029, "name": "Luka Dončić", "team": "LAL", "season_avg": 33.5, "gp": 64, "stat_total": 2143},
    {"player_id": 1628983, "name": "Shai Gilgeous-Alexander", "team": "OKC", "season_avg": 31.1, "gp": 68, "stat_total": 2117},
    {"player_id": 1627759, "name": "Jaylen Brown", "team": "BOS", "season_avg": 28.7, "gp": 71, "stat_total": 2038},
    {"player_id": 201142, "name": "Kevin Durant", "team": "HOU", "season_avg": 26.0, "gp": 78, "stat_total": 2026},
    {"player_id": 1630178, "name": "Tyrese Maxey", "team": "PHI", "season_avg": 28.3, "gp": 70, "stat_total": 1980},
]

MOCK_TRENDING = [
    {"player_id": 1630166, "name": "Deni Avdija", "team": "POR", "season_avg": 24.2,
     "line": 24.5, "recent_avg": 25.2, "hit_rate": 70, "hits": 7, "total_games": 10,
     "delta": 1.0, "direction": "over"},
    {"player_id": 1629029, "name": "Luka Dončić", "team": "LAL", "season_avg": 33.5,
     "line": 33.5, "recent_avg": 36.9, "hit_rate": 60, "hits": 6, "total_games": 10,
     "delta": 3.4, "direction": "over"},
    {"player_id": 1630595, "name": "Cade Cunningham", "team": "DET", "season_avg": 23.9,
     "line": 23.5, "recent_avg": 27.6, "hit_rate": 60, "hits": 6, "total_games": 10,
     "delta": 3.7, "direction": "over"},
]


@pytest.fixture(autouse=True)
def mock_all_external(monkeypatch):
    """Mock all external dependencies (NBA API, Supabase) and disable rate limiting"""
    # Disable rate limiting in tests
    import slowapi
    monkeypatch.setattr(slowapi.Limiter, "limit", lambda self, limit_value: lambda f: f)

    # Mock database
    import database as db
    monkeypatch.setattr(db, "is_available", lambda: False)
    monkeypatch.setattr(db, "init_pool", lambda: None)
    monkeypatch.setattr(db, "migrate", lambda: None)
    monkeypatch.setattr(db, "pool", None)
    monkeypatch.setattr(db, "get_game_logs", lambda *a, **kw: None)
    monkeypatch.setattr(db, "get_trending_from_db", lambda *a, **kw: None)

    # Mock NBA API calls in nba_service
    import services.nba_service as nba_service
    monkeypatch.setattr(nba_service, "search_players", lambda name: MOCK_PLAYERS)
    monkeypatch.setattr(nba_service, "get_top_5_leaders", lambda: MOCK_LEADERS)
    monkeypatch.setattr(nba_service, "get_league_leaders_for_stat", lambda stat='pts', limit=50: MOCK_LEADERS_STAT)
    monkeypatch.setattr(nba_service, "get_player_recent_games", lambda pid, limit=30: MOCK_GAMES)
    monkeypatch.setattr(nba_service, "get_trending_for_stat", lambda stat='pts', sample=10, limit=10, season_type='all': MOCK_TRENDING)


@pytest.fixture
def client():
    from main import app
    with TestClient(app) as c:
        yield c
