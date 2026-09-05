"use client";

import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, Cell } from 'recharts';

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

const STAT_LABEL_MAP: Record<string, string> = {
  pts: 'PTS', reb: 'REB', ast: 'AST', stl: 'STL', blk: 'BLK', fg3m: '3PM', tov: 'TOV',
  pts_reb_ast: 'P+R+A', pts_reb: 'P+R', pts_ast: 'P+A', reb_ast: 'R+A', stl_blk: 'STL+BLK',
};

export default function StatChart({ data, statKey, line, avg }: StatChartProps) {
  const [barSize, setBarSize] = useState(16);

  useEffect(() => {
    const checkWidth = () => {
      // Bar sizes más generosos y juntos
      setBarSize(window.innerWidth >= 1040 ? 36 : 22);
    };
    checkWidth();
    window.addEventListener('resize', checkWidth);
    return () => window.removeEventListener('resize', checkWidth);
  }, []);

  const chartData = [...data].reverse().map((game, index) => ({
    id: `game-${index}`,
    name: game.game_date,
    value: game[statKey] ?? 0,
    matchup: game.matchup,
    wl: game.wl,
  }));

  const isUnderStat = statKey === 'tov';
  const hits = chartData.filter(d => isUnderStat ? d.value < line : d.value > line).length;
  const hitRate = Math.round((hits / chartData.length) * 100) || 0;

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const isHit = isUnderStat ? payload[0].value < line : payload[0].value > line;
      const gameData = payload[0].payload;
      return (
        <div className="bg-card/95 border border-border/80 p-3.5 rounded-xl shadow-2xl shadow-black/30 backdrop-blur-xl min-w-[160px]">
          <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-wider mb-0.5">
            {gameData.name}
          </p>
          <p className="font-bold text-sm text-foreground mb-1.5">
            {gameData.matchup} ({gameData.wl})
          </p>
          <div className="flex items-center justify-between gap-4">
            <span className={`text-2xl font-black ${isHit ? 'text-hit' : 'text-miss'}`}>
              {payload[0].value}
            </span>
            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
              isHit ? 'bg-hit/10 text-hit' : 'bg-miss/10 text-miss'
            }`}>
              {isHit ? (isUnderStat ? 'UNDER' : 'OVER') : (isUnderStat ? 'OVER' : 'UNDER')}
            </span>
          </div>
          <p className="text-[10px] text-muted-foreground mt-1.5 font-medium">Línea: {line}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full bg-card/90 backdrop-blur-md rounded-2xl border border-border/80 p-4 sm:p-5 shadow-lg shadow-black/10">
      <div className="flex justify-between items-start mb-4 sm:mb-5">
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
      
      <div className="h-64 sm:h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart 
            data={chartData} 
            barCategoryGap="12%" 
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
                const posX = Number(x);
                const posY = Number(y) + 12;
                return (
                  <text
                    x={posX}
                    y={posY}
                    textAnchor="middle"
                    fill="hsl(var(--foreground))"
                    fontSize={11}
                    fontWeight={800}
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
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }} />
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
            <Bar dataKey="value" radius={[5, 5, 0, 0]} barSize={barSize}>
              {chartData.map((entry, index) => {
                const isHit = isUnderStat ? entry.value < line : entry.value > line;
                return (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={isHit ? 'hsl(var(--hit-green))' : 'hsl(var(--miss-red))'} 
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