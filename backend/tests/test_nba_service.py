def test_search_players_returns_list():
    from services.nba_service import search_players
    result = search_players("lebron")
    assert isinstance(result, list)
    assert len(result) > 0
    assert "full_name" in result[0]


def test_get_top_5_leaders_returns_five():
    from services.nba_service import get_top_5_leaders
    result = get_top_5_leaders()
    assert isinstance(result, list)
    assert len(result) <= 5
    if result:
        assert "player_id" in result[0]
        assert "name" in result[0]
        assert "pts_per_game" in result[0]


def test_get_player_recent_games_returns_games():
    from services.nba_service import get_player_recent_games
    result = get_player_recent_games(2544, limit=5)
    assert isinstance(result, list)
    if result:
        game = result[0]
        assert "game_id" in game
        assert "pts" in game
        assert "reb" in game
        assert "ast" in game


def test_get_trending_for_stat_returns_list():
    from services.nba_service import get_trending_for_stat
    result = get_trending_for_stat(stat='pts', sample=10, limit=5)
    assert isinstance(result, list)
    if result:
        item = result[0]
        assert "player_id" in item
        assert "hit_rate" in item
        assert "direction" in item


def test_get_league_leaders_for_stat_returns_list():
    from services.nba_service import get_league_leaders_for_stat
    result = get_league_leaders_for_stat(stat='pts', limit=5)
    assert isinstance(result, list)
    if result:
        assert "player_id" in result[0]
        assert "name" in result[0]
        assert "season_avg" in result[0]


def test_compute_trending_from_data_with_empty_leaders():
    from services.nba_service import compute_trending_from_data
    result = compute_trending_from_data([], stat='pts', sample=10, limit=5)
    assert result == []


def test_compute_trending_from_data_with_mock_leaders(monkeypatch):
    from services.nba_service import compute_trending_from_data
    import database as db

    mock_games = [
        {"pts": 30}, {"pts": 25}, {"pts": 35},
        {"pts": 20}, {"pts": 28},
    ]
    monkeypatch.setattr(db, "get_game_logs", lambda pid, limit=10: mock_games)

    leaders = [{"player_id": 2544, "name": "LeBron James", "team": "LAL", "season_avg": 22.0}]
    result = compute_trending_from_data(leaders, stat='pts', sample=5, limit=5)
    assert len(result) == 1
    assert result[0]["player_id"] == 2544
    assert result[0]["hit_rate"] > 0


def test_compute_trending_sorts_by_hit_rate(monkeypatch):
    from services.nba_service import compute_trending_from_data
    import database as db

    monkeypatch.setattr(db, "get_game_logs", lambda pid, limit=10: [
        {"pts": 20}, {"pts": 21}, {"pts": 19}, {"pts": 22}, {"pts": 18}
    ])

    leaders = [
        {"player_id": 1, "name": "Player A", "team": "T1", "season_avg": 19.0},
        {"player_id": 2, "name": "Player B", "team": "T2", "season_avg": 25.0},
    ]
    result = compute_trending_from_data(leaders, stat='pts', sample=5, limit=5)
    assert len(result) == 2
    assert result[0]["hit_rate"] >= result[1]["hit_rate"]


def test_compute_trending_tov_uses_under_direction(monkeypatch):
    from services.nba_service import compute_trending_from_data
    import database as db

    monkeypatch.setattr(db, "get_game_logs", lambda pid, limit=10: [
        {"tov": 1}, {"tov": 2}, {"tov": 1}, {"tov": 3}, {"tov": 2}
    ])

    leaders = [{"player_id": 1, "name": "Player", "team": "T", "season_avg": 3.0}]
    result = compute_trending_from_data(leaders, stat='tov', sample=5, limit=5)
    assert result[0]["direction"] == "under"
