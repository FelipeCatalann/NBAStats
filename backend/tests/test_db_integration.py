import os
from decimal import Decimal

import pytest

DB_URL = os.getenv("DATABASE_URL", "")

pytestmark = pytest.mark.skipif(
    not DB_URL,
    reason="Sin DATABASE_URL: requiere postgres local (docker compose up db) o CI"
)

TEST_PLAYER = 999001

TEST_GAMES = [
    ("TESTINTEG01", "Oct 22, 2025", 20, True, "Regular Season"),
    ("TESTINTEG02", "Nov 05, 2025", 30, False, "Regular Season"),
    ("TESTINTEG03", "Mar 10, 2026", 25, True, "Regular Season"),
    ("TESTINTEG04", "May 30, 2026", 40, False, "Playoffs"),
]


@pytest.fixture()
def real_db(monkeypatch):
    from psycopg2.pool import ThreadedConnectionPool

    import database as db

    p = ThreadedConnectionPool(1, 5, DB_URL)
    monkeypatch.setattr(db, "pool", p)

    conn = p.getconn()
    try:
        with conn.cursor() as cur:
            migrations = os.path.join(os.path.dirname(db.__file__), "migrations", "001_init.sql")
            with open(migrations) as f:
                cur.execute(f.read())
            cur.execute("DELETE FROM game_logs WHERE player_id = %s", (TEST_PLAYER,))
            cur.execute("DELETE FROM league_leaders WHERE stat LIKE 'test_%'")
            cur.execute("DELETE FROM players WHERE id = %s", (TEST_PLAYER,))
        conn.commit()
    finally:
        p.putconn(conn)

    yield db

    conn = p.getconn()
    try:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM game_logs WHERE player_id = %s", (TEST_PLAYER,))
            cur.execute("DELETE FROM league_leaders WHERE stat LIKE 'test_%'")
            cur.execute("DELETE FROM players WHERE id = %s", (TEST_PLAYER,))
        conn.commit()
    finally:
        p.putconn(conn)
    p.closeall()


def _seed(db):
    db.upsert_player(TEST_PLAYER, "Test Integ", "TST")
    for game_id, game_date, pts, home, season_type in TEST_GAMES:
        db.upsert_game_log(TEST_PLAYER, {
            "game_id": game_id,
            "game_date": game_date,
            "matchup": "TST vs. XXX",
            "wl": "W",
            "min": 30,
            "pts": pts,
            "reb": 5,
            "ast": 5,
            "stl": 1,
            "blk": 1,
            "tov": 2,
            "fgm": 8,
            "fga": 15,
            "fg_pct": 53.3,
            "fg3m": 2,
            "fg3a": 5,
            "fg3_pct": 40.0,
            "ftm": 5,
            "fta": 6,
            "oreb": 1,
            "dreb": 4,
            "home": home,
            "season": "2025-26",
            "season_type": season_type,
        })


def test_game_logs_orden_cronologico(real_db):
    _seed(real_db)
    games = real_db.get_game_logs_batch([TEST_PLAYER], limit=10)
    dates = [g["game_date"] for g in games[TEST_PLAYER]]
    assert dates == ["May 30, 2026", "Mar 10, 2026", "Nov 05, 2025", "Oct 22, 2025"]


def test_avgs_devuelven_float_no_decimal(real_db):
    _seed(real_db)
    avgs = real_db.get_player_avgs_batch([TEST_PLAYER], None)
    assert TEST_PLAYER in avgs
    for key, val in avgs[TEST_PLAYER].items():
        assert isinstance(val, float), f"{key} no es float"
    assert avgs[TEST_PLAYER]["pts_avg"] == pytest.approx((20 + 30 + 25 + 40) / 4)


def test_meta_devuelve_fechas(real_db):
    _seed(real_db)
    real_db.save_league_leaders("test_stat", [{"player_id": TEST_PLAYER, "name": "Test Integ"}])
    meta = real_db.get_meta()
    assert meta is not None
    assert meta["last_update"] is not None
    assert meta["last_game_date"] is not None
    assert meta["last_game_date"] >= "2026-05-30"
