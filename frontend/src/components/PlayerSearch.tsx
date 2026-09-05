"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, Loader2, X, ArrowRight } from 'lucide-react';

interface Player {
  id: number;
  name: string;
  team?: string;
}

interface PlayerSearchProps {
  onSelectPlayer: (player: {id: number, name: string}) => void;
}

export default function PlayerSearch({ onSelectPlayer }: PlayerSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Player[]>([]);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const containerRef = useRef<HTMLDivElement>(null);

  const searchPlayers = useCallback(async (q: string) => {
    if (q.length < 3) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      const res = await fetch(`${apiUrl}/api/players/search?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        const mapped = (data.results || []).map((p: any) => ({
          id: p.id,
          name: p.full_name,
          team: p.team_name || p.team_abbreviation || '',
        }));
        setResults(mapped);
        setSelectedIndex(0);
      }
    } catch (e) {
      console.error("Search error", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.length >= 3) {
      debounceRef.current = setTimeout(() => searchPlayers(query), 250);
    } else {
      setResults([]);
    }
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query, searchPlayers]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (player: Player) => {
    onSelectPlayer({ id: player.id, name: player.name });
    setQuery('');
    setResults([]);
    setFocused(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(i => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      handleSelect(results[selectedIndex]);
    } else if (e.key === 'Escape') {
      setFocused(false);
      inputRef.current?.blur();
    }
  };

  const showDropdown = focused && (results.length > 0 || (query.length >= 3 && !loading));

  return (
    <div ref={containerRef} className="relative w-full">
      <div className={`relative flex items-center transition-all duration-300 ease-out ${
        focused ? 'scale-[1.01]' : 'scale-100'
      }`}>
        <Search className={`absolute left-3.5 w-4 h-4 transition-colors duration-200 pointer-events-none ${
          focused ? 'text-hit' : 'text-muted-foreground'
        }`} />
        <input
          ref={inputRef}
          type="text"
          placeholder="Buscar jugador NBA..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onKeyDown={handleKeyDown}
          className={`w-full bg-card/60 backdrop-blur-md border rounded-xl pl-10 pr-10 py-2.5 sm:py-2 text-sm text-foreground placeholder:text-muted-foreground/60 transition-all duration-200 outline-none h-11 sm:h-10 ${
            focused
              ? 'border-hit/60 shadow-[0_0_20px_rgba(34,197,94,0.12)] bg-card ring-1 ring-hit/30'
              : 'border-border/80 hover:border-border'
          }`}
        />
        {loading && (
          <Loader2 className="absolute right-3.5 w-4 h-4 animate-spin text-muted-foreground" />
        )}
        {!loading && query && (
          <button
            type="button"
            onClick={() => { setQuery(''); setResults([]); inputRef.current?.focus(); }}
            className="absolute right-3 w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 active:scale-90 transition-all cursor-pointer"
            title="Borrar búsqueda"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {showDropdown && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl shadow-black/30 overflow-hidden z-50 animate-in fade-in slide-in-from-top-1 duration-200">
          {results.length > 0 ? (
            <ul className="py-1 max-h-72 overflow-y-auto">
              {results.map((player, idx) => (
                <li
                  key={player.id}
                  onClick={() => handleSelect(player)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-all duration-150 ${
                    idx === selectedIndex
                      ? 'bg-secondary text-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                  }`}
                >
                  <img
                    src={`https://cdn.nba.com/headshots/nba/latest/260x190/${player.id}.png`}
                    alt={player.name}
                    className="w-9 h-9 rounded-full object-cover bg-background shrink-0"
                    loading="lazy"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-foreground truncate">{player.name}</p>
                    {player.team && (
                      <p className="text-[10px] text-muted-foreground font-semibold">{player.team}</p>
                    )}
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-4 py-6 text-center">
              <p className="text-sm text-muted-foreground font-semibold">No se encontraron jugadores</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Prueba con otro nombre o abrevia tu busqueda</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}