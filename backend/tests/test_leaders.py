def test_get_leaders_returns_top_5(client):
    response = client.get("/api/leaders")
    assert response.status_code == 200
    data = response.json()
    assert "leaders" in data
    assert len(data["leaders"]) == 5


def test_leaders_have_required_fields(client):
    response = client.get("/api/leaders")
    data = response.json()
    for leader in data["leaders"]:
        assert "player_id" in leader
        assert "name" in leader
        assert "team" in leader
        assert "season_avg" in leader


def test_leaders_with_stat_param(client):
    response = client.get("/api/leaders?stat=reb")
    assert response.status_code == 200
    assert len(response.json()["leaders"]) == 5


def test_leaders_from_db_when_available(client, monkeypatch):
    import database as db

    mock_db_leaders = [
        {"player_id": i, "name": f"P{i}", "team": "T", "season_avg": 10.0, "gp": 50, "stat_total": 500}
        for i in range(6)
    ]
    monkeypatch.setattr(db, "get_league_leaders", lambda stat: mock_db_leaders)
    response = client.get("/api/leaders?stat=pts")
    data = response.json()
    assert data["source"] == "db"
    assert len(data["leaders"]) == 5
