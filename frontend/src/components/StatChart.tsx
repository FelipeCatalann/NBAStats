"use client";

import React from 'react';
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

export default function StatChart({ data, statKey, line, avg }: StatChartProps) {
  // Process data for the chart (reverse so chronological order is left to right)
  const chartData = [...data].reverse().map(game => ({
    name: game.game_date,
    value: game[statKey] ?? 0,
    matchup: game.matchup,
    wl: game.wl
  }));

  // Calculate hit rate
  const hits = chartData.filter(d => d.value > line).length;
  const hitRate = Math.round((hits / chartData.length) * 100) || 0;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const isHit = payload[0].value > line;
      return (
        <div className="bg-card border border-border p-3 rounded-lg shadow-xl">
          <p className="text-muted-foreground text-xs mb-1">{label}</p>
          <p className="font-bold text-sm mb-1">{payload[0].payload.matchup} ({payload[0].payload.wl})</p>
          <p className={`font-bold text-xl ${isHit ? 'text-hit' : 'text-miss'}`}>
            {payload[0].value} {statKey.toUpperCase()}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Línea: {line}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full bg-card rounded-xl border border-border p-6 shadow-sm">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="text-lg font-bold text-foreground capitalize">Últimos {chartData.length} Juegos</h3>
          <p className="text-sm text-muted-foreground">Línea de Apuesta: {line} {statKey.toUpperCase()}</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-black text-foreground">{hits}/{chartData.length}</div>
          <div className="text-sm font-semibold text-hit">{hitRate}% Hit Rate</div>
        </div>
      </div>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <XAxis 
              dataKey="name" 
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
              tickFormatter={(value) => value.substring(5, 10)} // Show only MM-DD
            />
            <YAxis 
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }} />
            <ReferenceLine y={line} stroke="#eab308" strokeWidth={2} strokeDasharray="4 4" label={{ position: 'insideTopLeft', value: `Línea: ${line}`, fill: '#eab308', fontSize: 10 }} />
            {avg !== undefined && (
              <ReferenceLine 
                y={avg} 
                stroke="rgba(255, 255, 255, 0.4)" 
                strokeWidth={1.5} 
                strokeDasharray="3 3" 
                label={{ position: 'insideTopRight', value: `Prom: ${avg.toFixed(1)}`, fill: 'rgba(255, 255, 255, 0.6)', fontSize: 10 }} 
              />
            )}
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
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
