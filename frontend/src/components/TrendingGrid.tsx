"use client";

import React, { useEffect, useState } from 'react';
import TrendingCard from './TrendingCard';
import { Loader2 } from 'lucide-react';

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

interface TrendingGridProps {
  stat: string;
  sample: number;
  onSelectPlayer: (player: { id: number; name: string }) => void;
}

const STAT_LABELS: Record<string, string> = {
  pts: 'PTS',
  reb: 'REB',
  ast: 'AST',
  stl: 'STL',
  blk: 'BLK',
  fg3m: '3PM',
  tov: 'TOV',
  fgm: 'FGM',
  fga: 'FGA',
  ftm: 'FTM',
  fta: 'FTA',
  oreb: 'OREB',
  dreb: 'DREB',
  fg_pct: 'FG%',
  fg3_pct: '3P%',
};

export default function TrendingGrid({ stat, sample, onSelectPlayer }: TrendingGridProps) {
  const [players, setPlayers] = useState<TrendingPlayer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTrending = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
        const res = await fetch(`${apiUrl}/api/trending?stat=${stat}&sample=${sample}&limit=10`);
        if (res.ok) {
          const data = await res.json();
          setPlayers(data.trending);
        } else {
          setError('Error al cargar tendencias');
        }
      } catch (e) {
        setError('Error de conexión con el servidor');
      } finally {
        setIsLoading(false);
      }
    };

    fetchTrending();
  }, [stat, sample]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="bg-card border border-border rounded-xl p-5 animate-pulse">
            <div className="h-4 bg-muted rounded w-3/4 mb-4" />
            <div className="grid grid-cols-3 gap-3 mb-3">
              <div className="h-14 bg-muted rounded-lg" />
              <div className="h-14 bg-muted rounded-lg" />
              <div className="h-14 bg-muted rounded-lg" />
            </div>
            <div className="h-1.5 bg-muted rounded-full mb-2" />
            <div className="h-3 bg-muted rounded w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
        <Loader2 className="w-10 h-10 animate-spin mb-4" />
        <p className="text-lg font-semibold">{error}</p>
        <p className="text-sm mt-1">Reintentando...</p>
      </div>
    );
  }

  if (players.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
        <p className="text-lg font-semibold">No hay datos disponibles</p>
        <p className="text-sm mt-1">Intenta con otra estadística o muestra</p>
      </div>
    );
  }

  const statLabel = STAT_LABELS[stat] || stat.toUpperCase();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
      {players.map((player, i) => (
        <TrendingCard
          key={player.player_id}
          player={player}
          rank={i + 1}
          statLabel={statLabel}
          onSelect={onSelectPlayer}
        />
      ))}
    </div>
  );
}
