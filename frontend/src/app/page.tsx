"use client";

import React, { useState, useEffect } from 'react';
import PlayerSearch from "@/components/PlayerSearch";
import PlayerCard from "@/components/PlayerCard";
import StatChart from "@/components/StatChart";
import { Loader2 } from 'lucide-react';

export default function Home() {
  const [selectedPlayer, setSelectedPlayer] = useState<{id: number, name: string} | null>(null);
  const [playerStats, setPlayerStats] = useState<any[]>([]);
  const [leaders, setLeaders] = useState<any[]>([]);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [isLoadingLeaders, setIsLoadingLeaders] = useState(true);
  
  const [statKey, setStatKey] = useState<'pts' | 'reb' | 'ast'>('pts');
  const [line, setLine] = useState(20.5); // Default line, should ideally be dynamic or user-adjustable

  useEffect(() => {
    // Fetch Top 5 Leaders on mount
    const fetchLeaders = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
        console.log("Using API:", apiUrl);
        const apiKey = process.env.NEXT_PUBLIC_API_SECRET || '';
        const res = await fetch(`${apiUrl}/api/leaders`, {
          headers: { 'x-api-key': apiKey }
        });
        if (res.ok) {
          const data = await res.json();
          setLeaders(data.leaders);
        }
      } catch (e) {
        console.error("Error fetching leaders", e);
      } finally {
        setIsLoadingLeaders(false);
      }
    };
    fetchLeaders();
  }, []);

  useEffect(() => {
    if (!selectedPlayer) return;

    const fetchPlayerStats = async () => {
      setIsLoadingStats(true);
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
        const apiKey = process.env.NEXT_PUBLIC_API_SECRET || '';
        const res = await fetch(`${apiUrl}/api/players/${selectedPlayer.id}/last10`, {
          headers: { 'x-api-key': apiKey }
        });
        if (res.ok) {
          const data = await res.json();
          setPlayerStats(data.games);
        }
      } catch (e) {
        console.error("Error fetching player stats", e);
      } finally {
        setIsLoadingStats(false);
      }
    };
    fetchPlayerStats();
  }, [selectedPlayer]);

  const calculateSeasonAverages = () => {
    if (playerStats.length === 0) return { avg: "0.0", avgNum: 0, hitRate: 0 };
    let totalStat = 0;
    let hits = 0;
    playerStats.forEach(g => {
      totalStat += g[statKey];
      if (g[statKey] > line) hits++;
    });
    const avgNum = totalStat / playerStats.length;
    return {
      avg: avgNum.toFixed(1),
      avgNum: avgNum,
      hitRate: Math.round((hits / playerStats.length) * 100)
    };
  };

  const statsAvg = calculateSeasonAverages();

  useEffect(() => {
    // Cuando cambian las estadísticas o el statKey, ajustamos la línea automáticamente 
    // a algo cercano a su promedio para simular la casa de apuestas.
    if (statsAvg.avgNum > 0) {
       setLine(Math.floor(statsAvg.avgNum) + 0.5);
    }
  }, [playerStats, statKey]);

  return (
    <main className="min-h-screen p-8 max-w-6xl mx-auto space-y-8">
      {/* Header section */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-3xl font-black text-foreground">NBA Props <span className="text-hit">FeliWesttcp</span></h1>
          <p className="text-muted-foreground mt-1">Herramienta para analizar mis apuestas</p>
        </div>
        <PlayerSearch onSelectPlayer={setSelectedPlayer} />
      </header>

      {/* If no player is selected, show Top 5 Leaders */}
      {!selectedPlayer && (
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-foreground">Líderes de Puntuación (Temporada)</h2>
          {isLoadingLeaders ? (
            <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 animate-spin text-muted-foreground" /></div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {leaders.map((leader, i) => (
                <div 
                  key={leader.player_id} 
                  className="bg-card border border-border rounded-xl p-6 hover:border-hit cursor-pointer transition-colors"
                  onClick={() => setSelectedPlayer({id: leader.player_id, name: leader.name})}
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-bold text-muted-foreground">#{i + 1}</span>
                    <span className="text-sm font-bold text-muted-foreground">{leader.team}</span>
                  </div>
                  <h3 className="text-xl font-black text-foreground mb-4">{leader.name}</h3>
                  <div className="flex justify-between items-end">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase">PTS / Juego</p>
                      <p className="text-2xl font-black text-hit">{leader.pts_per_game}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground uppercase">Juegos</p>
                      <p className="text-lg font-bold">{leader.gp}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Content Dashboard for Selected Player */}
      {selectedPlayer && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column (Player Info & Filters) */}
          <div className="lg:col-span-1 space-y-6">
            <PlayerCard 
              name={selectedPlayer.name} 
              team="NBA" 
              position="Player" 
              imageUrl={`https://cdn.nba.com/headshots/nba/latest/1040x760/${selectedPlayer.id}.png`}
            />
            
            <div className="bg-card border border-border rounded-xl p-6">
              <h3 className="font-bold mb-4 text-foreground">Líneas de Apuesta</h3>
              
              {/* Input for custom line */}
              <div className="mb-4">
                <label className="text-xs text-muted-foreground uppercase mb-1 block">Modificar Línea ({statKey.toUpperCase()})</label>
                <input 
                  type="number" 
                  step="0.5"
                  value={line}
                  onChange={(e) => setLine(parseFloat(e.target.value))}
                  className="w-full bg-background border border-border rounded-lg p-2 text-foreground focus:outline-none focus:ring-2 focus:ring-hit"
                />
              </div>

              <div className="space-y-3">
                <button 
                  onClick={() => setStatKey('pts')}
                  className={`w-full text-left px-4 py-3 rounded-lg border transition-colors font-medium ${statKey === 'pts' ? 'bg-secondary border-hit text-foreground' : 'bg-background border-border hover:border-hit text-muted-foreground'}`}
                >
                  Puntos (PTS)
                </button>
                <button 
                  onClick={() => setStatKey('reb')}
                  className={`w-full text-left px-4 py-3 rounded-lg border transition-colors font-medium ${statKey === 'reb' ? 'bg-secondary border-hit text-foreground' : 'bg-background border-border hover:border-hit text-muted-foreground'}`}
                >
                  Rebotes (REB)
                </button>
                <button 
                  onClick={() => setStatKey('ast')}
                  className={`w-full text-left px-4 py-3 rounded-lg border transition-colors font-medium ${statKey === 'ast' ? 'bg-secondary border-hit text-foreground' : 'bg-background border-border hover:border-hit text-muted-foreground'}`}
                >
                  Asistencias (AST)
                </button>
              </div>

              <button 
                onClick={() => setSelectedPlayer(null)}
                className="w-full mt-6 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Volver a los líderes
              </button>
            </div>
          </div>

          {/* Right Column (Charts & Stats) */}
          <div className="lg:col-span-2 space-y-6">
            {isLoadingStats ? (
               <div className="h-64 flex items-center justify-center bg-card rounded-xl border border-border">
                  <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
               </div>
            ) : playerStats.length > 0 ? (
              <>
                <StatChart data={playerStats} statKey={statKey} line={line} avg={statsAvg.avgNum} />
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-card border border-border rounded-xl p-5">
                      <p className="text-sm text-muted-foreground">Promedio Últimos 10 ({statKey.toUpperCase()})</p>
                      <p className="text-3xl font-black mt-1">{statsAvg.avg}</p>
                  </div>
                  <div className="bg-card border border-border rounded-xl p-5">
                      <p className="text-sm text-muted-foreground">Hit Rate Últimos 10 (&gt;{line})</p>
                      <p className="text-3xl font-black text-hit mt-1">{statsAvg.hitRate}%</p>
                  </div>
                </div>

                {/* Last Game Box Score */}
                {playerStats.length > 0 && (
                  <div className="bg-card border border-border rounded-xl p-6 mt-6">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="font-bold text-foreground">Último Partido</h3>
                      <span className="text-sm text-muted-foreground">{playerStats[0].game_date} • {playerStats[0].matchup} ({playerStats[0].wl})</span>
                    </div>
                    
                    <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
                      <div className="text-center p-3 bg-background rounded-lg border border-border">
                        <p className="text-xs text-muted-foreground uppercase mb-1">Min</p>
                        <p className="text-xl font-bold">{Math.round(playerStats[0].min)}</p>
                      </div>
                      <div className="text-center p-3 bg-background rounded-lg border border-border">
                        <p className="text-xs text-muted-foreground uppercase mb-1">Pts</p>
                        <p className="text-xl font-bold">{playerStats[0].pts}</p>
                      </div>
                      <div className="text-center p-3 bg-background rounded-lg border border-border">
                        <p className="text-xs text-muted-foreground uppercase mb-1">Reb</p>
                        <p className="text-xl font-bold">{playerStats[0].reb}</p>
                      </div>
                      <div className="text-center p-3 bg-background rounded-lg border border-border">
                        <p className="text-xs text-muted-foreground uppercase mb-1">Ast</p>
                        <p className="text-xl font-bold">{playerStats[0].ast}</p>
                      </div>
                      <div className="text-center p-3 bg-background rounded-lg border border-border">
                        <p className="text-xs text-muted-foreground uppercase mb-1">Stl</p>
                        <p className="text-xl font-bold">{playerStats[0].stl}</p>
                      </div>
                      <div className="text-center p-3 bg-background rounded-lg border border-border">
                        <p className="text-xs text-muted-foreground uppercase mb-1">Blk</p>
                        <p className="text-xl font-bold">{playerStats[0].blk}</p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : (
               <div className="h-64 flex items-center justify-center bg-card rounded-xl border border-border text-muted-foreground">
                  No se encontraron juegos recientes.
               </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
