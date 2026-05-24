import warnings
import threading
from nba_api.stats.static import players
from nba_api.stats.endpoints import playergamelog, leagueleaders, playoffpicture
from nba_api.stats.static import teams as nba_teams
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
    all_players = players.get_active_players()
    # Filtrar jugadores cuyo nombre coincida parcialmente
    matched = [p for p in all_players if name.lower() in p['full_name'].lower()]
    return matched[:10] # Retornar máximo 10 resultados

def get_active_playoff_team_abbreviations():
    """Devuelve un set de abreviaciones de equipos vivos en playoffs"""
    try:
        pp = playoffpicture.PlayoffPicture()
        dfs = pp.get_data_frames()
        team_map = {t['id']: t['abbreviation'] for t in nba_teams.get_teams()}
        active = set()
        for df_idx in [0, 1]:
            df = dfs[df_idx]
            for _, row in df.iterrows():
                high_id = row['HIGH_SEED_TEAM_ID']
                low_id = row['LOW_SEED_TEAM_ID']
                high_wins = row['HIGH_SEED_SERIES_W']
                high_losses = row['HIGH_SEED_SERIES_L']
                # High seed eliminado si perdio 4 juegos
                if high_losses < 4:
                    active.add(team_map.get(high_id))
                # Low seed eliminado si el high seed gano 4 juegos
                if high_wins < 4:
                    active.add(team_map.get(low_id))
        return active
    except Exception as e:
        print(f"Error getting playoff teams: {e}")
        return None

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
                "pra": row['PTS'] + row['REB'] + row['AST']
            })
        return games
    except Exception as e:
        print(f"Error getting gamelog for {player_id}: {e}")
        return []


STAT_MAP = {
    'pts': 'PTS', 'reb': 'REB', 'ast': 'AST', 'stl': 'STL',
    'blk': 'BLK', 'fg3m': 'FG3M', 'tov': 'TOV', 'fgm': 'FGM',
    'fga': 'FGA', 'ftm': 'FTM', 'fta': 'FTA', 'oreb': 'OREB',
    'dreb': 'DREB', 'fg_pct': 'FG_PCT', 'fg3_pct': 'FG3_PCT',
}

def get_trending_for_stat(stat='pts', sample=10, limit=10, season_type='all'):
    """Obtiene jugadores en tendencia (mejor hit rate) para una estadística"""
    ll_stat = STAT_MAP.get(stat, 'PTS')
    is_pct = stat.endswith('_pct')
    is_under = stat == 'tov'

    try:
        leaders = leagueleaders.LeagueLeaders(season='2025-26', stat_category_abbreviation=ll_stat)
        df = leaders.get_data_frames()[0]
        top = df.head(30)
    except Exception as e:
        print(f"Error fetching league leaders for {ll_stat}: {e}")
        return []

    results = []

    # Obtener equipos activos en playoffs una sola vez (si aplica)
    active_playoff_teams = None
    if season_type == 'playoffs':
        active_playoff_teams = get_active_playoff_team_abbreviations()

    def process_player(row):
        try:
            player_id = row['PLAYER_ID']
            gp = row['GP']
            stat_total = row[ll_stat]

            # Filtrar: solo jugadores de equipos activos en playoffs
            if active_playoff_teams is not None and row['TEAM'] not in active_playoff_teams:
                return None

            if is_pct:
                season_avg = stat_total
            else:
                season_avg = stat_total / gp if gp > 0 else 0

            games = get_player_recent_games(player_id, limit=sample, season_type=season_type)
            if len(games) < 3:
                return None

            # Recency filter: skip players whose most recent game is > 14 days old
            try:
                from datetime import datetime
                latest_game = datetime.strptime(games[0]['game_date'], '%b %d, %Y')
                if (datetime.now() - latest_game).days > 14:
                    return None
            except Exception:
                pass

            hits = 0
            total = len(games)

            for game in games:
                game_val = game.get(stat, 0)
                if is_under:
                    if game_val < season_avg:
                        hits += 1
                else:
                    if game_val > season_avg:
                        hits += 1

            hit_rate = round((hits / total) * 100) if total > 0 else 0
            recent_avg = round(sum(game.get(stat, 0) for game in games) / total, 1) if total > 0 else 0

            return {
                'player_id': player_id,
                'name': row['PLAYER'],
                'team': row['TEAM'],
                'season_avg': round(season_avg, 1),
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
            season_avg = player["season_avg"]

            if games_by_player is not None:
                games = games_by_player.get(player_id, [])
            else:
                games = db.get_game_logs(player_id, limit=sample)
            if not games or len(games) < 3:
                continue

            hits = 0
            total = len(games)

            for game in games:
                game_val = game.get(stat, 0)
                if is_under:
                    if game_val < season_avg:
                        hits += 1
                else:
                    if game_val > season_avg:
                        hits += 1

            hit_rate = round((hits / total) * 100) if total > 0 else 0
            recent_avg = round(sum(game.get(stat, 0) for game in games) / total, 1) if total > 0 else 0

            results.append({
                'player_id': player_id,
                'name': player["name"],
                'team': player.get("team", ""),
                'season_avg': round(season_avg, 1),
                'recent_avg': recent_avg,
                'hit_rate': hit_rate,
                'hits': hits,
                'total_games': total,
                'delta': round(recent_avg - season_avg, 1),
                'direction': 'under' if is_under else 'over',
            })
        except Exception as e:
            print(f"Error computing trending for {player.get('name', '?')}: {e}")
            continue

    results.sort(key=lambda x: x['hit_rate'], reverse=True)
    return results[:limit]

