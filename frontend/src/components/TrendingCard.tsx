"use client";

import React from 'react';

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
}

interface TrendingCardProps {
  player: TrendingPlayer;
  rank: number;
  statLabel: string;
  onSelect: (player: { id: number; name: string }) => void;
}

export default function TrendingCard({ player, rank, statLabel, onSelect }: TrendingCardProps) {
  const isHot = player.delta > 0;
  const hitColor = player.hit_rate >= 60 ? 'text-hit' : player.hit_rate >= 40 ? 'text-yellow-400' : 'text-miss';
  const barColor = player.hit_rate >= 60 ? 'bg-hit' : player.hit_rate >= 40 ? 'bg-yellow-400' : 'bg-miss';
  const label = player.direction === 'under' ? 'Unders' : 'Overs';

  return (
    <div
      onClick={() => onSelect({ id: player.player_id, name: player.name })}
      className="bg-card border border-border rounded-xl p-5 hover:border-hit/50 cursor-pointer transition-all duration-200 hover:shadow-[0_0_15px_rgba(34,197,94,0.1)] group"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground">#{rank}</span>
          <div>
            <h3 className="text-base font-black text-foreground group-hover:text-hit transition-colors">
              {player.name}
            </h3>
            <span className="text-xs text-muted-foreground font-semibold">{player.team}</span>
          </div>
        </div>
        <div className={`text-right ${isHot ? 'text-hit' : 'text-miss'}`}>
          <p className="text-xs text-muted-foreground">Δ</p>
          <p className="text-sm font-black">{isHot ? '+' : ''}{player.delta.toFixed(1)}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-3">
        <div className="bg-background rounded-lg p-2.5 text-center border border-border/50">
          <p className="text-[10px] text-muted-foreground uppercase font-semibold">Línea</p>
          <p className="text-lg font-black text-foreground">{player.season_avg.toFixed(1)}</p>
        </div>
        <div className="bg-background rounded-lg p-2.5 text-center border border-border/50">
          <p className="text-[10px] text-muted-foreground uppercase font-semibold">Promedio</p>
          <p className="text-lg font-black text-foreground">{player.recent_avg.toFixed(1)}</p>
        </div>
        <div className="bg-background rounded-lg p-2.5 text-center border border-border/50">
          <p className="text-[10px] text-muted-foreground uppercase font-semibold">{statLabel}</p>
          <p className={`text-lg font-black ${hitColor}`}>{player.hit_rate}%</p>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className={`h-full ${barColor} rounded-full transition-all duration-500`}
            style={{ width: `${player.hit_rate}%` }}
          />
        </div>
        <div className="flex justify-between text-xs">
          <span className={`font-semibold ${hitColor}`}>
            {player.hits}/{player.total_games} {label}
          </span>
          <span className="text-muted-foreground">
            vs {player.season_avg.toFixed(1)}
          </span>
        </div>
      </div>
    </div>
  );
}
