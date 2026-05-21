import time
import threading
from concurrent.futures import ThreadPoolExecutor, as_completed
from services import nba_service
import database as db

STATS = ['pts', 'reb', 'ast', 'stl', 'blk', 'fg3m', 'tov',
         'fgm', 'fga', 'ftm', 'fta', 'oreb', 'dreb', 'fg_pct', 'fg3_pct']

SAMPLES = [5, 10]
LEADERS_LIMIT = 30
GAME_LOG_LIMIT = 30
TRENDING_LIMIT = 10
WORKER_INTERVAL = 900  # 15 minutos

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

    for stat in STATS:
        leaders = stat_data.get(stat)
        if not leaders:
            continue
        for sample in SAMPLES:
            try:
                trending = nba_service.compute_trending_from_data(leaders, stat, sample, TRENDING_LIMIT)
                if trending:
                    db.set_trending_cache(f"{stat}_{sample}_{TRENDING_LIMIT}", trending, ttl_minutes=360)
            except Exception as e:
                print(f"[Worker] Error trending {stat}_{sample}: {e}", flush=True)

    elapsed = time.time() - start
    print(f"[Worker] Refresh complete in {elapsed:.1f}s", flush=True)


def worker_loop():
    while True:
        try:
            refresh_all()
        except Exception as e:
            print(f"[Worker] Error in cycle: {e}", flush=True)
        time.sleep(WORKER_INTERVAL)
