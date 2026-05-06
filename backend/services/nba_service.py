from nba_api.stats.static import players
from nba_api.stats.endpoints import playergamelog, leagueleaders
import time
import pandas as pd

def search_players(name: str):
    """Busca jugadores activos por nombre"""
    all_players = players.get_active_players()
    # Filtrar jugadores cuyo nombre coincida parcialmente
    matched = [p for p in all_players if name.lower() in p['full_name'].lower()]
    return matched[:10] # Retornar máximo 10 resultados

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

def get_player_last_10_games(player_id: int):
    """Obtiene los últimos 10 juegos de un jugador en la temporada actual (incluyendo Playoffs)"""
    try:
        gamelog_reg = playergamelog.PlayerGameLog(player_id=player_id, season='2025-26', season_type_all_star='Regular Season')
        df_reg = gamelog_reg.get_data_frames()[0]
        
        gamelog_po = playergamelog.PlayerGameLog(player_id=player_id, season='2025-26', season_type_all_star='Playoffs')
        df_po = gamelog_po.get_data_frames()[0]
        
        df = pd.concat([df_po, df_reg], ignore_index=True)
        
        if not df.empty:
            df['GAME_DATE_DT'] = pd.to_datetime(df['GAME_DATE'], format='mixed')
            df = df.sort_values(by='GAME_DATE_DT', ascending=False)
        
        # Tomar los últimos 10
        last_10 = df.head(10)
        
        games = []
        for index, row in last_10.iterrows():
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
                "pra": row['PTS'] + row['REB'] + row['AST']
            })
        return games
    except Exception as e:
        print(f"Error getting gamelog for {player_id}: {e}")
        return []

