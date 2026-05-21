import requests
from nba_api.stats.endpoints import playergamelog
from nba_api.stats.static import players

HEADERS = {
    'Host': 'stats.nba.com',
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/115.0',
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'en-US,en;q=0.5',
    'Accept-Encoding': 'gzip, deflate, br',
    'Connection': 'keep-alive',
    'Referer': 'https://www.nba.com/',
    'Origin': 'https://www.nba.com',
    'Sec-Fetch-Dest': 'empty',
    'Sec-Fetch-Mode': 'cors',
    'Sec-Fetch-Site': 'same-site',
}

active_players = players.get_active_players()
# Search LeBron
lebron = [p for p in active_players if 'LeBron' in p['full_name']][0]
print(f"Testing LeBron ({lebron['id']}) game log...")

try:
    gamelog = playergamelog.PlayerGameLog(
        player_id=lebron['id'], 
        season='2025-26', 
        season_type_all_star='Regular Season',
        headers=HEADERS,
        timeout=15
    )
    df = gamelog.get_data_frames()[0]
    print("Success! Number of games found:", len(df))
    if not df.empty:
        print(df[['GAME_DATE', 'MATCHUP', 'PTS']].head(3))
except Exception as e:
    print("Error:", e)
