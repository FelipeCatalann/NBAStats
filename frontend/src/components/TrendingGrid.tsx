"use client";

import React from 'react';
import TrendingCard from './TrendingCard';
import { Loader2, AlertCircle } from 'lucide-react';

interface TrendingPlayer {
  player_id: number;
  name: string;
  team: string;
  season_avg: number;
  recent_avg: number;
  hit_rate: number;
  hits: number;
  total_games: number;
  delta: number;
  direction: 'over' | 'under';
  game_results?: boolean[];
}

interface TrendingGridProps {
  players: TrendingPlayer[];
  isLoading: boolean;
  error: string | null;
  stat: string;
  onSelectPlayer: (player: { id: number; name: string }) => void;
}

const STAT_LABELS: Record<string, string> = {
  pts: 'PTS', reb: 'REB', ast: 'AST', stl: 'STL', blk: 'BLK', fg3m: '3PM', tov: 'TOV',
  fgm: 'FGM', fga: 'FGA', ftm: 'FTM', fta: 'FTA', oreb: 'OREB', dreb: 'DREB',
  fg_pct: 'FG%', fg3_pct: '3P%',
};

export default function TrendingGrid({ players, isLoading, error, stat, onSelectPlayer }: TrendingGridProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="bg-card/45 border border-border/80 rounded-2xl p-5 animate-pulse">
            <div className="flex items-start gap-4 mb-4">
              <div className="w-8 h-8 rounded-lg bg-muted" />
              <div className="w-16 h-16 rounded-xl bg-muted -ml-1" />
              <div className="flex-1 space-y-2.5">
                <div className="h-4 bg-muted rounded w-3/4" />
                <div className="h-2.5 bg-muted rounded w-1/2" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 mb-4">
              <div className="h-12 bg-muted rounded-xl" />
              <div className="h-12 bg-muted rounded-xl" />
              <div className="h-12 bg-muted rounded-xl" />
            </div>
            <div className="h-[1px] bg-border/40 w-full mb-3" />
            <div className="h-2.5 bg-muted rounded w-1/3 mb-2" />
            <div className="flex items-center gap-1.5">
              {Array.from({ length: 10 }).map((_, j) => (
                <div key={j} className="w-2.5 h-2.5 rounded-full bg-muted shrink-0" />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground bg-card/20 border border-border/50 rounded-2xl">
        <AlertCircle className="w-10 h-10 mb-4 text-miss" />
        <p className="text-lg font-bold text-foreground">{error}</p>
        <p className="text-sm mt-1 text-muted-foreground">Verifica la conexión del backend o recarga.</p>
      </div>
    );
  }

  if (players.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground bg-card/20 border border-border/50 rounded-2xl">
        <Loader2 className="w-10 h-10 animate-spin mb-4" />
        <p className="text-lg font-bold text-foreground">No hay datos disponibles</p>
        <p className="text-sm mt-1 text-muted-foreground">Intenta con otra estadística o muestra.</p>
      </div>
    );
  }

  const statLabel = STAT_LABELS[stat] || stat.toUpperCase();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {players.map((player, i) => (
        <div key={player.player_id} className="animate-in fade-in slide-in-from-bottom-2 duration-300" style={{ animationDelay: `${i * 30}ms` }}>
          <TrendingCard
            player={player}
            rank={i + 1}
            statLabel={statLabel}
            onSelect={onSelectPlayer}
          />
        </div>
      ))}
    </div>
  );
}