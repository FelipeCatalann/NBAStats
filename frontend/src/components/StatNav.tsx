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
    <div className="space-y-3">
      {/* Stat chips with smooth horizontal scroll on mobile */}
      <div className="relative">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none scroll-smooth -mx-4 px-4 sm:mx-0 sm:px-0">
          {primaryStats.map((stat) => (
            <button
              key={stat.key}
              onClick={() => onStatChange(stat.key)}
              title={stat.fullName}
              className={`px-3.5 py-2 sm:py-2 text-xs sm:text-sm font-bold rounded-xl border transition-all duration-200 shrink-0 select-none cursor-pointer active:scale-95 ${
                activeStat === stat.key
                  ? 'bg-hit text-white font-extrabold border-hit shadow-lg shadow-hit/25 ring-1 ring-hit/50'
                  : 'bg-card/70 border-border/70 text-muted-foreground font-semibold hover:border-hit/40 hover:text-foreground hover:bg-secondary/60'
              }`}
            >
              {stat.label}
            </button>
          ))}
          <div className="h-6 w-px bg-border/80 mx-1 shrink-0" />
          {secondaryStats.map((stat) => (
            <button
              key={stat.key}
              onClick={() => onStatChange(stat.key)}
              title={stat.fullName}
              className={`px-3.5 py-2 sm:py-2 text-xs sm:text-sm font-bold rounded-xl border transition-all duration-200 shrink-0 select-none cursor-pointer active:scale-95 ${
                activeStat === stat.key
                  ? 'bg-hit text-white font-extrabold border-hit shadow-lg shadow-hit/25 ring-1 ring-hit/50'
                  : 'bg-card/70 border-border/70 text-muted-foreground font-semibold hover:border-hit/40 hover:text-foreground hover:bg-secondary/60'
              }`}
            >
              {stat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sample Size Switcher */}
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Muestra:</span>
        <div className="inline-flex bg-card border border-border/80 rounded-xl p-1 gap-1">
          {[5, 10].map((r) => (
            <button
              key={r}
              onClick={() => onSampleChange(r)}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all duration-200 cursor-pointer active:scale-95 ${
                sample === r
                  ? 'bg-hit/20 text-hit border border-hit/40 font-extrabold shadow-sm'
                  : 'text-muted-foreground font-semibold hover:text-foreground hover:bg-secondary/50'
              }`}
            >
              Últimos {r}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}