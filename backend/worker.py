import os
import time
import threading
from concurrent.futures import ThreadPoolExecutor, as_completed
from services import nba_service
import database as db

STATS = ['pts', 'reb', 'ast', 'stl', 'blk', 'fg3m', 'tov',
         'fgm', 'fga', 'ftm', 'fta', 'oreb', 'dreb', 'fg_pct', 'fg3_pct']

SAMPLES = [5, 10]
LEADERS_LIMIT = 50
GAME_LOG_LIMIT = 30
TRENDING_LIMIT = 10
WORKER_INTERVAL = int(os.getenv("WORKER_INTERVAL", "3600"))  # 1 hora por defecto (reduce 75% el uso de CPU y egress)

def refresh_all():
    print("[Worker] Starting data refresh...", flush=True)
    start = time.time()

    all_player_ids = set()
    stat_data = {}

    for stat in STATS:
        try:
            leaders = nba_service.get_league_leaders_for_stat(stat, limit=LEADERS_LIMIT)
            if leaders:
                stat_data[stat] = leaders
                db.save_league_leaders(stat, leaders)
                for p in leaders:
                    all_player_ids.add(p["player_id"])
                    db.upsert_player(p["player_id"], p["name"], p.get("team", ""))
        except Exception as e:
            print(f"[Worker] Error fetching {stat}: {e}", flush=True)

    print(f"[Worker] Got {len(all_player_ids)} unique players from leaders", flush=True)

    def fetch_and_save_games(player_id):
        try:
            games = nba_service.get_player_recent_games(player_id, limit=GAME_LOG_LIMIT)
            if games:
                for g in games:
                    db.upsert_game_log(player_id, g)
                return player_id, len(games)
        except Exception as e:
            print(f"[Worker] Error games for {player_id}: {e}", flush=True)
        return player_id, 0

    total_games = 0
    with ThreadPoolExecutor(max_workers=5) as ex:
        futures = [ex.submit(fetch_and_save_games, pid) for pid in all_player_ids]
        for f in as_completed(futures):
            pid, count = f.result()
            total_games += count

    print(f"[Worker] Saved {total_games} game logs for {len(all_player_ids)} players", flush=True)

    # Pre-computar trending para ALL players via DB
    # OPTIMIZACIÓN EGRESS: Consultar DB una sola vez fuera del bucle (2 consultas en vez de 60)
    try:
        pool = nba_service.get_all_players_pool('all')
        player_ids = [p["player_id"] for p in pool]
        max_sample = max(SAMPLES)
        print(f"[Worker] Fetching avgs and games for {len(player_ids)} players (1 single query each)...", flush=True)
        db_avgs = db.get_player_avgs_batch(player_ids, 'Regular Season')
        db_games_max = db.get_game_logs_batch(player_ids, limit=max_sample)
    except Exception as e:
        print(f"[Worker] Error fetching batch data for trending: {e}", flush=True)
        db_avgs = {}
        db_games_max = {}
        pool = []

    for stat in STATS:
        for sample in SAMPLES:
            try:
                # Filtrar en memoria RAM sin volver a llamar a la base de datos
                db_games = {pid: games[:sample] for pid, games in db_games_max.items()}

                leaders_for_trending = []
                for p in pool:
                    pid = p["player_id"]
                    avg_data = db_avgs.get(pid)
                    if not avg_data:
                        continue
                    season_avg = avg_data.get(f"{stat}_avg", 0)
                    if not season_avg or season_avg == 0:
                        continue
                    leaders_for_trending.append({
                        "player_id": pid,
                        "name": p["name"],
                        "team": p.get("team", ""),
                        "season_avg": season_avg,
                    })

                if leaders_for_trending:
                    trending = nba_service.compute_trending_from_data(
                        leaders_for_trending, stat, sample, TRENDING_LIMIT, games_by_player=db_games
                    )
                    if trending:
                        db.set_trending_cache(f"{stat}_{sample}_{TRENDING_LIMIT}_all_v2", trending, ttl_minutes=360)
                        db.set_trending_cache(f"{stat}_{sample}_{TRENDING_LIMIT}_regular_v2", trending, ttl_minutes=360)
            except Exception as e:
                print(f"[Worker] Error precomputing trending {stat}_{sample}: {e}", flush=True)

    elapsed = time.time() - start
    print(f"[Worker] Refresh complete in {elapsed:.1f}s", flush=True)


def worker_loop():
    while True:
        try:
            refresh_all()
        except Exception as e:
            print(f"[Worker] Error in cycle: {e}", flush=True)
        time.sleep(WORKER_INTERVAL)
