import os
import json
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv

load_dotenv()

DB_URL = os.getenv("DATABASE_URL", "") or os.getenv("SUPABASE_DB_URL", "")
pool = None


def init_pool():
    global pool
    if not DB_URL:
        return
    try:
        import psycopg2
        from psycopg2.pool import ThreadedConnectionPool
        pool = ThreadedConnectionPool(1, 10, DB_URL)
    except Exception as e:
        print(f"[DB] Error initializing pool: {e}")
        pool = None


def is_available():
    return pool is not None


@contextmanager
def get_conn():
    if not pool:
        yield None
        return
    conn = None
    try:
        conn = pool.getconn()
        yield conn
    finally:
        if conn and pool:
            pool.putconn(conn)


def migrate():
    if not pool:
        return
    try:
        path = os.path.join(os.path.dirname(__file__), "migrations", "001_init.sql")
        with open(path) as f:
            sql = f.read()
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(sql)
            conn.commit()
        print("[DB] Migration applied", flush=True)
    except Exception as e:
        print(f"[DB] Migration error: {e}", flush=True)


def upsert_player(player_id, full_name, team=""):
    if not pool:
        return
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO players (id, full_name, team, updated_at)
                VALUES (%s, %s, %s, NOW())
                ON CONFLICT (id) DO UPDATE SET
                    full_name = EXCLUDED.full_name,
                    team = EXCLUDED.team,
                    updated_at = NOW()
            """, (player_id, full_name, team))
        conn.commit()


def upsert_game_log(player_id, game):
    if not pool:
        return
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO game_logs (
                    player_id, game_id, game_date, matchup, wl, min,
                    pts, reb, ast, stl, blk, tov,
                    fgm, fga, fg_pct, fg3m, fg3a, fg3_pct,
                    ftm, fta, oreb, dreb, home, season, season_type
                ) VALUES (
                    %(player_id)s, %(game_id)s, %(game_date)s, %(matchup)s, %(wl)s, %(min)s,
                    %(pts)s, %(reb)s, %(ast)s, %(stl)s, %(blk)s, %(tov)s,
                    %(fgm)s, %(fga)s, %(fg_pct)s, %(fg3m)s, %(fg3a)s, %(fg3_pct)s,
                    %(ftm)s, %(fta)s, %(oreb)s, %(dreb)s, %(home)s, %(season)s, %(season_type)s
                )
                ON CONFLICT (player_id, game_id) DO NOTHING
            """, {
                "player_id": player_id,
                "game_id": game["game_id"],
                "game_date": game["game_date"],
                "matchup": game["matchup"],
                "wl": game["wl"],
                "min": game["min"],
                "pts": game["pts"],
                "reb": game["reb"],
                "ast": game["ast"],
                "stl": game["stl"],
                "blk": game["blk"],
                "tov": game["tov"],
                "fgm": game.get("fgm", 0),
                "fga": game.get("fga", 0),
                "fg_pct": game.get("fg_pct", 0),
                "fg3m": game.get("fg3m", 0),
                "fg3a": game.get("fg3a", 0),
                "fg3_pct": game.get("fg3_pct", 0),
                "ftm": game.get("ftm", 0),
                "fta": game.get("fta", 0),
                "oreb": game.get("oreb", 0),
                "dreb": game.get("dreb", 0),
                "home": game["home"],
                "season": game.get("season", "2025-26"),
                "season_type": game.get("season_type", ""),
            })
        conn.commit()


def get_game_logs(player_id, limit=30):
    if not pool:
        return None
    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT * FROM game_logs
                    WHERE player_id = %s
                    ORDER BY TO_DATE(game_date, 'Mon DD, YYYY') DESC
                    LIMIT %s
                """, (player_id, limit))
                rows = cur.fetchall()
                if not rows:
                    return None
                cols = [desc[0] for desc in cur.description]
                games = []
                for row in rows:
                    game = dict(zip(cols, row))
                    game["home"] = bool(game["home"])
                    games.append(game)
                return games
    except Exception as e:
        print(f"[DB] Error getting game logs: {e}")
        return None


def get_game_logs_batch(player_ids, limit=30, season_type=None):
    """Obtiene game logs para múltiples jugadores en una sola consulta.
    Si season_type se omite, devuelve todos los season_types."""
    if not pool or not player_ids:
        return {}
    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                if season_type:
                    cur.execute("""
                        SELECT * FROM (
                            SELECT *, ROW_NUMBER() OVER (
                                PARTITION BY player_id ORDER BY TO_DATE(game_date, 'Mon DD, YYYY') DESC
                            ) as rn
                            FROM game_logs
                            WHERE player_id = ANY(%s)
                                AND season_type = %s
                        ) sub WHERE rn <= %s
                    """, (list(player_ids), season_type, limit))
                else:
                    cur.execute("""
                        SELECT * FROM (
                            SELECT *, ROW_NUMBER() OVER (
                                PARTITION BY player_id ORDER BY TO_DATE(game_date, 'Mon DD, YYYY') DESC
                            ) as rn
                            FROM game_logs
                            WHERE player_id = ANY(%s)
                        ) sub WHERE rn <= %s
                    """, (list(player_ids), limit))
                rows = cur.fetchall()
                if not rows:
                    return {}
                cols = [desc[0] for desc in cur.description]
                result = {pid: [] for pid in player_ids}
                for row in rows:
                    game = dict(zip(cols, row))
                    game["home"] = bool(game["home"])
                    pid = game.pop("player_id")
                    game.pop("rn", None)
                    result[pid].append(game)
                return result
    except Exception as e:
        print(f"[DB] Error getting game logs batch: {e}")
        return {}


def set_trending_cache(cache_key, data, ttl_minutes=15):
    if not pool:
        return
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=ttl_minutes)
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO trending_cache (cache_key, data, expires_at)
                VALUES (%s, %s::jsonb, %s)
                ON CONFLICT (cache_key) DO UPDATE SET
                    data = EXCLUDED.data,
                    expires_at = EXCLUDED.expires_at
            """, (cache_key, json.dumps(data), expires_at))
        conn.commit()


def get_trending_cache(cache_key):
    if not pool:
        return None
    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT data FROM trending_cache
                    WHERE cache_key = %s AND expires_at > NOW()
                """, (cache_key,))
                row = cur.fetchone()
                return row[0] if row else None
    except Exception as e:
        print(f"[DB] Error getting cache: {e}")
        return None


def save_league_leaders(stat_name, data):
    if not pool:
        return
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO league_leaders (stat, data, updated_at)
                VALUES (%s, %s::jsonb, NOW())
                ON CONFLICT (stat) DO UPDATE SET
                    data = EXCLUDED.data,
                    updated_at = NOW()
            """, (stat_name, json.dumps(data)))
        conn.commit()


def get_league_leaders(stat_name):
    if not pool:
        return None
    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT data FROM league_leaders WHERE stat = %s
                """, (stat_name,))
                row = cur.fetchone()
                return row[0] if row else None
    except Exception as e:
        print(f"[DB] Error getting leaders: {e}")
        return None


def get_meta():
    if not pool:
        return None
    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT MAX(updated_at) FROM league_leaders")
                last_update = cur.fetchone()[0]
                cur.execute("SELECT MAX(TO_DATE(game_date, 'Mon DD, YYYY')) FROM game_logs")
                last_game = cur.fetchone()[0]
                return {
                    "last_update": last_update.isoformat() if last_update else None,
                    "last_game_date": last_game.isoformat() if last_game else None,
                }
    except Exception as e:
        print(f"[DB] Error getting meta: {e}")
        return None


def get_trending_from_db(stat, sample=10, limit=10, season_type='all'):
    cache_key = f"{stat}_{sample}_{limit}_{season_type}_v2"
    data = get_trending_cache(cache_key)
    return data


def clear_old_trending_cache():
    """Elimina entradas viejas del trending_cache (sin sufijo _v2)."""
    if not pool:
        return
    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM trending_cache WHERE cache_key NOT LIKE '%_v2'")
                conn.commit()
                deleted = cur.rowcount
                if deleted > 0:
                    print(f"[DB] Cleared {deleted} old trending cache entries", flush=True)
    except Exception as e:
        print(f"[DB] Error clearing old trending cache: {e}", flush=True)


def get_player_avgs_batch(player_ids, season_type='Regular Season'):
    """Obtiene promedios de temporada para múltiples jugadores en 1 query.
    Si season_type es None, no filtra por tipo de temporada."""
    if not pool or not player_ids:
        return {}
    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                if season_type:
                    cur.execute("""
                        SELECT player_id,
                            AVG(pts) AS pts_avg,
                            AVG(reb) AS reb_avg,
                            AVG(ast) AS ast_avg,
                            AVG(stl) AS stl_avg,
                            AVG(blk) AS blk_avg,
                            AVG(fg3m) AS fg3m_avg,
                            AVG(tov) AS tov_avg,
                            AVG(fgm) AS fgm_avg,
                            AVG(fga) AS fga_avg,
                            AVG(ftm) AS ftm_avg,
                            AVG(fta) AS fta_avg,
                            AVG(oreb) AS oreb_avg,
                            AVG(dreb) AS dreb_avg,
                            AVG(fg_pct) AS fg_pct_avg,
                            AVG(fg3_pct) AS fg3_pct_avg
                        FROM game_logs
                        WHERE player_id = ANY(%s)
                            AND season = '2025-26'
                            AND season_type = %s
                        GROUP BY player_id
                    """, (list(player_ids), season_type))
                else:
                    cur.execute("""
                        SELECT player_id,
                            AVG(pts) AS pts_avg,
                            AVG(reb) AS reb_avg,
                            AVG(ast) AS ast_avg,
                            AVG(stl) AS stl_avg,
                            AVG(blk) AS blk_avg,
                            AVG(fg3m) AS fg3m_avg,
                            AVG(tov) AS tov_avg,
                            AVG(fgm) AS fgm_avg,
                            AVG(fga) AS fga_avg,
                            AVG(ftm) AS ftm_avg,
                            AVG(fta) AS fta_avg,
                            AVG(oreb) AS oreb_avg,
                            AVG(dreb) AS dreb_avg,
                            AVG(fg_pct) AS fg_pct_avg,
                            AVG(fg3_pct) AS fg3_pct_avg
                        FROM game_logs
                        WHERE player_id = ANY(%s)
                            AND season = '2025-26'
                        GROUP BY player_id
                    """, (list(player_ids),))
                rows = cur.fetchall()
                if not rows:
                    return {}
                cols = [desc[0] for desc in cur.description]
                result = {}
                for row in rows:
                    row_dict = dict(zip(cols, row))
                    pid = row_dict.pop("player_id")
                    result[pid] = {
                        k: float(v) if v is not None else 0.0
                        for k, v in row_dict.items()
                    }
                return result
    except Exception as e:
        print(f"[DB] Error getting player avgs batch: {e}")
        return {}
