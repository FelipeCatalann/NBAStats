"use client";

import React, { useState, useEffect } from 'react';
import PlayerSearch from "@/components/PlayerSearch";
import PlayerCard from "@/components/PlayerCard";
import StatChart from "@/components/StatChart";
import StatNav from "@/components/StatNav";
import TrendingGrid from "@/components/TrendingGrid";
import { Loader2 } from 'lucide-react';

export default function Home() {
  const [selectedPlayer, setSelectedPlayer] = useState<{id: number, name: string} | null>(null);
  const [playerStats, setPlayerStats] = useState<any[]>([]);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  
  const [statKey, setStatKey] = useState<string>('pts');
  const [line, setLine] = useState(20.5);
  const [range, setRange] = useState<number>(10);
  const [location, setLocation] = useState<'all' | 'home' | 'away'>('all');

  const [trendingStat, setTrendingStat] = useState<string>('pts');
  const [trendingSample, setTrendingSample] = useState<number>(10);

  useEffect(() => {
    if (!selectedPlayer) return;

    const fetchPlayerStats = async () => {
      setIsLoadingStats(true);
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
        const res = await fetch(`${apiUrl}/api/players/${selectedPlayer.id}/games?limit=30`);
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
    setRange(10);
    setLocation('all');
  }, [selectedPlayer]);

  const processedGames = playerStats.map(game => {
    const pts = Number(game.pts ?? 0);
    const reb = Number(game.reb ?? 0);
    const ast = Number(game.ast ?? 0);
    const stl = Number(game.stl ?? 0);
    const blk = Number(game.blk ?? 0);
    const fg3m = Number(game.fg3m ?? 0);
    const tov = Number(game.tov ?? 0);

    return {
      ...game,
      pts, reb, ast, stl, blk, fg3m, tov,
      pts_reb_ast: pts + reb + ast,
      pts_reb: pts + reb,
      pts_ast: pts + ast,
      reb_ast: reb + ast,
      stl_blk: stl + blk,
    };
  });

  const filteredGames = processedGames.filter(game => {
    if (location === 'home') return game.home === true;
    if (location === 'away') return game.home === false;
    return true;
  });

  const displayedGames = filteredGames.slice(0, range);

  const calculateSeasonAverages = () => {
    if (displayedGames.length === 0) return { avg: "0.0", avgNum: 0, hitRate: 0, hits: 0 };
    let totalStat = 0;
    let hits = 0;
    displayedGames.forEach(g => {
      const val = g[statKey] ?? 0;
      totalStat += val;
      if (val > line) hits++;
    });
    const avgNum = totalStat / displayedGames.length;
    return {
      avg: avgNum.toFixed(1),
      avgNum: avgNum,
      hitRate: Math.round((hits / displayedGames.length) * 100),
      hits: hits
    };
  };

  const statsAvg = calculateSeasonAverages();

  useEffect(() => {
    if (statsAvg.avgNum > 0) {
       setLine(Math.floor(statsAvg.avgNum) + 0.5);
    }
  }, [playerStats, statKey, range, location, statsAvg.avgNum]);

  const handleSelectPlayer = (player: {id: number, name: string}) => {
    setStatKey('pts');
    setSelectedPlayer(player);
  };

  const handleBackToTrending = () => {
    setSelectedPlayer(null);
    setPlayerStats([]);
  };

  return (
    <main className="min-h-screen p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-3xl font-black text-foreground">NBA Props <span className="text-hit">FeliWesttcp</span></h1>
          <p className="text-muted-foreground mt-1">Herramienta para analizar mis apuestas</p>
        </div>
        <PlayerSearch onSelectPlayer={handleSelectPlayer} />
      </header>

      {/* Trending View (when no player selected) */}
      {!selectedPlayer && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-foreground">Jugadores en Tendencia</h2>
            <span className="text-xs text-muted-foreground">
              Ordenado por hit rate • Últimos {trendingSample} partidos
            </span>
          </div>

          <StatNav
            activeStat={trendingStat}
            sample={trendingSample}
            onStatChange={setTrendingStat}
            onSampleChange={setTrendingSample}
          />

          <TrendingGrid
            stat={trendingStat}
            sample={trendingSample}
            onSelectPlayer={handleSelectPlayer}
          />
        </div>
      )}

      {/* Player Dashboard (when player selected) */}
      {selectedPlayer && (
        <div className="space-y-6">
          <button
            onClick={handleBackToTrending}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
          >
            ← Volver a tendencias
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column */}
            <div className="lg:col-span-1 space-y-6">
              <PlayerCard 
                name={selectedPlayer.name} 
                team="NBA" 
                position="Player" 
                imageUrl={`https://cdn.nba.com/headshots/nba/latest/1040x760/${selectedPlayer.id}.png`}
              />
              
              <div className="bg-card border border-border rounded-xl p-6 space-y-6">
                <div>
                  <h3 className="font-bold mb-4 text-foreground">Configuración de Apuesta</h3>
                  <div className="mb-4">
                    <label className="text-xs text-muted-foreground uppercase mb-1 block">Línea Objetivo ({statKey.replace(/_/g, '+').toUpperCase()})</label>
                    <input 
                      type="number" 
                      step="0.5"
                      value={line}
                      onChange={(e) => setLine(parseFloat(e.target.value) || 0)}
                      className="w-full bg-background border border-border rounded-lg p-2 text-foreground focus:outline-none focus:ring-2 focus:ring-hit"
                    />
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Estadísticas Individuales</h4>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: 'PTS', val: 'pts' },
                      { label: 'REB', val: 'reb' },
                      { label: 'AST', val: 'ast' },
                      { label: '3PM', val: 'fg3m' },
                      { label: 'STL', val: 'stl' },
                      { label: 'BLK', val: 'blk' },
                      { label: 'TOV', val: 'tov' },
                    ].map((opt) => (
                      <button 
                        key={opt.val}
                        onClick={() => setStatKey(opt.val)}
                        className={`px-3 py-2 text-xs rounded-lg border text-center transition-colors font-semibold ${statKey === opt.val ? 'bg-secondary border-hit text-foreground font-extrabold' : 'bg-background border-border hover:border-hit text-muted-foreground'}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Combos Combinados</h4>
                  <div className="space-y-2">
                    {[
                      { label: 'Puntos + Rebotes + Asistencias (PRA)', val: 'pts_reb_ast' },
                      { label: 'Puntos + Rebotes (PR)', val: 'pts_reb' },
                      { label: 'Puntos + Asistencias (PA)', val: 'pts_ast' },
                      { label: 'Rebotes + Asistencias (RA)', val: 'reb_ast' },
                      { label: 'Robos + Tapones (STL+BLK)', val: 'stl_blk' },
                    ].map((opt) => (
                      <button 
                        key={opt.val}
                        onClick={() => setStatKey(opt.val)}
                        className={`w-full text-left px-3 py-2 text-xs rounded-lg border transition-colors font-semibold ${statKey === opt.val ? 'bg-secondary border-hit text-foreground font-extrabold' : 'bg-background border-border hover:border-hit text-muted-foreground'}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="lg:col-span-2 space-y-6">
              {isLoadingStats ? (
                 <div className="h-64 flex items-center justify-center bg-card rounded-xl border border-border">
                    <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                 </div>
              ) : playerStats.length > 0 ? (
                <>
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-card border border-border rounded-xl p-4 shadow-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-muted-foreground uppercase">Filtro:</span>
                      <div className="flex bg-background border border-border rounded-lg p-0.5">
                        {(['all', 'home', 'away'] as const).map((loc) => (
                          <button
                            key={loc}
                            onClick={() => setLocation(loc)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${location === loc ? 'bg-secondary text-hit border border-hit/30' : 'text-muted-foreground hover:text-foreground'}`}
                          >
                            {loc === 'all' ? 'Todos' : loc === 'home' ? 'Casa' : 'Fuera'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-muted-foreground uppercase">Muestra:</span>
                      <div className="flex bg-background border border-border rounded-lg p-0.5">
                        {([5, 10, 20, 30] as const).map((r) => {
                          const totalAvailableForFilter = filteredGames.length;
                          const isDisabled = totalAvailableForFilter < r && r !== 5;
                          return (
                            <button
                              key={r}
                              onClick={() => setRange(r)}
                              disabled={isDisabled}
                              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${isDisabled ? 'opacity-30 cursor-not-allowed' : ''} ${range === r ? 'bg-secondary text-hit border border-hit/30' : 'text-muted-foreground hover:text-foreground'}`}
                            >
                              U{r}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <StatChart 
                    data={displayedGames} 
                    statKey={statKey} 
                    line={line} 
                    avg={statsAvg.avgNum} 
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
                        <p className="text-sm text-muted-foreground font-semibold">Promedio ({range === 30 ? 'Últimos ' + displayedGames.length : `Últimos ${displayedGames.length}`})</p>
                        <p className="text-3xl font-black mt-1 text-foreground">{statsAvg.avg}</p>
                    </div>
                    <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
                        <p className="text-sm text-muted-foreground font-semibold">Hit Rate (&gt;{line})</p>
                        <p className="text-3xl font-black text-hit mt-1">{statsAvg.hitRate}%</p>
                    </div>
                  </div>

                  {playerStats.length > 0 && (
                    <div className="bg-card border border-border rounded-xl p-6 mt-6">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold text-foreground">Último Partido</h3>
                        <span className="text-sm text-muted-foreground">{playerStats[0].game_date} • {playerStats[0].matchup} ({playerStats[0].wl})</span>
                      </div>
                      
                      <div className="grid grid-cols-4 md:grid-cols-8 gap-3">
                        <div className="text-center p-2.5 bg-background rounded-lg border border-border">
                          <p className="text-[10px] text-muted-foreground uppercase mb-1">Min</p>
                          <p className="text-lg font-bold">{Math.round(playerStats[0].min)}</p>
                        </div>
                        <div className="text-center p-2.5 bg-background rounded-lg border border-border">
                          <p className="text-[10px] text-muted-foreground uppercase mb-1">Pts</p>
                          <p className="text-lg font-bold">{playerStats[0].pts}</p>
                        </div>
                        <div className="text-center p-2.5 bg-background rounded-lg border border-border">
                          <p className="text-[10px] text-muted-foreground uppercase mb-1">Reb</p>
                          <p className="text-lg font-bold">{playerStats[0].reb}</p>
                        </div>
                        <div className="text-center p-2.5 bg-background rounded-lg border border-border">
                          <p className="text-[10px] text-muted-foreground uppercase mb-1">Ast</p>
                          <p className="text-lg font-bold">{playerStats[0].ast}</p>
                        </div>
                        <div className="text-center p-2.5 bg-background rounded-lg border border-border">
                          <p className="text-[10px] text-muted-foreground uppercase mb-1">3PM</p>
                          <p className="text-lg font-bold">{playerStats[0].fg3m ?? 0}</p>
                        </div>
                        <div className="text-center p-2.5 bg-background rounded-lg border border-border">
                          <p className="text-[10px] text-muted-foreground uppercase mb-1">Stl</p>
                          <p className="text-lg font-bold">{playerStats[0].stl}</p>
                        </div>
                        <div className="text-center p-2.5 bg-background rounded-lg border border-border">
                          <p className="text-[10px] text-muted-foreground uppercase mb-1">Blk</p>
                          <p className="text-lg font-bold">{playerStats[0].blk}</p>
                        </div>
                        <div className="text-center p-2.5 bg-background rounded-lg border border-border">
                          <p className="text-[10px] text-muted-foreground uppercase mb-1">Tov</p>
                          <p className="text-lg font-bold">{playerStats[0].tov ?? 0}</p>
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
        </div>
      )}
    </main>
  );
}
