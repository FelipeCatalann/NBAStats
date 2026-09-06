"use client";

import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, ReferenceLine, Cell } from 'recharts';
import { X } from 'lucide-react';

interface GameStat {
  game_date: string;
  matchup: string;
  wl: string;
  [key: string]: any;
}

interface StatChartProps {
  data: GameStat[];
  statKey: string;
  line: number;
  avg?: number;
}

interface ChartItem {
  id: string;
  name: string;
  value: number;
  matchup: string;
  wl: string;
  isHit: boolean;
}

const STAT_LABEL_MAP: Record<string, string> = {
  pts: 'PTS', reb: 'REB', ast: 'AST', stl: 'STL', blk: 'BLK', fg3m: '3PM', tov: 'TOV',
  pts_reb_ast: 'P+R+A', pts_reb: 'P+R', pts_ast: 'P+A', reb_ast: 'R+A', stl_blk: 'STL+BLK',
};

export default function StatChart({ data, statKey, line, avg }: StatChartProps) {
  const [isDesktop, setIsDesktop] = useState(false);
  const [selectedGame, setSelectedGame] = useState<ChartItem | null>(null);

  useEffect(() => {
    const checkWidth = () => {
      setIsDesktop(window.innerWidth >= 1040);
    };
    checkWidth();
    window.addEventListener('resize', checkWidth);
    return () => window.removeEventListener('resize', checkWidth);
  }, []);

  useEffect(() => {
    setSelectedGame(null);
  }, [data, statKey, line]);

  const isUnderStat = statKey === 'tov';

  const chartData: ChartItem[] = [...data].reverse().map((game, index) => {
    const val = Number(game[statKey] ?? 0);
    const hit = isUnderStat ? val < line : val > line;
    return {
      id: `game-${index}`,
      name: game.game_date,
      value: val,
      matchup: game.matchup,
      wl: game.wl,
      isHit: hit,
    };
  });

  const hits = chartData.filter(d => d.isHit).length;
  const hitRate = Math.round((hits / chartData.length) * 100) || 0;

  const getBarSize = (count: number, desktop: boolean) => {
    if (count <= 5) return desktop ? 56 : 38;
    if (count <= 10) return desktop ? 44 : 26;
    if (count <= 15) return desktop ? 32 : 20;
    if (count <= 20) return desktop ? 24 : 16;
    return desktop ? 16 : 10;
  };

  const barSize = getBarSize(chartData.length, isDesktop);

  const handleBarClick = (entry: any) => {
    const item = (entry && entry.payload) ? entry.payload : entry;
    if (!item || !item.id) return;
    setSelectedGame(prev => prev?.id === item.id ? null : item);
  };

  return (
    <div className="w-full bg-card/90 backdrop-blur-md rounded-2xl border border-border/80 p-4 sm:p-5 shadow-lg shadow-black/10">
      <div className="flex justify-between items-start mb-3 sm:mb-4">
        <div>
          <h3 className="text-sm sm:text-base font-black text-foreground">
            {STAT_LABEL_MAP[statKey] || statKey.toUpperCase()} — Últimos {chartData.length} Juegos
          </h3>
          <p className="text-xs text-muted-foreground font-semibold mt-0.5">
            Línea de corte: <span className="text-yellow-400 font-black">{line}</span>
          </p>
        </div>
        <div className="text-right">
          <div className={`text-2xl sm:text-3xl font-black ${
            hitRate >= 60 ? 'text-hit' : hitRate >= 40 ? 'text-yellow-400' : 'text-miss'
          }`}>{hitRate}%</div>
          <div className="text-[10px] sm:text-xs text-muted-foreground font-bold">{hits}/{chartData.length} Overs</div>
        </div>
      </div>

      {selectedGame ? (
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 bg-muted/70 border border-border/80 px-3.5 py-2.5 rounded-xl animate-in fade-in zoom-in-95 duration-150">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-foreground bg-secondary px-2 py-0.5 rounded-md border border-border/60">
              {selectedGame.name}
            </span>
            <span className="font-bold text-foreground">
              {selectedGame.matchup} ({selectedGame.wl})
            </span>
            <span className="text-muted-foreground">•</span>
            <span className="text-muted-foreground font-medium">
              Línea: <strong className="text-foreground">{line}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className={`text-base font-black ${selectedGame.isHit ? 'text-hit' : 'text-miss'}`}>
              {selectedGame.value} {STAT_LABEL_MAP[statKey] || statKey.toUpperCase()}
            </span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              selectedGame.isHit ? 'bg-hit/15 text-hit' : 'bg-miss/15 text-miss'
            }`}>
              {selectedGame.isHit ? (isUnderStat ? 'UNDER' : 'OVER') : (isUnderStat ? 'OVER' : 'UNDER')}
            </span>
            <button
              type="button"
              onClick={() => setSelectedGame(null)}
              className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer outline-none focus:outline-none select-none"
              title="Cerrar detalle"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="mb-3.5 text-[11px] text-muted-foreground font-medium">
          Toca una barra para ver detalles del partido
        </div>
      )}
      
      <div className="h-64 sm:h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart 
            data={chartData} 
            barCategoryGap="4%" 
            margin={{ top: 12, right: 8, left: -24, bottom: 4 }}
          >
            <XAxis 
              dataKey="id"
              axisLine={false}
              tickLine={false}
              interval={0}
              tick={({ x, y, payload }: any) => {
                const item = chartData.find(d => d.id === payload.value);
                const val = item ? item.value : payload.value;
                const isSelected = selectedGame?.id === payload.value;
                const posX = Number(x);
                const posY = Number(y) + 12;
                return (
                  <text
                    x={posX}
                    y={posY}
                    textAnchor="middle"
                    fill={isSelected ? '#ffffff' : 'hsl(var(--foreground))'}
                    fontSize={isSelected ? 12 : 11}
                    fontWeight={isSelected ? 900 : 800}
                  >
                    {val}
                  </text>
                );
              }}
            />
            <YAxis 
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }}
            />
            <ReferenceLine 
              y={line} 
              stroke="#eab308" 
              strokeWidth={2.5} 
              strokeDasharray="6 3" 
              label={{ position: 'insideTopLeft', value: `Línea ${line}`, fill: '#eab308', fontSize: 9, fontWeight: 'bold' }} 
            />
            {avg !== undefined && (
              <ReferenceLine 
                y={avg} 
                stroke="rgba(255,255,255,0.25)" 
                strokeWidth={1.5} 
                strokeDasharray="3 3" 
                label={{ position: 'insideTopRight', value: `Prom ${avg.toFixed(1)}`, fill: 'rgba(255,255,255,0.4)', fontSize: 9 }} 
              />
            )}
            <Bar 
              dataKey="value" 
              radius={[5, 5, 0, 0]} 
              barSize={barSize}
              onClick={handleBarClick}
              className="cursor-pointer outline-none select-none"
            >
              {chartData.map((entry) => {
                const isSelected = selectedGame?.id === entry.id;
                return (
                  <Cell 
                    key={entry.id} 
                    fill={entry.isHit ? 'hsl(var(--hit-green))' : 'hsl(var(--miss-red))'} 
                    opacity={selectedGame ? (isSelected ? 1 : 0.35) : 1}
                    stroke="none"
                    strokeWidth={0}
                    className="cursor-pointer transition-opacity duration-150 outline-none select-none"
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}