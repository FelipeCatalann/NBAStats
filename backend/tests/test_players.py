def test_search_players_with_valid_query(client):
    response = client.get("/api/players/search?q=lebron")
    assert response.status_code == 200
    data = response.json()
    assert "results" in data
    assert len(data["results"]) > 0


def test_search_players_with_short_query_returns_400(client):
    response = client.get("/api/players/search?q=le")
    assert response.status_code == 400
    data = response.json()
    assert "detail" in data


def test_search_players_with_empty_query_returns_400(client):
    response = client.get("/api/players/search?q=")
    assert response.status_code == 400


def test_get_player_games_with_valid_id(client):
    response = client.get("/api/players/2544/games?limit=5")
    assert response.status_code == 200
    data = response.json()
    assert "games" in data
    assert len(data["games"]) > 0
    assert "game_id" in data["games"][0]
    assert "pts" in data["games"][0]


def test_get_player_games_with_invalid_id_returns_empty(client, monkeypatch):
    import services.nba_service as nba_service
    monkeypatch.setattr(nba_service, "get_player_recent_games", lambda pid, limit=30: [])
    response = client.get("/api/players/99999/games")
    assert response.status_code == 404


def test_get_player_last10(client):
    response = client.get("/api/players/2544/last10")
    assert response.status_code == 200
    data = response.json()
    assert "games" in data
    assert len(data["games"]) > 0
