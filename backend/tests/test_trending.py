def test_trending_returns_list(client):
    response = client.get("/api/trending?stat=pts&sample=10&limit=5")
    assert response.status_code == 200
    data = response.json()
    assert "trending" in data
    assert len(data["trending"]) > 0


def test_trending_items_have_required_fields(client):
    response = client.get("/api/trending?stat=pts")
    data = response.json()
    for item in data["trending"]:
        assert "player_id" in item
        assert "name" in item
        assert "hit_rate" in item
        assert "line" in item
        assert "season_avg" in item
        assert "recent_avg" in item
        assert "direction" in item


def test_trending_sorted_by_hit_rate_desc(client):
    response = client.get("/api/trending?stat=pts")
    data = response.json()
    rates = [item["hit_rate"] for item in data["trending"]]
    assert rates == sorted(rates, reverse=True)


def test_trending_with_reb_stat(client):
    response = client.get("/api/trending?stat=reb&sample=5&limit=3")
    assert response.status_code == 200


def test_trending_with_invalid_stat_fallsback(client, monkeypatch):
    import services.nba_service as nba_service
    monkeypatch.setattr(nba_service, "get_trending_for_stat", lambda stat='pts', sample=10, limit=10, season_type='all': [])
    response = client.get("/api/trending?stat=invalid")
    assert response.status_code == 404


def test_trending_source_is_nba_api_when_no_supabase(client, monkeypatch):
    import main
    monkeypatch.setattr(main, "trending_cache", {})
    response = client.get("/api/trending?stat=pts")
    data = response.json()
    assert data["source"] == "nba_api"


def test_trending_from_supabase_computed_when_cache_miss(client, monkeypatch):
    import main
    import database as db
    import services.nba_service as nba_service
    from tests.conftest import MOCK_TRENDING, MOCK_PLAYERS

    monkeypatch.setattr(main, "trending_cache", {})
    monkeypatch.setattr(db, "is_available", lambda: True)
    monkeypatch.setattr(db, "get_trending_from_db", lambda *a, **kw: None)

    MOCK_POOL = [
        {"player_id": p["id"], "name": p["full_name"], "team": ""}
        for p in MOCK_PLAYERS
    ]
    monkeypatch.setattr(nba_service, "get_all_players_pool", lambda season_type='all': MOCK_POOL)

    MOCK_AVGS = {
        2544: {"pts_avg": 25.0},
        1629029: {"pts_avg": 33.5},
        201935: {"pts_avg": 22.0},
    }
    monkeypatch.setattr(db, "get_player_avgs_batch", lambda *a, **kw: MOCK_AVGS)

    MOCK_GAMES_BY_PLAYER = {
        2544: [{"pts": 27}, {"pts": 24}, {"pts": 30}],
        1629029: [{"pts": 35}, {"pts": 38}, {"pts": 32}],
        201935: [{"pts": 25}, {"pts": 20}, {"pts": 28}],
    }
    monkeypatch.setattr(db, "get_game_logs_batch", lambda *a, **kw: MOCK_GAMES_BY_PLAYER)

    monkeypatch.setattr(nba_service, "compute_trending_from_data",
                        lambda *a, **kw: MOCK_TRENDING)

    response = client.get("/api/trending?stat=pts")
    assert response.status_code == 200
    data = response.json()
    assert data["source"] == "supabase_computed"
    assert len(data["trending"]) == 3
    assert data["trending"][0]["player_id"] == 1630166


def test_trending_with_decimal_avgs_computes_delta(client, monkeypatch):
    from decimal import Decimal

    import main
    import database as db
    import services.nba_service as nba_service
    from tests.conftest import MOCK_PLAYERS

    monkeypatch.setattr(main, "trending_cache", {})
    monkeypatch.setattr(db, "is_available", lambda: True)
    monkeypatch.setattr(db, "get_trending_from_db", lambda *a, **kw: None)

    MOCK_POOL = [
        {"player_id": p["id"], "name": p["full_name"], "team": ""}
        for p in MOCK_PLAYERS
    ]
    monkeypatch.setattr(nba_service, "get_all_players_pool", lambda season_type='all': MOCK_POOL)

    MOCK_AVGS = {
        2544: {"pts_avg": Decimal("25.0")},
        1629029: {"pts_avg": Decimal("33.5")},
        201935: {"pts_avg": Decimal("22.0")},
    }
    monkeypatch.setattr(db, "get_player_avgs_batch", lambda *a, **kw: MOCK_AVGS)

    MOCK_GAMES_BY_PLAYER = {
        2544: [{"pts": 27}, {"pts": 24}, {"pts": 30}],
        1629029: [{"pts": 35}, {"pts": 38}, {"pts": 32}],
        201935: [{"pts": 25}, {"pts": 20}, {"pts": 28}],
    }
    monkeypatch.setattr(db, "get_game_logs_batch", lambda *a, **kw: MOCK_GAMES_BY_PLAYER)

    response = client.get("/api/trending?stat=pts")
    assert response.status_code == 200
    data = response.json()
    assert data["source"] == "supabase_computed"
    assert len(data["trending"]) == 3
    for item in data["trending"]:
        assert "delta" in item
        assert isinstance(item["delta"], float)


def test_trending_includes_streak_home_away_last_game(client, monkeypatch):
    import main
    import database as db
    import services.nba_service as nba_service
    from tests.conftest import MOCK_PLAYERS

    monkeypatch.setattr(main, "trending_cache", {})
    monkeypatch.setattr(db, "is_available", lambda: True)
    monkeypatch.setattr(db, "get_trending_from_db", lambda *a, **kw: None)

    MOCK_POOL = [
        {"player_id": p["id"], "name": p["full_name"], "team": ""}
        for p in MOCK_PLAYERS
    ]
    monkeypatch.setattr(nba_service, "get_all_players_pool", lambda season_type='all': MOCK_POOL)
    monkeypatch.setattr(db, "get_player_avgs_batch", lambda *a, **kw: {2544: {"pts_avg": 25.0}})

    GAMES = [
        {"pts": 30, "home": True, "game_date": "May 30, 2026"},
        {"pts": 28, "home": True, "game_date": "May 28, 2026"},
        {"pts": 10, "home": False, "game_date": "May 26, 2026"},
        {"pts": 27, "home": False, "game_date": "May 24, 2026"},
    ]
    monkeypatch.setattr(db, "get_game_logs_batch", lambda *a, **kw: {2544: GAMES})

    response = client.get("/api/trending?stat=pts&sample=5")
    assert response.status_code == 200
    item = response.json()["trending"][0]
    assert item["streak"] == 2
    assert item["home_hits"] == 2
    assert item["home_total"] == 2
    assert item["away_hits"] == 1
    assert item["away_total"] == 2
    assert item["last_game_date"] == "May 30, 2026"
