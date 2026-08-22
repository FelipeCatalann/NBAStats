"use client";

import React, { useState, useEffect } from 'react';
import PlayerSearch from "@/components/PlayerSearch";
import PlayerCard from "@/components/PlayerCard";
import StatChart from "@/components/StatChart";
import StatNav from "@/components/StatNav";
import TrendingGrid from "@/components/TrendingGrid";
import MetaBar from "@/components/MetaBar";
import TopPicks from "@/components/TopPicks";
import LeadersStrip from "@/components/LeadersStrip";
import { Loader2, TrendingUp, ArrowLeft, BarChart3, Activity, Bell, Bookmark } from 'lucide-react';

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
    setStatKey(trendingStat);
    setSelectedPlayer(player);
  };

  const handleBackToTrending = () => {
    setSelectedPlayer(null);
    setPlayerStats([]);
  };

  return (
    <main className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-hit to-green-600 flex items-center justify-center shadow-lg shadow-hit/20">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-base font-black text-foreground leading-none">NBA Props <span className="text-hit">FeliWesttcp</span></h1>
            </div>
          </div>

          <div className="flex-1 max-w-md mx-auto">
            <PlayerSearch onSelectPlayer={handleSelectPlayer} />
          </div>

          <div className="flex items-center gap-1">
            <button className="relative w-9 h-9 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-all duration-200 group">
              <Bell className="w-5 h-5" />
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-miss rounded-full text-[8px] font-black text-white flex items-center justify-center">3</span>
            </button>
            <button className="w-9 h-9 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-all duration-200">
              <Bookmark className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 space-y-6">
        {/* Trending View */}
        {!selectedPlayer && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <MetaBar />

            <TopPicks
              stat={trendingStat}
              sample={trendingSample}
              onSelectPlayer={handleSelectPlayer}
            />

            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <TrendingUp className="w-6 h-6 text-hit" />
                <div>
                  <h2 className="text-xl font-bold text-foreground">Tendencias por estadística</h2>
                  <p className="text-xs text-muted-foreground">
                    Hit rate de overs/unders · Últimos {trendingSample} partidos · Toca un jugador para ver su gráfico
                  </p>
                </div>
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

            <LeadersStrip
              stat={trendingStat}
              onSelectPlayer={handleSelectPlayer}
            />
          </div>
        )}

        {/* Player Dashboard */}
        {selectedPlayer && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <button
              onClick={handleBackToTrending}
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors px-3 py-1.5 rounded-lg bg-card border border-border hover:border-hit/30 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Volver a tendencias
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column */}
              <div className="lg:col-span-1 space-y-5">
                <PlayerCard 
                  name={selectedPlayer.name} 
                  team="NBA" 
                  position="Player" 
                  imageUrl={`https://cdn.nba.com/headshots/nba/latest/1040x760/${selectedPlayer.id}.png`}
                />
                
                <div className="bg-card border border-border rounded-xl p-5 space-y-5">
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <Activity className="w-4 h-4 text-hit" />
                      <h3 className="font-bold text-foreground text-sm">Configuración de Apuesta</h3>
                    </div>
                    <div className="mb-4">
                      <label className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1.5 block font-semibold">
                        Línea Objetivo ({statKey.replace(/_/g, '+').toUpperCase()})
                      </label>
                      <input 
                        type="number" 
                        step="0.5"
                        value={line}
                        onChange={(e) => setLine(parseFloat(e.target.value) || 0)}
                        className="w-full bg-background border border-border rounded-lg p-2.5 text-foreground text-sm font-bold focus:outline-none focus:ring-2 focus:ring-hit focus:border-transparent transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <h4 className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2.5">Individuales</h4>
                    <div className="grid grid-cols-2 gap-1.5">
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
                          className={`px-2.5 py-2 text-[11px] rounded-lg border text-center transition-all font-bold cursor-pointer ${
                            statKey === opt.val 
                              ? 'bg-secondary text-foreground font-extrabold border-hit/50 shadow-[0_0_12px_rgba(34,197,94,0.15)]' 
                              : 'bg-background text-muted-foreground font-semibold border-border hover:border-hit/30 hover:text-foreground hover:bg-secondary/50'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2.5">Combos</h4>
                    <div className="space-y-1.5">
                      {[
                        { label: 'PRA', sub: 'Pts + Reb + Ast', val: 'pts_reb_ast' },
                        { label: 'PR', sub: 'Pts + Reb', val: 'pts_reb' },
                        { label: 'PA', sub: 'Pts + Ast', val: 'pts_ast' },
                        { label: 'RA', sub: 'Reb + Ast', val: 'reb_ast' },
                        { label: 'STL+BLK', sub: 'Robos + Tapones', val: 'stl_blk' },
                      ].map((opt) => (
                        <button 
                          key={opt.val}
                          onClick={() => setStatKey(opt.val)}
                          className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg border transition-all font-semibold cursor-pointer ${
                            statKey === opt.val 
                              ? 'bg-secondary text-foreground font-extrabold border-hit/50 shadow-[0_0_12px_rgba(34,197,94,0.15)]' 
                              : 'bg-background text-muted-foreground font-semibold border-border hover:border-hit/30 hover:text-foreground hover:bg-secondary/50'
                          }`}
                        >
                          <span>{opt.label}</span>
                          <span className="text-[10px] text-muted-foreground">{opt.sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column */}
              <div className="lg:col-span-2 space-y-5">
                {isLoadingStats ? (
                   <div className="h-64 flex items-center justify-center bg-card rounded-xl border border-border">
                      <Loader2 className="w-7 h-7 animate-spin text-muted-foreground" />
                   </div>
                ) : playerStats.length > 0 ? (
                  <>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-card border border-border rounded-xl p-4">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Filtro:</span>
                        <div className="flex bg-background border border-border rounded-lg p-0.5 gap-0.5">
                          {(['all', 'home', 'away'] as const).map((loc) => (
                            <button
                              key={loc}
                              onClick={() => setLocation(loc)}
                              className={`px-3 py-1.5 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                                location === loc 
                                  ? 'bg-secondary text-foreground border border-hit/30 shadow-[0_0_8px_rgba(34,197,94,0.1)]' 
                                  : 'text-muted-foreground hover:text-foreground'
                              }`}
                            >
                              {loc === 'all' ? 'Todos' : loc === 'home' ? 'Casa' : 'Fuera'}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Muestra:</span>
                        <div className="flex bg-background border border-border rounded-lg p-0.5 gap-0.5">
                          {([5, 10, 20, 30] as const).map((r) => {
                            const totalAvailableForFilter = filteredGames.length;
                            const isDisabled = totalAvailableForFilter < r && r !== 5;
                            return (
                              <button
                                key={r}
                                onClick={() => setRange(r)}
                                disabled={isDisabled}
                                className={`px-3 py-1.5 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                                  isDisabled ? 'opacity-30 cursor-not-allowed' : ''
                                } ${
                                  range === r 
                                    ? 'bg-secondary text-foreground border border-hit/30 shadow-[0_0_8px_rgba(34,197,94,0.1)]' 
                                    : 'text-muted-foreground hover:text-foreground'
                                }`}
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
                      <div className="bg-card border border-border rounded-xl p-5">
                        <div className="flex items-center gap-2 mb-1.5">
                          <BarChart3 className="w-4 h-4 text-muted-foreground" />
                          <p className="text-[11px] text-muted-foreground font-bold uppercase tracking-wider">
                            Promedio
                          </p>
                        </div>
                        <p className="text-3xl font-black text-foreground">{statsAvg.avg}</p>
                        <p className="text-[10px] text-muted-foreground mt-1">{range === 30 ? 'Últimos ' + displayedGames.length : `Últimos ${displayedGames.length}`}</p>
                      </div>
                      <div className="bg-card border border-border rounded-xl p-5">
                        <div className="flex items-center gap-2 mb-1.5">
                          <Activity className="w-4 h-4 text-hit" />
                          <p className="text-[11px] text-muted-foreground font-bold uppercase tracking-wider">Hit Rate (&gt;{line})</p>
                        </div>
                        <p className={`text-3xl font-black ${
                          statsAvg.hitRate >= 60 ? 'text-hit' : statsAvg.hitRate >= 40 ? 'text-yellow-400' : 'text-miss'
                        }`}>{statsAvg.hitRate}%</p>
                        <p className="text-[10px] text-muted-foreground mt-1">{statsAvg.hits} de {displayedGames.length} overs</p>
                      </div>
                    </div>

                    {playerStats.length > 0 && (
                      <div className="bg-card border border-border rounded-xl p-5">
                        <div className="flex justify-between items-center mb-4">
                          <div className="flex items-center gap-2">
                            <Activity className="w-4 h-4 text-muted-foreground" />
                            <h3 className="font-bold text-foreground text-sm">Último Partido</h3>
                          </div>
                          <span className="text-xs text-muted-foreground font-medium">
                            {playerStats[0].game_date} · {playerStats[0].matchup} ({playerStats[0].wl})
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
                          {[
                            { label: 'Min', val: Math.round(playerStats[0].min) },
                            { label: 'Pts', val: playerStats[0].pts },
                            { label: 'Reb', val: playerStats[0].reb },
                            { label: 'Ast', val: playerStats[0].ast },
                            { label: '3PM', val: playerStats[0].fg3m ?? 0 },
                            { label: 'Stl', val: playerStats[0].stl },
                            { label: 'Blk', val: playerStats[0].blk },
                            { label: 'Tov', val: playerStats[0].tov ?? 0 },
                          ].map((s) => (
                            <div key={s.label} className="text-center p-2.5 bg-background rounded-lg border border-border/50">
                              <p className="text-[10px] text-muted-foreground uppercase font-bold mb-0.5">{s.label}</p>
                              <p className="text-base font-black text-foreground">{s.val}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                   <div className="h-64 flex items-center justify-center bg-card rounded-xl border border-border text-muted-foreground">
                    <div className="text-center">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                      <p className="text-sm font-semibold">No se encontraron juegos recientes.</p>
                    </div>
                   </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}