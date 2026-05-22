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
  const hitLevel = player.hit_rate >= 60 ? 'high' : player.hit_rate >= 40 ? 'mid' : 'low';

  const hitColor = hitLevel === 'high' ? 'text-hit' : hitLevel === 'mid' ? 'text-yellow-400' : 'text-miss';
  const barColor = hitLevel === 'high' ? 'bg-hit' : hitLevel === 'mid' ? 'bg-yellow-400' : 'bg-miss';
  const barBg = hitLevel === 'high' ? 'bg-hit-dim/30' : hitLevel === 'mid' ? 'bg-yellow-400/20' : 'bg-miss-dim/30';
  const glowClass = hitLevel === 'high' ? 'glow-green' : hitLevel === 'mid' ? '' : 'glow-red';

  const rankBadge = rank <= 3
    ? rank === 1 ? 'bg-yellow-400 text-black' : rank === 2 ? 'bg-gray-300 text-gray-700' : 'bg-amber-600 text-white'
    : 'bg-muted text-muted-foreground';

  return (
    <div
      onClick={() => onSelect({ id: player.player_id, name: player.name })}
      className={`card-hover group ${glowClass}`}
    >
      {/* Top row: rank + name + delta */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className={`w-6 h-6 rounded-md text-[10px] font-black flex items-center justify-center shrink-0 ${rankBadge}`}>
            {rank}
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-black text-foreground truncate group-hover:text-hit transition-colors">
              {player.name}
            </h3>
            <span className="text-[10px] text-muted-foreground font-semibold">{player.team}</span>
          </div>
        </div>
        <div className={`text-right shrink-0 ${isHot ? 'text-hit' : 'text-miss'}`}>
          <p className="text-[10px] text-muted-foreground font-bold">Δ</p>
          <p className="text-xs font-black">{isHot ? '+' : ''}{player.delta.toFixed(1)}</p>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-3 gap-2 mb-3">
        <div className="bg-background rounded-lg p-2 text-center border border-border/40">
          <p className="text-[9px] text-muted-foreground uppercase font-bold">Media</p>
          <p className="text-base font-black text-foreground">{player.season_avg.toFixed(1)}</p>
        </div>
        <div className="bg-background rounded-lg p-2 text-center border border-border/40">
          <p className="text-[9px] text-muted-foreground uppercase font-bold">Reciente</p>
          <p className="text-base font-black text-foreground">{player.recent_avg.toFixed(1)}</p>
        </div>
        <div className="bg-background rounded-lg p-2 text-center border border-border/40">
          <p className="text-[9px] text-muted-foreground uppercase font-bold">{statLabel}</p>
          <p className={`text-base font-black ${hitColor}`}>{player.hit_rate}%</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className={`h-1.5 ${barBg} rounded-full overflow-hidden`}>
        <div
          className={`h-full ${barColor} rounded-full transition-all duration-500`}
          style={{ width: `${player.hit_rate}%` }}
        />
      </div>

      {/* Bottom info */}
      <div className="flex justify-between mt-1.5">
        <span className={`text-[10px] font-bold ${hitColor}`}>
          {player.hits}/{player.total_games} {player.direction === 'over' ? 'Overs' : 'Unders'}
        </span>
        <span className="text-[10px] text-muted-foreground font-medium">
          vs {player.season_avg.toFixed(1)}
        </span>
      </div>
    </div>
  );
}