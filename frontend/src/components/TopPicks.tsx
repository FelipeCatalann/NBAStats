"use client";

import React, { useEffect, useState } from 'react';
import { Flame, ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface Pick {
  player_id: number;
  name: string;
  team: string;
  season_avg: number;
  recent_avg: number;
  line: number;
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

interface TopPicksProps {
  stat: string;
  sample: number;
  onSelectPlayer: (player: { id: number; name: string }) => void;
}

const STAT_LABELS: Record<string, string> = {
  pts: 'PTS', reb: 'REB', ast: 'AST', stl: 'STL', blk: 'BLK', fg3m: '3PM', tov: 'TOV',
  fgm: 'FGM', fga: 'FGA', ftm: 'FTM', fta: 'FTA', oreb: 'OREB', dreb: 'DREB',
  fg_pct: 'FG%', fg3_pct: '3P%',
};

export default function TopPicks({ stat, sample, onSelectPlayer }: TopPicksProps) {
  const [picks, setPicks] = useState<Pick[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchPicks = async () => {
      setIsLoading(true);
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
        const res = await fetch(`${apiUrl}/api/trending?stat=${stat}&sample=${sample}&limit=3&season_type=all`);
        if (res.ok) {
          const data = await res.json();
          setPicks(data.trending || []);
        }
      } catch (e) {
        console.error('Error fetching top picks', e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchPicks();
  }, [stat, sample]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-44 bg-card border border-border rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (picks.length === 0) return null;

  const statLabel = STAT_LABELS[stat] || stat.toUpperCase();

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <Flame className="w-5 h-5 text-hit" />
        <h2 className="text-lg font-bold text-foreground">Mejores apuestas ahora</h2>
        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider bg-card border border-border rounded-lg px-2 py-1">
          Últimos {sample} partidos
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {picks.map((p, i) => {
          const isOver = p.direction === 'over';
          const hitColor = p.hit_rate >= 60 ? 'text-hit' : p.hit_rate >= 40 ? 'text-yellow-400' : 'text-miss';
          return (
            <div
              key={p.player_id}
              onClick={() => onSelectPlayer({ id: p.player_id, name: p.name })}
              className="group relative bg-card/80 backdrop-blur-sm border border-border/80 rounded-2xl p-4 sm:p-5 hover:border-hit/60 cursor-pointer transition-all duration-200 hover:shadow-[0_0_24px_rgba(34,197,94,0.14)] active:scale-[0.98] overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden bg-background border border-border/60 shrink-0 shadow-inner">
                  <img
                    src={`https://cdn.nba.com/headshots/nba/latest/260x190/${p.player_id}.png`}
                    alt={p.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    loading="lazy"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm sm:text-base font-black text-foreground group-hover:text-hit transition-colors truncate">{p.name}</h3>
                  <p className="text-[11px] text-muted-foreground font-semibold">{p.team}</p>
                  {(p.streak ?? 0) >= 2 && (
                    <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-black text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded-md border border-orange-500/20">
                      <Flame className="w-3 h-3" />
                      {p.streak} seguidos
                    </span>
                  )}
                </div>
                <div className="text-right">
                  <p className={`text-2xl sm:text-3xl font-black ${hitColor}`}>{p.hit_rate}%</p>
                  <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider">Hit Rate</p>
                </div>
              </div>

              <div className={`mt-3.5 rounded-xl px-3.5 py-2.5 border flex items-center justify-between ${
                isOver ? 'bg-hit/10 border-hit/30' : 'bg-miss/10 border-miss/30'
              }`}>
                <span className={`flex items-center gap-1.5 text-sm font-black ${isOver ? 'text-hit' : 'text-miss'}`}>
                  {isOver ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                  {isOver ? 'OVER' : 'UNDER'} {(p.line ?? p.season_avg).toFixed(1)} {statLabel}
                </span>
                <span className="text-[11px] font-bold text-muted-foreground">
                  {p.hits}/{p.total_games} hits
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 mt-2.5 text-center">
                <div className="bg-background/80 rounded-xl p-2 border border-border/40">
                  <p className="text-[9px] text-muted-foreground uppercase font-bold">Promedio</p>
                  <p className="text-xs sm:text-sm font-black text-foreground">{p.recent_avg.toFixed(1)}</p>
                </div>
                <div className="bg-background/80 rounded-xl p-2 border border-border/40">
                  <p className="text-[9px] text-muted-foreground uppercase font-bold">Casa</p>
                  <p className="text-xs sm:text-sm font-black text-foreground">{p.home_hits ?? 0}/{p.home_total ?? 0}</p>
                </div>
                <div className="bg-background/80 rounded-xl p-2 border border-border/40">
                  <p className="text-[9px] text-muted-foreground uppercase font-bold">Fuera</p>
                  <p className="text-xs sm:text-sm font-black text-foreground">{p.away_hits ?? 0}/{p.away_total ?? 0}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
