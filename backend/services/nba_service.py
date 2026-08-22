import warnings
import threading
import math
from nba_api.stats.static import players as nba_players
from nba_api.stats.static import teams as nba_teams
from nba_api.stats.endpoints import playergamelog, leagueleaders
from concurrent.futures import ThreadPoolExecutor, as_completed
import time
import pandas as pd
from curl_cffi import requests as cr
from nba_api.stats.library.http import NBAStatsHTTP

warnings.filterwarnings("ignore", category=FutureWarning)

# Sesion thread-local para evitar bloqueos entre el worker y el servidor
_thread_local = threading.local()

def _get_session():
    if not hasattr(_thread_local, "session"):
        _thread_local.session = cr.Session(impersonate="chrome120")
        try:
            _thread_local.session.get("https://stats.nba.com", timeout=15)
        except Exception as e:
            print(f"Error warming up curl_cffi session: {e}")
    return _thread_local.session

# Inyectar la sesion thread-local en la biblioteca nba_api
NBAStatsHTTP.get_session = lambda self: _get_session()

def warmup_session():
    _get_session()


def search_players(name: str):
    """Busca jugadores activos por nombre"""
    all_players = nba_players.get_active_players()
    # Filtrar jugadores cuyo nombre coincida parcialmente
    matched = [p for p in all_players if name.lower() in p['full_name'].lower()]
    return matched[:10] # Retornar máximo 10 resultados


def get_all_players_pool(season_type='all'):
    """Obtiene pool de jugadores según tipo de temporada.
    Retorna lista de {player_id, name, team}."""
    if season_type == 'playoffs':
        return _get_playoff_players_pool()
    all_players = nba_players.get_active_players()
    return [{"player_id": p["id"], "name": p["full_name"], "team": ""} for p in all_players]


def _get_playoff_players_pool():
    """Pool de jugadores activos. El filtro 'está en playoffs' ocurre al revisar si tienen playoff game logs."""
    all_players = nba_players.get_active_players()
    return [{"player_id": p["id"], "name": p["full_name"], "team": ""} for p in all_players]


def _get_rs_avgs_fallback(player_ids, stat):
    """Obtiene season avgs de RS desde LeagueLeaders (fallback, sin Supabase)."""
    ll_stat = STAT_MAP.get(stat, 'PTS')
    is_pct = stat.endswith('_pct')
    try:
        leaders = leagueleaders.LeagueLeaders(season='2025-26', stat_category_abbreviation=ll_stat)
        df = leaders.get_data_frames()[0]
        result = {}
        for _, row in df.iterrows():
            pid = row['PLAYER_ID']
            if pid in player_ids:
                gp = row['GP']
                stat_total = row[ll_stat]
                season_avg = stat_total if is_pct else (stat_total / gp if gp > 0 else 0)
                result[pid] = {
                    "season_avg": season_avg,
                    "name": row['PLAYER'],
                    "team": row['TEAM'],
                }
        return result
    except Exception as e:
        print(f"Error fetching RS avgs fallback: {e}")
        return {}


def get_top_5_leaders():
    """Obtiene los 5 jugadores líderes en puntos de la temporada actual"""
    try:
        leaders = leagueleaders.LeagueLeaders(season='2025-26', stat_category_abbreviation='PTS')
        df = leaders.get_data_frames()[0]
        top_5 = df.head(5)
        
        results = []
        for index, row in top_5.iterrows():
            results.append({
                "player_id": row['PLAYER_ID'],
                "name": row['PLAYER'],
                "team": row['TEAM'],
                "pts": row['PTS'],
                "gp": row['GP'], # Games played
                "pts_per_game": round(row['PTS'] / row['GP'], 1) if row['GP'] > 0 else 0
            })
        return results
    except Exception as e:
        print(f"Error getting league leaders: {e}")
        return []

def get_player_recent_games(player_id: int, limit: int = 30, season_type: str = 'all'):
    """Obtiene los últimos N juegos de un jugador filtrado por tipo de temporada"""
    try:
        if season_type == 'all':
            gamelog_reg = playergamelog.PlayerGameLog(player_id=player_id, season='2025-26', season_type_all_star='Regular Season')
            df_reg = gamelog_reg.get_data_frames()[0]
            gamelog_po = playergamelog.PlayerGameLog(player_id=player_id, season='2025-26', season_type_all_star='Playoffs')
            df_po = gamelog_po.get_data_frames()[0]
            df = pd.concat([df_po, df_reg], ignore_index=True)
        elif season_type == 'playoffs':
            gamelog = playergamelog.PlayerGameLog(player_id=player_id, season='2025-26', season_type_all_star='Playoffs')
            df = gamelog.get_data_frames()[0]
        else:
            gamelog = playergamelog.PlayerGameLog(player_id=player_id, season='2025-26', season_type_all_star='Regular Season')
            df = gamelog.get_data_frames()[0]

        if df.empty:
            return []
        
        df['GAME_DATE_DT'] = pd.to_datetime(df['GAME_DATE'], format='mixed')
        df = df.sort_values(by='GAME_DATE_DT', ascending=False)
        
        recent_games = df.head(limit)

        games = []
        # Para 'all', trackear el tipo de cada juego según qué API lo trajo
        # (no podemos saberlo del DataFrame porque está mergeado)
        if season_type == 'all':
            # Refetch separado para trackear season_type
            reg_games = _fetch_games_for_type(player_id, 'regular', limit)
            po_games = _fetch_games_for_type(player_id, 'playoffs', limit)
            all_games = sorted(reg_games + po_games, key=lambda g: pd.to_datetime(g['game_date'], format='mixed'), reverse=True)
            return all_games[:limit]
        
        actual_type = 'Regular Season' if season_type == 'regular' else 'Playoffs'
        for index, row in recent_games.iterrows():
            games.append({
                "game_id": row['Game_ID'],
                "game_date": row['GAME_DATE'],
                "matchup": row['MATCHUP'],
                "wl": row['WL'],
                "min": row['MIN'],
                "pts": row['PTS'],
                "reb": row['REB'],
                "ast": row['AST'],
                "stl": row['STL'],
                "blk": row['BLK'],
                "tov": row['TOV'],
                "fgm": row.get('FGM', 0),
                "fga": row.get('FGA', 0),
                "fg_pct": row.get('FG_PCT', 0),
                "fg3m": row.get('FG3M', 0),
                "fg3a": row.get('FG3A', 0),
                "fg3_pct": row.get('FG3_PCT', 0),
                "ftm": row.get('FTM', 0),
                "fta": row.get('FTA', 0),
                "oreb": row.get('OREB', 0),
                "dreb": row.get('DREB', 0),
                "home": "vs." in row['MATCHUP'],
                "pra": row['PTS'] + row['REB'] + row['AST'],
                "season_type": actual_type,
            })
        return games
    except Exception as e:
        print(f"Error getting gamelog for {player_id}: {e}")
        return []


def _fetch_games_for_type(player_id, season_type, limit=30):
    """Helper para fetch de game logs con trackeo de season_type."""
    api_type = 'Regular Season' if season_type == 'regular' else 'Playoffs'
    try:
        gamelog = playergamelog.PlayerGameLog(player_id=player_id, season='2025-26', season_type_all_star=api_type)
        df = gamelog.get_data_frames()[0]
        if df.empty:
            return []
        df = df.sort_values(by='GAME_DATE', ascending=False)
        top = df.head(limit)
        games = []
        for _, row in top.iterrows():
            games.append({
                "game_id": row['Game_ID'],
                "game_date": row['GAME_DATE'],
                "matchup": row['MATCHUP'],
                "wl": row['WL'],
                "min": row['MIN'],
                "pts": row['PTS'],
                "reb": row['REB'],
                "ast": row['AST'],
                "stl": row['STL'],
                "blk": row['BLK'],
                "tov": row['TOV'],
                "fgm": row.get('FGM', 0),
                "fga": row.get('FGA', 0),
                "fg_pct": row.get('FG_PCT', 0),
                "fg3m": row.get('FG3M', 0),
                "fg3a": row.get('FG3A', 0),
                "fg3_pct": row.get('FG3_PCT', 0),
                "ftm": row.get('FTM', 0),
                "fta": row.get('FTA', 0),
                "oreb": row.get('OREB', 0),
                "dreb": row.get('DREB', 0),
                "home": "vs." in row['MATCHUP'],
                "pra": row['PTS'] + row['REB'] + row['AST'],
                "season_type": api_type,
            })
        return games
    except Exception as e:
        print(f"Error fetching {api_type} games for {player_id}: {e}")
        return []


STAT_MAP = {
    'pts': 'PTS', 'reb': 'REB', 'ast': 'AST', 'stl': 'STL',
    'blk': 'BLK', 'fg3m': 'FG3M', 'tov': 'TOV', 'fgm': 'FGM',
    'fga': 'FGA', 'ftm': 'FTM', 'fta': 'FTA', 'oreb': 'OREB',
    'dreb': 'DREB', 'fg_pct': 'FG_PCT', 'fg3_pct': 'FG3_PCT',
}

def get_prop_line(season_avg):
    """Convierte promedio de temporada en línea de apuesta estandarizada (múltiplo de 0.5).
    
    Simula cómo una casa de apuestas fijaría la línea OVER:
    - floor(avg) + 0.5, mínimo 0.5
    - Ej: 0.3 → 0.5, 0.7 → 0.5, 1.5 → 1.5, 2.17 → 2.5
    """
    if season_avg <= 0:
        return 0.5
    return max(0.5, math.floor(season_avg) + 0.5)

def get_trending_for_stat(stat='pts', sample=10, limit=10, season_type='all'):
    """NBA API fallback: evalua jugadores sin Supabase.
    Para regular/all usa LeagueLeaders top 50.
    Para playoffs usa CommonTeamRoster + playoff game logs."""
    ll_stat = STAT_MAP.get(stat, 'PTS')
    is_pct = stat.endswith('_pct')
    is_under = stat == 'tov'

    if season_type == 'playoffs':
        return _get_trending_playoffs_fallback(stat, sample, limit, is_pct, is_under)

    results = []
    try:
        leaders = leagueleaders.LeagueLeaders(season='2025-26', stat_category_abbreviation=ll_stat)
        df = leaders.get_data_frames()[0]
        top = df.head(50)
    except Exception as e:
        print(f"Error fetching league leaders for {ll_stat}: {e}")
        return []

    def process_player(row):
        try:
            player_id = row['PLAYER_ID']
            gp = row['GP']
            stat_total = row[ll_stat]
            season_avg = stat_total if is_pct else (stat_total / gp if gp > 0 else 0)

            games = get_player_recent_games(player_id, limit=sample, season_type=season_type)
            if len(games) < 3:
                return None

            try:
                from datetime import datetime
                latest_game = datetime.strptime(games[0]['game_date'], '%b %d, %Y')
                if (datetime.now() - latest_game).days > 14:
                    return None
            except Exception:
                pass

            total = len(games)
            recent_avg = round(sum(game.get(stat, 0) for game in games) / total, 1) if total > 0 else 0
            line = get_prop_line(recent_avg)

            hits = 0
            for game in games:
                game_val = game.get(stat, 0)
                if is_under:
                    if game_val < line:
                        hits += 1
                else:
                    if game_val > line:
                        hits += 1

            hit_rate = round((hits / total) * 100) if total > 0 else 0

            return {
                'player_id': player_id,
                'name': row['PLAYER'],
                'team': row['TEAM'],
                'season_avg': round(season_avg, 1),
                'line': line,
                'recent_avg': recent_avg,
                'hit_rate': hit_rate,
                'hits': hits,
                'total_games': total,
                'delta': round(recent_avg - season_avg, 1),
                'direction': 'under' if is_under else 'over',
            }
        except Exception as e:
            print(f"Error processing player {row.get('PLAYER_ID', '?')}: {e}")
            return None

    with ThreadPoolExecutor(max_workers=5) as executor:
        futures = [executor.submit(process_player, row) for _, row in top.iterrows()]
        for future in as_completed(futures):
            result = future.result()
            if result:
                results.append(result)

    results.sort(key=lambda x: x['hit_rate'], reverse=True)
    return results[:limit]


def _get_trending_playoffs_fallback(stat, sample, limit, is_pct, is_under):
    """Fallback de playoffs sin Supabase: CommonTeamRoster + playoff game logs."""
    pool = _get_playoff_players_pool()
    if not pool:
        return []

    player_ids = [p["player_id"] for p in pool]
    rs_avgs = _get_rs_avgs_fallback(set(player_ids), stat)
    if not rs_avgs:
        return []

    results = []

    def process_playoff_player(p):
        try:
            pid = p["player_id"]
            if pid not in rs_avgs:
                return None
            season_avg = rs_avgs[pid]["season_avg"]

            games = get_player_recent_games(pid, limit=sample, season_type='playoffs')
            if len(games) < 3:
                return None

            try:
                from datetime import datetime
                latest_game = datetime.strptime(games[0]['game_date'], '%b %d, %Y')
                if (datetime.now() - latest_game).days > 14:
                    return None
            except Exception:
                pass

            total = len(games)
            recent_avg = round(sum(game.get(stat, 0) for game in games) / total, 1) if total > 0 else 0
            line = get_prop_line(recent_avg)

            hits = 0
            for game in games:
                game_val = game.get(stat, 0)
                if is_under:
                    if game_val < line:
                        hits += 1
                else:
                    if game_val > line:
                        hits += 1

            hit_rate = round((hits / total) * 100) if total > 0 else 0

            return {
                'player_id': pid,
                'name': rs_avgs[pid]["name"],
                'team': p["team"],
                'season_avg': round(season_avg, 1),
                'line': line,
                'recent_avg': recent_avg,
                'hit_rate': hit_rate,
                'hits': hits,
                'total_games': total,
                'delta': round(recent_avg - season_avg, 1),
                'direction': 'under' if is_under else 'over',
            }
        except Exception as e:
            print(f"Error processing playoff player {p.get('name', '?')}: {e}")
            return None

    with ThreadPoolExecutor(max_workers=5) as executor:
        futures = [executor.submit(process_playoff_player, p) for p in pool]
        for future in as_completed(futures):
            result = future.result()
            if result:
                results.append(result)

    results.sort(key=lambda x: x['hit_rate'], reverse=True)
    return results[:limit]


def get_league_leaders_for_stat(stat='pts', limit=30):
    """Obtiene líderes de liga para una estadística (para el worker)"""
    ll_stat = STAT_MAP.get(stat, 'PTS')
    try:
        leaders = leagueleaders.LeagueLeaders(season='2025-26', stat_category_abbreviation=ll_stat)
        df = leaders.get_data_frames()[0]
        top = df.head(limit)

        results = []
        for _, row in top.iterrows():
            gp = row['GP']
            stat_total = row[ll_stat]
            is_pct = stat.endswith('_pct')
            season_avg = stat_total if is_pct else (stat_total / gp if gp > 0 else 0)

            results.append({
                "player_id": row['PLAYER_ID'],
                "name": row['PLAYER'],
                "team": row['TEAM'],
                "season_avg": round(season_avg, 1),
                "gp": gp,
                "stat_total": float(stat_total),
            })
        return results
    except Exception as e:
        print(f"Error fetching leaders for {ll_stat}: {e}")
        return []


def compute_trending_from_data(leaders, stat='pts', sample=10, limit=10, games_by_player=None):
    import database as db

    is_under = stat == 'tov'
    results = []

    for player in leaders:
        try:
            player_id = player["player_id"]
            season_avg = float(player["season_avg"] or 0)

            if games_by_player is not None:
                games = games_by_player.get(player_id, [])
            else:
                games = db.get_game_logs(player_id, limit=sample)
            if not games or len(games) < 3:
                continue

            total = len(games)
            recent_avg = round(sum(game.get(stat, 0) for game in games) / total, 1) if total > 0 else 0
            line = get_prop_line(recent_avg)

            hits = 0
            streak = 0
            streak_broken = False
            home_hits = 0
            home_total = 0
            away_hits = 0
            away_total = 0

            for game in games:
                game_val = game.get(stat, 0)
                if is_under:
                    hit = game_val < line
                else:
                    hit = game_val > line
                if hit:
                    hits += 1
                if not streak_broken:
                    if hit:
                        streak += 1
                    else:
                        streak_broken = True
                if game.get("home"):
                    home_total += 1
                    if hit:
                        home_hits += 1
                else:
                    away_total += 1
                    if hit:
                        away_hits += 1

            hit_rate = round((hits / total) * 100) if total > 0 else 0

            results.append({
                'player_id': player_id,
                'name': player["name"],
                'team': player.get("team", ""),
                'season_avg': round(season_avg, 1),
                'line': line,
                'recent_avg': recent_avg,
                'hit_rate': hit_rate,
                'hits': hits,
                'total_games': total,
                'delta': round(recent_avg - season_avg, 1),
                'direction': 'under' if is_under else 'over',
                'streak': streak,
                'home_hits': home_hits,
                'home_total': home_total,
                'away_hits': away_hits,
                'away_total': away_total,
                'last_game_date': games[0].get('game_date', ''),
            })
        except Exception as e:
            print(f"Error computing trending for {player.get('name', '?')}: {e}")
            continue

    results.sort(key=lambda x: x['hit_rate'], reverse=True)
    return results[:limit]

