CREATE TABLE IF NOT EXISTS players (
  id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  team TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS game_logs (
  id SERIAL PRIMARY KEY,
  player_id INTEGER REFERENCES players(id),
  game_id TEXT NOT NULL,
  game_date TEXT,
  matchup TEXT,
  wl TEXT,
  min FLOAT DEFAULT 0,
  pts INTEGER DEFAULT 0,
  reb INTEGER DEFAULT 0,
  ast INTEGER DEFAULT 0,
  stl INTEGER DEFAULT 0,
  blk INTEGER DEFAULT 0,
  tov INTEGER DEFAULT 0,
  fgm INTEGER DEFAULT 0,
  fga INTEGER DEFAULT 0,
  fg_pct FLOAT DEFAULT 0,
  fg3m INTEGER DEFAULT 0,
  fg3a INTEGER DEFAULT 0,
  fg3_pct FLOAT DEFAULT 0,
  ftm INTEGER DEFAULT 0,
  fta INTEGER DEFAULT 0,
  oreb INTEGER DEFAULT 0,
  dreb INTEGER DEFAULT 0,
  home BOOLEAN DEFAULT false,
  season TEXT DEFAULT '2025-26',
  season_type TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(player_id, game_id)
);

CREATE INDEX IF NOT EXISTS idx_game_logs_player ON game_logs(player_id);
CREATE INDEX IF NOT EXISTS idx_game_logs_date ON game_logs(game_date DESC);

CREATE TABLE IF NOT EXISTS trending_cache (
  cache_key TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS league_leaders (
  stat TEXT NOT NULL,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (stat)
);
