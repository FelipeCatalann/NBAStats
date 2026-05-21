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
    monkeypatch.setattr(nba_service, "get_trending_for_stat", lambda stat='pts', sample=10, limit=10: [])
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
    from tests.conftest import MOCK_TRENDING

    monkeypatch.setattr(main, "trending_cache", {})
    monkeypatch.setattr(db, "is_available", lambda: True)
    monkeypatch.setattr(db, "get_trending_from_db", lambda *a, **kw: None)
    monkeypatch.setattr(db, "get_league_leaders", lambda *a, **kw: [
        {"player_id": 1629029, "name": "Luka Dončić", "season_avg": 33.5}
    ])
    monkeypatch.setattr(nba_service, "compute_trending_from_data",
                        lambda *a, **kw: MOCK_TRENDING)

    response = client.get("/api/trending?stat=pts")
    assert response.status_code == 200
    data = response.json()
    assert data["source"] == "supabase_computed"
    assert len(data["trending"]) == 3
    assert data["trending"][0]["player_id"] == 1630166
