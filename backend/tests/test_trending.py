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
