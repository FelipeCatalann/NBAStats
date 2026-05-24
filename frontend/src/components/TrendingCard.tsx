"use client";

import React from 'react';
import { ArrowUpRight, CheckCircle2, XCircle } from 'lucide-react';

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

interface TrendingCardProps {
  player: TrendingPlayer;
  rank: number;
  statLabel: string;
  onSelect: (player: { id: number; name: string }) => void;
}

const MEDAL_COLORS = ['#22c55e', '#a8a8a8', '#cd7f32']; // Usar verde para el 1er lugar

export default function TrendingCard({ player, rank, statLabel, onSelect }: TrendingCardProps) {
  const isHot = player.delta > 0;
  const hitColor = player.hit_rate >= 60 ? 'text-hit' : player.hit_rate >= 40 ? 'text-yellow-400' : 'text-miss';
  const barColor = player.hit_rate >= 60 ? 'bg-hit' : player.hit_rate >= 40 ? 'bg-yellow-400' : 'bg-miss';
  const label = player.direction === 'under' ? 'Unders' : 'Overs';

  return (
    <div
      onClick={() => onSelect({ id: player.player_id, name: player.name })}
      className="group relative bg-card/60 backdrop-blur-md border border-border/80 rounded-2xl p-5 hover:border-hit/50 cursor-pointer transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_25px_rgba(34,197,94,0.12)] overflow-hidden"
    >
      {/* Background radial gradient to give depth */}
      <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-hit/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

      {/* Glow corner line */}
      <div className="absolute top-0 right-0 w-24 h-[1px] bg-gradient-to-r from-transparent to-hit/40 opacity-0 group-hover:opacity-100 transition-all duration-300" />
      <div className="absolute top-0 right-0 h-24 w-[1px] bg-gradient-to-b from-hit/40 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300" />

      <div className="relative flex items-start gap-4">
        {/* Rank Badge */}
        {rank <= 3 ? (
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-black shrink-0 shadow-md border border-white/5"
            style={{
              background: rank === 1 
                ? 'linear-gradient(135deg, #22c55e, #15803d)' 
                : rank === 2 
                  ? 'linear-gradient(135deg, #4b5563, #374151)' 
                  : 'linear-gradient(135deg, #b45309, #78350f)',
              color: '#ffffff'
            }}
          >
            {rank}
          </div>
        ) : (
          <div className="w-8 h-8 rounded-lg bg-background border border-border flex items-center justify-center text-xs font-black text-muted-foreground shrink-0">
            {rank}
          </div>
        )}

        {/* Player Image with a custom background glow */}
        <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-background shrink-0 border border-border/70 -ml-1 transition-all duration-300 group-hover:border-hit/30">
          <img
            src={`https://cdn.nba.com/headshots/nba/latest/260x190/${player.player_id}.png`}
            alt={player.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        </div>

        {/* Name and Delta */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-1">
            <h3 className="text-sm font-black text-foreground group-hover:text-hit transition-colors truncate leading-tight">
              {player.name}
            </h3>
            <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 group-hover:text-hit transition-all shrink-0" />
          </div>
          <p className="text-[10px] text-muted-foreground font-semibold mt-0.5">{player.team}</p>
          
          <div className="flex items-center gap-2 mt-1.5">
            <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold ${
              isHot ? 'bg-hit/10 text-hit' : 'bg-miss/10 text-miss'
            }`}>
              {isHot ? '▲' : '▼'} {Math.abs(player.delta).toFixed(1)} vs Avg
            </span>
            <span className={`text-[10px] font-black ${hitColor}`}>
              {player.hit_rate}% Hits
            </span>
          </div>
        </div>
      </div>

      {/* Stats Quick Grid */}
      <div className="grid grid-cols-3 gap-2 mt-4">
        <div className="bg-background/80 rounded-xl p-2 text-center border border-border/40">
          <p className="text-[8px] text-muted-foreground uppercase tracking-wider font-extrabold">Línea</p>
          <p className="text-sm font-black text-foreground mt-0.5">{player.season_avg.toFixed(1)}</p>
        </div>
        <div className="bg-background/80 rounded-xl p-2 text-center border border-border/40">
          <p className="text-[8px] text-muted-foreground uppercase tracking-wider font-extrabold">Prom</p>
          <p className="text-sm font-black text-foreground mt-0.5">{player.recent_avg.toFixed(1)}</p>
        </div>
        <div className="bg-background/80 rounded-xl p-2 text-center border border-border/40">
          <p className="text-[8px] text-muted-foreground uppercase tracking-wider font-extrabold">{statLabel}</p>
          <p className={`text-sm font-black mt-0.5 ${hitColor}`}>{player.hit_rate}%</p>
        </div>
      </div>

      {/* Visual Game Log Log (Dots representing recent hits/misses) */}
      <div className="mt-4 border-t border-border/40 pt-3">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider">Últimos {player.total_games} Partidos</span>
          <span className="text-[10px] font-extrabold text-foreground">{player.hits}/{player.total_games} {label}</span>
        </div>
        
        {player.game_results && player.game_results.length > 0 ? (
          <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 scrollbar-none">
            {player.game_results.map((hit, idx) => (
              <div
                key={idx}
                title={hit ? "HIT (Superó la línea)" : "MISS (Bajo la línea)"}
                className={`w-2.5 h-2.5 rounded-full shrink-0 transition-transform hover:scale-125 ${
                  hit ? 'bg-hit shadow-[0_0_6px_rgba(34,197,94,0.4)]' : 'bg-miss shadow-[0_0_6px_rgba(239,68,68,0.4)]'
                }`}
              />
            ))}
          </div>
        ) : (
          /* Fallback static hit rate bar if game_results is not available */
          <div className="h-1.5 bg-background rounded-full overflow-hidden">
            <div
              className={`h-full ${barColor} rounded-full transition-all duration-500 ease-out`}
              style={{ width: `${player.hit_rate}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
}