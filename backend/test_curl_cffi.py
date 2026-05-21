import subprocess
import sys

print("Installing curl_cffi...")
subprocess.check_call([sys.executable, "-m", "pip", "install", "curl_cffi"])

print("Successfully installed curl_cffi!")

from curl_cffi import requests as cr
from nba_api.stats.library.http import NBAStatsHTTP
from nba_api.stats.endpoints import playergamelog
from nba_api.stats.static import players

# Configure a session that mimics a browser
session = cr.Session(impersonate="chrome120")
# Warm up by hitting the main site to acquire cookies
print("Warming up session by hitting stats.nba.com...")
try:
    res = session.get("https://stats.nba.com", timeout=15)
    print("Warm up response status code:", res.status_code)
except Exception as e:
    print("Warm up failed:", e)

# Inject this session into nba_api
NBAStatsHTTP.get_session = lambda self: session

active_players = players.get_active_players()
# Search LeBron
lebron = [p for p in active_players if 'LeBron' in p['full_name']][0]
print(f"Testing LeBron ({lebron['id']}) game log with curl_cffi impersonation...")

try:
    gamelog = playergamelog.PlayerGameLog(
        player_id=lebron['id'], 
        season='2025-26', 
        season_type_all_star='Regular Season',
        timeout=15
    )
    df = gamelog.get_data_frames()[0]
    print("Success! Number of games found:", len(df))
    if not df.empty:
        print(df[['GAME_DATE', 'MATCHUP', 'PTS']].head(3))
except Exception as e:
    print("Error with curl_cffi:", e)
