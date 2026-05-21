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
        assert "pts_per_game" in leader
