"use client";

import React from 'react';

interface StatConfig {
  key: string;
  label: string;
  fullName: string;
}

const ALL_STATS: StatConfig[] = [
  { key: 'pts', label: 'PTS', fullName: 'Puntos' },
  { key: 'reb', label: 'REB', fullName: 'Rebotes' },
  { key: 'ast', label: 'AST', fullName: 'Asistencias' },
  { key: 'stl', label: 'STL', fullName: 'Robos' },
  { key: 'blk', label: 'BLK', fullName: 'Tapones' },
  { key: 'fg3m', label: '3PM', fullName: 'Triples' },
  { key: 'tov', label: 'TOV', fullName: 'Pérdidas' },
  { key: 'fgm', label: 'FGM', fullName: 'Tiros de campo' },
  { key: 'fga', label: 'FGA', fullName: 'Intentos de campo' },
  { key: 'ftm', label: 'FTM', fullName: 'Tiros libres' },
  { key: 'fta', label: 'FTA', fullName: 'Intentos de libre' },
  { key: 'oreb', label: 'OREB', fullName: 'Reb. ofensivos' },
  { key: 'dreb', label: 'DREB', fullName: 'Reb. defensivos' },
  { key: 'fg_pct', label: 'FG%', fullName: '% de campo' },
  { key: 'fg3_pct', label: '3P%', fullName: '% de triples' },
];

interface StatNavProps {
  activeStat: string;
  sample: number;
  onStatChange: (stat: string) => void;
  onSampleChange: (sample: number) => void;
  seasonType: string;
  onSeasonTypeChange: (type: string) => void;
}

export default function StatNav({ activeStat, sample, onStatChange, onSampleChange, seasonType, onSeasonTypeChange }: StatNavProps) {
  const primaryStats = ALL_STATS.slice(0, 7);
  const secondaryStats = ALL_STATS.slice(7);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
        {primaryStats.map((stat) => (
          <button
            key={stat.key}
            onClick={() => onStatChange(stat.key)}
            title={stat.fullName}
            className={`px-3.5 py-1.5 text-xs desktop:px-5 desktop:py-2.5 desktop:text-sm font-bold rounded-lg border transition-all duration-200 shrink-0 ${
              activeStat === stat.key
                ? 'bg-secondary text-foreground font-extrabold border-hit/40 shadow-[0_0_12px_rgba(34,197,94,0.12)]'
                : 'bg-card border-border/60 text-muted-foreground font-semibold hover:border-hit/30 hover:text-foreground'
            }`}
          >
            {stat.label}
          </button>
        ))}
        <div className="h-5 desktop:h-6 w-px bg-border mx-1 shrink-0" />
        {secondaryStats.map((stat) => (
          <button
            key={stat.key}
            onClick={() => onStatChange(stat.key)}
            title={stat.fullName}
            className={`px-2.5 py-1.5 text-[10px] desktop:px-3.5 desktop:py-2.5 desktop:text-xs font-bold rounded-lg border transition-all duration-200 shrink-0 ${
              activeStat === stat.key
                ? 'bg-secondary text-foreground font-extrabold border-hit/40 shadow-[0_0_12px_rgba(34,197,94,0.12)]'
                : 'bg-card border-border/60 text-muted-foreground font-semibold hover:border-hit/30 hover:text-foreground'
            }`}
          >
            {stat.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <span className="text-[10px] desktop:text-xs font-bold text-muted-foreground uppercase tracking-wider">Temporada:</span>
        <div className="flex bg-card border border-border/60 rounded-lg p-0.5 gap-0.5">
          {['all', 'regular', 'playoffs'].map((t) => (
            <button
              key={t}
              onClick={() => onSeasonTypeChange(t)}
              className={`px-3 py-1 text-[11px] desktop:px-3.5 desktop:py-1.5 desktop:text-xs font-bold rounded-md transition-all duration-200 ${
                seasonType === t
                  ? 'bg-secondary text-foreground font-extrabold border border-hit/30 shadow-[0_0_8px_rgba(34,197,94,0.08)]'
                  : 'text-muted-foreground font-semibold hover:text-foreground'
              }`}
            >
              {t === 'all' ? 'Todo' : t === 'regular' ? 'Regular' : 'Playoffs'}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-[10px] desktop:text-xs font-bold text-muted-foreground uppercase tracking-wider">Muestra:</span>
        <div className="flex bg-card border border-border/60 rounded-lg p-0.5 gap-0.5">
          {[5, 10].map((r) => (
            <button
              key={r}
              onClick={() => onSampleChange(r)}
            className={`px-3.5 py-1 text-[11px] desktop:px-4 desktop:py-2 desktop:text-xs font-bold rounded-md transition-all duration-200 ${
              sample === r
                ? 'bg-secondary text-foreground font-extrabold border border-hit/30 shadow-[0_0_8px_rgba(34,197,94,0.08)]'
                : 'text-muted-foreground font-semibold hover:text-foreground'
            }`}
            >
              U{r}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}