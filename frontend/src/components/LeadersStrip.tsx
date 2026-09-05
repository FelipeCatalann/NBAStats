"use client";

import React, { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';

interface Leader {
  player_id: number;
  name: string;
  team: string;
  season_avg?: number;
  pts_per_game?: number;
  gp: number;
  stat_total?: number;
}

interface LeadersStripProps {
  stat: string;
  onSelectPlayer: (player: { id: number; name: string }) => void;
}

const STAT_LABELS: Record<string, string> = {
  pts: 'PTS', reb: 'REB', ast: 'AST', stl: 'STL', blk: 'BLK', fg3m: '3PM', tov: 'TOV',
  fgm: 'FGM', fga: 'FGA', ftm: 'FTM', fta: 'FTA', oreb: 'OREB', dreb: 'DREB',
  fg_pct: 'FG%', fg3_pct: '3P%',
};

export default function LeadersStrip({ stat, onSelectPlayer }: LeadersStripProps) {
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchLeaders = async () => {
      setIsLoading(true);
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
        const res = await fetch(`${apiUrl}/api/leaders?stat=${stat}`);
        if (res.ok) {
          const data = await res.json();
          setLeaders(data.leaders || []);
        }
      } catch (e) {
        console.error('Error fetching leaders', e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchLeaders();
  }, [stat]);

  if (isLoading) {
    return <div className="h-24 bg-card border border-border rounded-xl animate-pulse" />;
  }

  if (leaders.length === 0) return null;

  const statLabel = STAT_LABELS[stat] || stat.toUpperCase();

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <Trophy className="w-5 h-5 text-yellow-400" />
        <h2 className="text-lg font-bold text-foreground">Líderes de la liga</h2>
        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider bg-card border border-border rounded-lg px-2 py-1">
          Temporada 2025-26 · {statLabel}
        </span>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-none scroll-smooth -mx-4 px-4 sm:mx-0 sm:px-0">
        {leaders.map((l, i) => (
          <div
            key={l.player_id}
            onClick={() => onSelectPlayer({ id: l.player_id, name: l.name })}
            className="group shrink-0 w-44 sm:w-48 bg-card/80 backdrop-blur-sm border border-border/80 rounded-2xl p-3.5 hover:border-hit/60 cursor-pointer transition-all duration-200 active:scale-95 animate-in fade-in slide-in-from-bottom-2 duration-300 shadow-sm"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <div className="flex items-center gap-2.5">
              <span className={`text-base sm:text-lg font-black ${i === 0 ? 'text-yellow-400' : i === 1 ? 'text-gray-300' : i === 2 ? 'text-amber-600' : 'text-muted-foreground'}`}>
                #{i + 1}
              </span>
              <div className="w-10 h-10 rounded-xl overflow-hidden bg-background border border-border/60 shrink-0 shadow-inner">
                <img
                  src={`https://cdn.nba.com/headshots/nba/latest/260x190/${l.player_id}.png`}
                  alt={l.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                  loading="lazy"
                />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-black text-foreground group-hover:text-hit transition-colors truncate">{l.name}</p>
                <p className="text-[10px] text-muted-foreground font-semibold">{l.team}</p>
              </div>
            </div>
            <div className="flex items-end justify-between mt-3">
              <p className="text-xl sm:text-2xl font-black text-foreground">{(l.season_avg ?? l.pts_per_game ?? 0).toFixed(1)}</p>
              <p className="text-[10px] text-muted-foreground font-bold">{statLabel}/pj · {l.gp} PJ</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
