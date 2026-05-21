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
}

export default function StatNav({ activeStat, sample, onStatChange, onSampleChange }: StatNavProps) {
  const primaryStats = ALL_STATS.slice(0, 7);
  const secondaryStats = ALL_STATS.slice(7);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
        {primaryStats.map((stat) => (
          <button
            key={stat.key}
            onClick={() => onStatChange(stat.key)}
            title={stat.fullName}
            className={`px-4 py-2 text-sm font-bold rounded-lg border transition-all duration-200 shrink-0 ${
              activeStat === stat.key
                ? 'bg-secondary border-hit text-foreground shadow-[0_0_10px_rgba(34,197,94,0.3)]'
                : 'bg-card border-border text-muted-foreground hover:border-hit/50 hover:text-foreground'
            }`}
          >
            {stat.label}
          </button>
        ))}
        <div className="h-6 w-px bg-border mx-1" />
        {secondaryStats.map((stat) => (
          <button
            key={stat.key}
            onClick={() => onStatChange(stat.key)}
            title={stat.fullName}
            className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-all duration-200 shrink-0 ${
              activeStat === stat.key
                ? 'bg-secondary border-hit text-foreground shadow-[0_0_10px_rgba(34,197,94,0.3)]'
                : 'bg-card border-border text-muted-foreground hover:border-hit/50 hover:text-foreground'
            }`}
          >
            {stat.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Muestra:</span>
        <div className="flex bg-card border border-border rounded-lg p-0.5">
          {[5, 10].map((r) => (
            <button
              key={r}
              onClick={() => onSampleChange(r)}
              className={`px-4 py-1.5 text-xs font-bold rounded-md transition-colors ${
                sample === r
                  ? 'bg-secondary text-hit border border-hit/30'
                  : 'text-muted-foreground hover:text-foreground'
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
