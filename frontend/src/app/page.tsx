"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import PlayerSearch from "@/components/PlayerSearch";
import PlayerCard from "@/components/PlayerCard";
import StatChart from "@/components/StatChart";
import StatNav from "@/components/StatNav";
import TrendingGrid from "@/components/TrendingGrid";
import MetaBar from "@/components/MetaBar";
import TopPicks from "@/components/TopPicks";
import LeadersStrip from "@/components/LeadersStrip";
import UserMenu from "@/components/UserMenu";
import SavedPlayersModal from "@/components/SavedPlayersModal";
import { useAuth } from "@/context/AuthContext";
import { Loader2, TrendingUp, ArrowLeft, BarChart3, Activity, Plus, Minus, ChevronRight, AlertCircle, RefreshCcw } from 'lucide-react';

export default function Home() {
  const { isPlayerSaved, toggleSavePlayer } = useAuth();
  const [selectedPlayer, setSelectedPlayer] = useState<{id: number, name: string} | null>(null);
  const [playerStats, setPlayerStats] = useState<any[]>([]);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  
  const [statKey, setStatKey] = useState<string>('pts');
  const [line, setLine] = useState<number | null>(null);
  const [range, setRange] = useState<number>(10);
  const [location, setLocation] = useState<'all' | 'home' | 'away'>('all');

  const [trendingStat, setTrendingStat] = useState<string>('pts');
  const [trendingSample, setTrendingSample] = useState<number>(10);

  const fetchPlayerStats = useCallback(async () => {
    if (!selectedPlayer) return;
    setIsLoadingStats(true);
    setFetchError(null);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      const res = await fetch(`${apiUrl}/api/players/${selectedPlayer.id}/games?limit=30`);
      if (res.ok) {
        const data = await res.json();
        setPlayerStats(data.games || []);
      } else {
        setFetchError("No se pudieron cargar los datos del jugador desde la API");
      }
    } catch (e: any) {
      console.error("Error fetching player stats", e);
      setFetchError("Error de conexión al servidor de estadísticas");
    } finally {
      setIsLoadingStats(false);
    }
  }, [selectedPlayer]);

  useEffect(() => {
    if (!selectedPlayer) return;
    fetchPlayerStats();
    setRange(10);
    setLocation('all');
  }, [selectedPlayer, fetchPlayerStats]);

  const processedGames = useMemo(() => {
    return playerStats.map(game => {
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
  }, [playerStats]);

  const filteredGames = useMemo(() => {
    return processedGames.filter(game => {
      if (location === 'home') return game.home === true;
      if (location === 'away') return game.home === false;
      return true;
    });
  }, [processedGames, location]);

  const displayedGames = useMemo(() => {
    return filteredGames.slice(0, range);
  }, [filteredGames, range]);

  const isUnderStat = statKey === 'tov';

  const statsAvg = useMemo(() => {
    if (displayedGames.length === 0 || line === null) return { avg: "0.0", avgNum: 0, hitRate: 0, hits: 0 };
    let totalStat = 0;
    let hits = 0;
    displayedGames.forEach(g => {
      const val = Number(g[statKey] ?? 0);
      totalStat += val;
      const isHit = isUnderStat ? val < line : val > line;
      if (isHit) hits++;
    });
    const avgNum = totalStat / displayedGames.length;
    return {
      avg: avgNum.toFixed(1),
      avgNum: avgNum,
      hitRate: Math.round((hits / displayedGames.length) * 100),
      hits: hits
    };
  }, [displayedGames, statKey, isUnderStat, line]);

  const getPropLine = (avgValue: number) => {
    if (avgValue <= 0) return 0.5;
    return Math.max(0.5, Math.floor(avgValue) + 0.5);
  };

  const handleStatChange = (newStat: string) => {
    setStatKey(newStat);
    if (displayedGames.length > 0) {
      let sum = 0;
      displayedGames.forEach(g => {
        sum += Number(g[newStat] ?? 0);
      });
      const avg = sum / displayedGames.length;
      setLine(getPropLine(avg));
    }
  };

  useEffect(() => {
    if (displayedGames.length > 0) {
      let sum = 0;
      displayedGames.forEach(g => {
        sum += Number(g[statKey] ?? 0);
      });
      const avg = sum / displayedGames.length;
      setLine(getPropLine(avg));
    }
  }, [playerStats, statKey, range, location]);

  const handleSelectPlayer = (player: {id: number, name: string}) => {
    setStatKey(trendingStat);
    setPlayerStats([]);
    setLine(null);
    setSelectedPlayer(player);
  };

  const handleBackToTrending = () => {
    setSelectedPlayer(null);
    setPlayerStats([]);
    setLine(null);
  };

  return (
    <main className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={handleBackToTrending}
              className="w-9 h-9 rounded-xl bg-gradient-to-br from-hit to-green-600 flex items-center justify-center shadow-lg shadow-hit/20 hover:scale-105 active:scale-95 transition-transform cursor-pointer"
              title="Volver a Inicio"
            >
              <BarChart3 className="w-5 h-5 text-white" />
            </button>
            <button 
              onClick={handleBackToTrending}
              className="text-left hidden sm:block focus:outline-none cursor-pointer group"
              title="Volver a Inicio"
            >
              <h1 className="text-base font-black text-foreground leading-none group-hover:text-hit transition-colors">
                Nba Stats <span className="text-hit">Feliwestt</span>
              </h1>
            </button>
          </div>

          <div className="flex-1 max-w-md mx-auto">
            <PlayerSearch onSelectPlayer={handleSelectPlayer} />
          </div>

          <div className="flex items-center shrink-0">
            <UserMenu />
          </div>
        </div>
      </header>

      <div className={selectedPlayer ? "max-w-6xl mx-auto px-4 md:px-6 py-5 space-y-5" : "max-w-7xl mx-auto px-4 md:px-8 py-6 space-y-6"}>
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

        {selectedPlayer && (
          <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <button
                onClick={handleBackToTrending}
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-muted-foreground hover:text-foreground transition-all px-3.5 py-2 rounded-xl bg-card border border-border/80 hover:border-hit/40 active:scale-95 cursor-pointer shadow-sm group"
              >
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
                Volver a tendencias
              </button>
            </div>

            <PlayerCard 
              name={selectedPlayer.name} 
              team="NBA" 
              position="Player" 
              imageUrl={`https://cdn.nba.com/headshots/nba/latest/1040x760/${selectedPlayer.id}.png`}
              isSaved={isPlayerSaved(selectedPlayer.id)}
              onToggleSave={() => toggleSavePlayer(selectedPlayer)}
            />

            <div className="bg-card/90 backdrop-blur-md border border-border/80 rounded-2xl p-4 sm:p-5 shadow-lg shadow-black/10 space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                    Seleccionar Estadística
                  </span>
                  <span className="text-xs font-black text-hit">
                    Activa: {statKey.replace(/_/g, '+').toUpperCase()}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none scroll-smooth -mx-4 px-4 sm:mx-0 sm:px-0">
                  {[
                    { label: 'PTS', val: 'pts' },
                    { label: 'REB', val: 'reb' },
                    { label: 'AST', val: 'ast' },
                    { label: '3PM', val: 'fg3m' },
                    { label: 'P+R+A', val: 'pts_reb_ast' },
                    { label: 'P+R', val: 'pts_reb' },
                    { label: 'P+A', val: 'pts_ast' },
                    { label: 'R+A', val: 'reb_ast' },
                    { label: 'STL', val: 'stl' },
                    { label: 'BLK', val: 'blk' },
                    { label: 'STL+BLK', val: 'stl_blk' },
                    { label: 'TOV', val: 'tov' },
                  ].map((opt) => (
                    <button 
                      key={opt.val}
                      onClick={() => handleStatChange(opt.val)}
                      className={`relative px-3.5 py-2.5 sm:px-4 sm:py-2 text-xs sm:text-sm rounded-xl border text-center transition-all duration-200 font-extrabold cursor-pointer active:scale-95 shrink-0 flex items-center justify-center ${
                        statKey === opt.val 
                          ? 'bg-hit text-white border-hit shadow-lg shadow-hit/25 ring-1 ring-hit/60' 
                          : 'bg-background/80 text-muted-foreground font-semibold border-border/80 hover:border-hit/40 hover:text-foreground hover:bg-secondary/60'
                      }`}
                    >
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-3 border-t border-border/60 items-center">
                <div className="md:col-span-6 bg-background/80 border border-border/80 rounded-xl p-2.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider shrink-0 pl-1">
                    Línea ({statKey.replace(/_/g, '+').toUpperCase()}):
                  </span>
                  
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isLoadingStats || line === null}
                      onClick={() => setLine(prev => prev !== null ? Math.max(0.5, Number((prev - 0.5).toFixed(1))) : null)}
                      className={`w-9 h-9 flex items-center justify-center rounded-lg bg-secondary text-foreground hover:bg-hit/20 hover:text-hit active:scale-90 transition-all font-black text-base border border-border outline-none focus:outline-none select-none ${
                        isLoadingStats || line === null ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                      }`}
                      title="Restar 0.5"
                    >
                      <Minus className="w-4 h-4" />
                    </button>

                    {isLoadingStats || line === null ? (
                      <div className="w-16 sm:w-20 h-10 bg-card border border-border/90 rounded-lg flex items-center justify-center">
                        <span className="text-muted-foreground font-black text-sm animate-pulse">--.-</span>
                      </div>
                    ) : (
                      <input 
                        type="number" 
                        step="0.5"
                        value={line}
                        onChange={(e) => setLine(parseFloat(e.target.value) || 0)}
                        className="w-16 sm:w-20 bg-card border border-border/90 rounded-lg py-1.5 text-center text-foreground text-base sm:text-lg font-black focus:outline-none focus:ring-2 focus:ring-hit focus:border-transparent transition-all outline-none"
                      />
                    )}

                    <button
                      type="button"
                      disabled={isLoadingStats || line === null}
                      onClick={() => setLine(prev => prev !== null ? Number((prev + 0.5).toFixed(1)) : null)}
                      className={`w-9 h-9 flex items-center justify-center rounded-lg bg-secondary text-foreground hover:bg-hit/20 hover:text-hit active:scale-90 transition-all font-black text-base border border-border outline-none focus:outline-none select-none ${
                        isLoadingStats || line === null ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                      }`}
                      title="Sumar 0.5"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="md:col-span-6 flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-end gap-2.5">
                  <div className="inline-flex bg-background/80 border border-border/80 rounded-xl p-1 gap-0.5">
                    {(['all', 'home', 'away'] as const).map((loc) => (
                      <button
                        key={loc}
                        onClick={() => setLocation(loc)}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer active:scale-95 ${
                          location === loc 
                            ? 'bg-secondary text-foreground border border-hit/30 font-extrabold shadow-sm' 
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {loc === 'all' ? 'Todos' : loc === 'home' ? 'Casa' : 'Fuera'}
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex bg-background/80 border border-border/80 rounded-xl p-1 gap-0.5">
                    {([5, 10, 20, 30] as const).map((r) => {
                      const totalAvailable = filteredGames.length;
                      const isDisabled = totalAvailable < r && r !== 5;
                      return (
                        <button
                          key={r}
                          onClick={() => setRange(r)}
                          disabled={isDisabled}
                          className={`px-2.5 sm:px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer active:scale-95 ${
                            isDisabled ? 'opacity-30 cursor-not-allowed' : ''
                          } ${
                            range === r 
                              ? 'bg-hit/20 text-hit border border-hit/40 font-extrabold shadow-sm' 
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
            </div>

            {/* Chart & Performance Stats */}
            <div className="space-y-5">
              {isLoadingStats ? (
                <div className="h-80 flex flex-col items-center justify-center bg-card rounded-2xl border border-border/80 gap-3">
                  <Loader2 className="w-8 h-8 animate-spin text-hit" />
                  <p className="text-sm font-semibold text-muted-foreground">Cargando historial de partidos...</p>
                </div>
              ) : fetchError ? (
                <div className="h-64 flex flex-col items-center justify-center bg-card rounded-2xl border border-miss/30 p-6 text-center gap-3">
                  <AlertCircle className="w-8 h-8 text-miss" />
                  <p className="text-sm font-bold text-foreground">{fetchError}</p>
                  <p className="text-xs text-muted-foreground max-w-sm">Verifica la conexión con la API de NBA o intenta recargar los datos.</p>
                  <button
                    onClick={fetchPlayerStats}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-secondary rounded-xl text-xs font-bold text-foreground border border-border hover:border-hit/40 active:scale-95 transition-all cursor-pointer"
                  >
                    <RefreshCcw className="w-3.5 h-3.5" />
                    Reintentar
                  </button>
                </div>
              ) : playerStats.length > 0 ? (
                <>
                  <StatChart 
                    data={displayedGames} 
                    statKey={statKey} 
                    line={line ?? 0.5} 
                    avg={statsAvg.avgNum} 
                  />

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                    <div className="bg-card/90 border border-border/80 rounded-2xl p-4 sm:p-5 shadow-sm">
                      <div className="flex items-center gap-1.5 mb-1 text-muted-foreground">
                        <BarChart3 className="w-4 h-4" />
                        <span className="text-[11px] font-bold uppercase tracking-wider">Promedio</span>
                      </div>
                      <p className="text-2xl sm:text-3xl font-black text-foreground">{statsAvg.avg}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">Últimos {displayedGames.length} juegos</p>
                    </div>

                    <div className="bg-card/90 border border-border/80 rounded-2xl p-4 sm:p-5 shadow-sm">
                      <div className="flex items-center gap-1.5 mb-1 text-hit">
                        <Activity className="w-4 h-4" />
                        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Hit Rate (&gt;{line !== null ? line : '--'})</span>
                      </div>
                      <p className={`text-2xl sm:text-3xl font-black ${
                        statsAvg.hitRate >= 60 ? 'text-hit' : statsAvg.hitRate >= 40 ? 'text-yellow-400' : 'text-miss'
                      }`}>{statsAvg.hitRate}%</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{statsAvg.hits} de {displayedGames.length} overs</p>
                    </div>

                    <div className="bg-card/90 border border-border/80 rounded-2xl p-4 sm:p-5 shadow-sm">
                      <div className="flex items-center gap-1.5 mb-1 text-muted-foreground">
                        <Activity className="w-4 h-4" />
                        <span className="text-[11px] font-bold uppercase tracking-wider">Línea Actual</span>
                      </div>
                      <p className="text-2xl sm:text-3xl font-black text-foreground">{line !== null ? line.toFixed(1) : '--.-'}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{statKey.replace(/_/g, '+').toUpperCase()}</p>
                    </div>

                    <div className="bg-card/90 border border-border/80 rounded-2xl p-4 sm:p-5 shadow-sm">
                      <div className="flex items-center gap-1.5 mb-1 text-muted-foreground">
                        <Activity className="w-4 h-4" />
                        <span className="text-[11px] font-bold uppercase tracking-wider">Filtro Activo</span>
                      </div>
                      <p className="text-2xl sm:text-3xl font-black text-foreground capitalize">
                        {location === 'all' ? 'Todos' : location === 'home' ? 'Casa' : 'Fuera'}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{displayedGames.length} partidos filtrados</p>
                    </div>
                  </div>

                  {playerStats.length > 0 && (
                    <div className="bg-card/90 border border-border/80 rounded-2xl p-4 sm:p-5 shadow-sm">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1 mb-4">
                        <div className="flex items-center gap-2">
                          <Activity className="w-4 h-4 text-hit" />
                          <h3 className="font-black text-foreground text-sm">Último Partido Registrado</h3>
                        </div>
                        <span className="text-xs text-muted-foreground font-semibold bg-secondary/60 px-2.5 py-1 rounded-lg border border-border/50">
                          {playerStats[0].game_date} · {playerStats[0].matchup} ({playerStats[0].wl})
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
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
                          <div key={s.label} className="text-center p-2.5 bg-background/80 rounded-xl border border-border/60">
                            <p className="text-[10px] text-muted-foreground uppercase font-bold mb-0.5">{s.label}</p>
                            <p className="text-sm sm:text-base font-black text-foreground">{s.val}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="h-64 flex flex-col items-center justify-center bg-card rounded-2xl border border-border/80 text-muted-foreground p-6 text-center gap-3">
                  <p className="text-sm font-semibold">No se encontraron juegos recientes para este jugador.</p>
                  <button
                    onClick={handleBackToTrending}
                    className="px-4 py-2 bg-secondary rounded-xl text-xs font-bold text-foreground border border-border hover:border-hit/40 active:scale-95 transition-all cursor-pointer"
                  >
                    Volver al inicio
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <footer className="mt-16 border-t border-border/40 py-8 text-center text-xs text-muted-foreground">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} NBA Stats Feliwestt. Todos los derechos reservados.</p>
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="hover:text-foreground transition-colors font-medium">
              Política de Privacidad
            </Link>
            <Link href="/terms" className="hover:text-foreground transition-colors font-medium">
              Condiciones del Servicio
            </Link>
          </div>
        </div>
      </footer>
      <SavedPlayersModal onSelectPlayer={handleSelectPlayer} />
    </main>
  );
}