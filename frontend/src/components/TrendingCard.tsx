"use client";

import React from 'react';
import { Flame } from 'lucide-react';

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
  streak?: number;
  home_hits?: number;
  home_total?: number;
  away_hits?: number;
  away_total?: number;
  last_game_date?: string;
}

interface TrendingCardProps {
  player: TrendingPlayer;
  rank: number;
  statLabel: string;
  onSelect: (player: { id: number; name: string }) => void;
}

const MEDAL_COLORS = ['#FFD700', '#C0C0C0', '#CD7F32'];

export default function TrendingCard({ player, rank, statLabel, onSelect }: TrendingCardProps) {
  const isHot = player.delta > 0;
  const hitColor = player.hit_rate >= 60 ? 'text-hit' : player.hit_rate >= 40 ? 'text-yellow-400' : 'text-miss';
  const barColor = player.hit_rate >= 60 ? 'bg-hit' : player.hit_rate >= 40 ? 'bg-yellow-400' : 'bg-miss';
  const label = player.direction === 'under' ? 'Unders' : 'Overs';

  return (
    <div
      onClick={() => onSelect({ id: player.player_id, name: player.name })}
      className="group relative bg-card border border-border rounded-xl p-4 desktop:p-5 hover:border-hit/50 cursor-pointer transition-all duration-200 hover:shadow-[0_0_20px_rgba(34,197,94,0.08)] overflow-hidden"
    >
      {/* Glow effect on hover */}
      <div className="absolute -inset-px rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" 
        style={{ boxShadow: player.hit_rate >= 60 ? 'inset 0 0 30px rgba(34,197,94,0.04)' : 'none' }}
      />

      <div className="relative flex items-start gap-3 desktop:gap-4">
        {/* Rank Badge */}
        {rank <= 3 ? (
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-xl shrink-0 shadow-lg"
            style={{
              background: `linear-gradient(135deg, ${MEDAL_COLORS[rank - 1]}, ${rank === 1 ? '#B8860B' : rank === 2 ? '#A8A8A8' : '#8B6914'})`,
              color: rank === 1 ? '#5C3A00' : rank === 2 ? '#4A4A4A' : '#3D2B00'
            }}
          >
            {rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'}
          </div>
        ) : (
          <div className="w-10 h-10 rounded-full bg-background border border-border flex items-center justify-center text-xs font-black text-muted-foreground shrink-0">
            #{rank}
          </div>
        )}

        {/* Player Image */}
        <div className="w-14 h-14 rounded-xl overflow-hidden bg-background shrink-0 border border-border/50 -ml-1">
          <img
            src={`https://cdn.nba.com/headshots/nba/latest/260x190/${player.player_id}.png`}
            alt={player.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <h3 className="text-sm desktop:text-base font-black text-foreground group-hover:text-hit transition-colors truncate desktop:line-clamp-2 leading-tight">
            {player.name}
          </h3>
          <p className="text-[10px] text-muted-foreground font-semibold">{player.team}</p>
          <div className="flex items-center gap-2 mt-0.5">
            <span className={`text-[10px] font-bold ${isHot ? 'text-hit' : 'text-miss'}`}>
              {isHot ? '▲' : '▼'} {player.delta.toFixed(1)}
            </span>
            <span className={`text-[10px] font-bold ${hitColor}`}>
              {player.hit_rate}%
            </span>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-1.5 mt-3">
        <div className="bg-background rounded-lg p-2 text-center border border-border/30">
          <p className="text-[8px] text-muted-foreground uppercase font-bold">Linea</p>
          <p className="text-sm font-black text-foreground">{player.season_avg.toFixed(1)}</p>
        </div>
        <div className="bg-background rounded-lg p-2 text-center border border-border/30">
          <p className="text-[8px] text-muted-foreground uppercase font-bold">Prom</p>
          <p className="text-sm font-black text-foreground">{player.recent_avg.toFixed(1)}</p>
        </div>
        <div className="bg-background rounded-lg p-2 text-center border border-border/30">
          <p className="text-[8px] text-muted-foreground uppercase font-bold">{statLabel}</p>
          <p className={`text-sm font-black ${hitColor}`}>{player.hit_rate}%</p>
        </div>
      </div>

      {/* Hit Rate Bar */}
      <div className="mt-2.5">
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className={`h-full ${barColor} rounded-full transition-all duration-500 ease-out`}
            style={{ width: `${player.hit_rate}%` }}
          />
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-[9px] font-bold text-muted-foreground">{player.hits}/{player.total_games} {label}</span>
          <span className="text-[9px] text-muted-foreground">vs {player.season_avg.toFixed(1)}</span>
        </div>
      </div>

      {(player.streak !== undefined || player.last_game_date) && (
        <div className="flex items-center justify-between mt-2.5 pt-2.5 border-t border-border/40">
          <span className="flex items-center gap-1 text-[9px] font-bold text-muted-foreground">
            {player.streak !== undefined && player.streak >= 2 ? (
              <span className="flex items-center gap-1 text-orange-400 font-black">
                <Flame className="w-3 h-3" />
                {player.streak} seguidos
              </span>
            ) : (
              <>Casa {player.home_hits ?? 0}/{player.home_total ?? 0} · Fuera {player.away_hits ?? 0}/{player.away_total ?? 0}</>
            )}
          </span>
          {player.last_game_date && (
            <span className="text-[9px] text-muted-foreground font-semibold">Último: {player.last_game_date}</span>
          )}
        </div>
      )}
    </div>
  );
}