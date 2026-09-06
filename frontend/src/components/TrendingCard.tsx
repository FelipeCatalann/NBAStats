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
      className="group relative bg-card/80 backdrop-blur-sm border border-border/80 rounded-2xl p-3.5 sm:p-4 desktop:p-5 hover:border-hit/60 cursor-pointer transition-all duration-200 hover:shadow-[0_0_24px_rgba(34,197,94,0.12)] active:scale-[0.98] overflow-hidden"
    >
      {/* Glow effect on hover */}
      <div className="absolute -inset-px rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" 
        style={{ boxShadow: player.hit_rate >= 60 ? 'inset 0 0 30px rgba(34,197,94,0.06)' : 'none' }}
      />

      <div className="relative flex items-center gap-2.5 sm:gap-3 desktop:gap-4">
        {/* Rank Badge */}
        {rank <= 3 ? (
          <div
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-sm sm:text-lg shrink-0 shadow-md border border-white/20 font-black"
            style={{
              background: rank === 1 
                ? 'linear-gradient(135deg, #F59E0B, #D97706)' 
                : rank === 2 
                ? 'linear-gradient(135deg, #9CA3AF, #4B5563)' 
                : 'linear-gradient(135deg, #D97706, #78350F)',
              color: '#FFFFFF'
            }}
          >
            {rank === 1 ? '1' : rank === 2 ? '2' : '3'}
          </div>
        ) : (
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-secondary/80 border border-border flex items-center justify-center text-xs font-black text-muted-foreground shrink-0">
            #{rank}
          </div>
        )}

        {/* Player Image */}
        <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl overflow-hidden bg-background shrink-0 border border-border/60 shadow-inner">
          <img
            src={`https://cdn.nba.com/headshots/nba/latest/260x190/${player.player_id}.png`}
            alt={player.name}
            className="w-full h-full object-cover object-top group-hover:scale-110 transition-transform duration-300"
            loading="lazy"
          />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <h3 className="text-xs sm:text-sm desktop:text-base font-black text-foreground group-hover:text-hit transition-colors truncate desktop:line-clamp-2 leading-tight">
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
        <div className="bg-background/80 rounded-xl p-2 text-center border border-border/40">
          <p className="text-[9px] text-muted-foreground uppercase font-bold">Línea</p>
          <p className="text-xs sm:text-sm font-black text-foreground">{player.season_avg.toFixed(1)}</p>
        </div>
        <div className="bg-background/80 rounded-xl p-2 text-center border border-border/40">
          <p className="text-[9px] text-muted-foreground uppercase font-bold">Promedio</p>
          <p className="text-xs sm:text-sm font-black text-foreground">{player.recent_avg.toFixed(1)}</p>
        </div>
        <div className="bg-background/80 rounded-xl p-2 text-center border border-border/40">
          <p className="text-[9px] text-muted-foreground uppercase font-bold">{statLabel}</p>
          <p className={`text-xs sm:text-sm font-black ${hitColor}`}>{player.hit_rate}%</p>
        </div>
      </div>

      {/* Hit Rate Bar */}
      <div className="mt-3">
        <div className="h-2 bg-muted/60 rounded-full overflow-hidden p-0.5">
          <div
            className={`h-full ${barColor} rounded-full transition-all duration-500 ease-out`}
            style={{ width: `${player.hit_rate}%` }}
          />
        </div>
        <div className="flex justify-between items-center mt-1.5 text-[10px] font-bold text-muted-foreground">
          <span>{player.hits}/{player.total_games} {label}</span>
          <span>vs {player.season_avg.toFixed(1)}</span>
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