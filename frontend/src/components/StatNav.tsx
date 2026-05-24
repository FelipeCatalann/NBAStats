"use client";

import React from 'react';
import { Flame, Shield, Send, Zap, Hand, Target, AlertTriangle } from 'lucide-react';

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

const STAT_ICONS: Record<string, React.ComponentType<any>> = {
  pts: Flame,
  reb: Shield,
  ast: Send,
  stl: Zap,
  blk: Hand,
  fg3m: Target,
  tov: AlertTriangle,
};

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
    <div className="space-y-4 bg-card/45 backdrop-blur-md p-4 rounded-2xl border border-border/80">
      {/* Primary & Secondary Stats */}
      <div className="flex flex-col gap-3">
        <div>
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest block mb-2">Categorías Principales</span>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {primaryStats.map((stat) => {
              const Icon = STAT_ICONS[stat.key];
              const isActive = activeStat === stat.key;
              return (
                <button
                  key={stat.key}
                  onClick={() => onStatChange(stat.key)}
                  title={stat.fullName}
                  className={`group flex items-center justify-center px-4 py-2.5 text-xs desktop:px-6 desktop:py-3.5 desktop:text-sm font-bold rounded-xl border transition-all duration-200 shrink-0 cursor-pointer active:scale-95 ${
                    isActive
                      ? 'bg-secondary text-hit border-hit/60 shadow-[0_0_15px_rgba(34,197,94,0.15)] font-black'
                      : 'bg-background/80 border-border text-muted-foreground hover:border-hit/40 hover:text-foreground hover:bg-secondary/30'
                  }`}
                >
                  {Icon && <Icon className={`w-3.5 h-3.5 mr-1.5 transition-transform duration-300 group-hover:scale-110 ${isActive ? 'text-hit' : 'text-muted-foreground'}`} />}
                  {stat.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-border/50 pt-2.5">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest block mb-2">Porcentajes y Otros</span>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {secondaryStats.map((stat) => {
              const isActive = activeStat === stat.key;
              return (
                <button
                  key={stat.key}
                  onClick={() => onStatChange(stat.key)}
                  title={stat.fullName}
                  className={`px-3.5 py-2 text-[10px] desktop:px-4.5 desktop:py-2.5 desktop:text-xs font-bold rounded-lg border transition-all duration-200 shrink-0 cursor-pointer active:scale-95 ${
                    isActive
                      ? 'bg-secondary text-hit border-hit/50 shadow-[0_0_12px_rgba(34,197,94,0.1)] font-black'
                      : 'bg-background/80 border-border text-muted-foreground hover:border-hit/30 hover:text-foreground hover:bg-secondary/20'
                  }`}
                >
                  {stat.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sample Selection */}
      <div className="flex items-center justify-between border-t border-border/50 pt-3">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">Muestra Reciente</span>
          <span className="text-[9px] text-muted-foreground font-medium">(últimos partidos evaluados para tendencia)</span>
        </div>
        <div className="flex bg-background border border-border rounded-xl p-1 gap-1">
          {[5, 10].map((r) => {
            const isActive = sample === r;
            return (
              <button
                key={r}
                onClick={() => onSampleChange(r)}
                className={`px-4.5 py-1.5 text-xs font-black rounded-lg transition-all duration-200 cursor-pointer active:scale-95 ${
                  isActive
                    ? 'bg-secondary text-hit border border-hit/30 shadow-[0_0_10px_rgba(34,197,94,0.12)]'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                U{r}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}