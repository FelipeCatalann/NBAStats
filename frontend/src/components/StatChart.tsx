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
  pts_reb_ast: 'PRA', pts_reb: 'PR', pts_ast: 'PA', reb_ast: 'RA', stl_blk: 'STL+BLK',
};

export default function StatChart({ data, statKey, line, avg }: StatChartProps) {
  const [barSize, setBarSize] = useState(16);

  useEffect(() => {
    const checkWidth = () => {
      setBarSize(window.innerWidth >= 1024 ? 28 : 16);
    };
    checkWidth();
    window.addEventListener('resize', checkWidth);
    return () => window.removeEventListener('resize', checkWidth);
  }, []);

  const chartData = [...data].reverse().map(game => ({
    name: game.game_date,
    value: game[statKey] ?? 0,
    matchup: game.matchup,
    wl: game.wl,
  }));

  const hits = chartData.filter(d => d.value > line).length;
  const hitRate = Math.round((hits / chartData.length) * 100) || 0;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const isHit = payload[0].value > line;
      return (
        <div className="bg-card border border-border p-3.5 rounded-xl shadow-2xl shadow-black/20 backdrop-blur-xl min-w-[160px]">
          <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-wider mb-1">{label}</p>
          <p className="font-bold text-sm text-foreground mb-1.5">{payload[0].payload.matchup} ({payload[0].payload.wl})</p>
          <div className="flex items-center justify-between gap-4">
            <span className={`text-2xl font-black ${isHit ? 'text-hit' : 'text-miss'}`}>
              {payload[0].value}
            </span>
            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
              isHit ? 'bg-hit/10 text-hit' : 'bg-miss/10 text-miss'
            }`}>
              {isHit ? 'OVER' : 'UNDER'}
            </span>
          </div>
          <p className="text-[10px] text-muted-foreground mt-1.5 font-medium">Linea: {line}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full bg-card rounded-xl border border-border p-5">
      <div className="flex justify-between items-start mb-5">
        <div>
          <h3 className="text-sm font-black text-foreground">
            {STAT_LABEL_MAP[statKey] || statKey.toUpperCase()} — Ultimos {chartData.length} Juegos
          </h3>
          <p className="text-[11px] text-muted-foreground font-medium mt-0.5">
            Linea: {line}
          </p>
        </div>
        <div className="text-right">
          <div className={`text-3xl font-black ${
            hitRate >= 60 ? 'text-hit' : hitRate >= 40 ? 'text-yellow-400' : 'text-miss'
          }`}>{hitRate}%</div>
          <div className="text-[10px] text-muted-foreground font-semibold">{hits}/{chartData.length} Overs</div>
        </div>
      </div>
      
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <XAxis 
              dataKey="name" 
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }}
              tickFormatter={(value) => value.substring(5, 10)}
            />
            <YAxis 
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255, 255, 255, 0.03)' }} />
            <ReferenceLine 
              y={line} 
              stroke="#eab308" 
              strokeWidth={2.5} 
              strokeDasharray="6 3" 
              label={{ position: 'insideTopLeft', value: `Linea ${line}`, fill: '#eab308', fontSize: 9, fontWeight: 'bold' }} 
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
            <Bar dataKey="value" radius={[3, 3, 0, 0]} barSize={barSize}>
              {chartData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={entry.value > line ? 'hsl(var(--hit-green))' : 'hsl(var(--miss-red))'} 
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}