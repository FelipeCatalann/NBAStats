def test_health_returns_ok(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert "supabase" in data


def test_root_returns_welcome(client):
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert "message" in data


def test_meta_returns_nulls_without_db(client):
    response = client.get("/api/meta")
    assert response.status_code == 200
    data = response.json()
    assert data["last_update"] is None
    assert data["last_game_date"] is None


def test_meta_returns_db_values(client, monkeypatch):
    import database as db
    monkeypatch.setattr(db, "get_meta", lambda: {
        "last_update": "2026-08-21T23:00:00+00:00",
        "last_game_date": "2026-06-13",
    })
    response = client.get("/api/meta")
    data = response.json()
    assert data["last_update"] == "2026-08-21T23:00:00+00:00"
    assert data["last_game_date"] == "2026-06-13"
