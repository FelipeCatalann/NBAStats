"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Search, Loader2, X } from 'lucide-react';

interface Player {
  id: number;
  full_name: string;
}

interface PlayerSearchProps {
  onSelectPlayer: (player: {id: number, name: string}) => void;
}

export default function PlayerSearch({ onSelectPlayer }: PlayerSearchProps) {
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<Player[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const searchPlayers = async () => {
      if (query.trim().length < 3) {
        setResults([]);
        setShowDropdown(false);
        return;
      }
      
      setIsSearching(true);
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
        const res = await fetch(`${apiUrl}/api/players/search?q=${query}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data.results);
          setShowDropdown(true);
        }
      } catch (e) {
        console.error("Error searching players", e);
      } finally {
        setIsSearching(false);
      }
    };

    const debounce = setTimeout(() => {
      searchPlayers();
    }, 400);

    return () => clearTimeout(debounce);
  }, [query]);

  return (
    <div className="relative w-full max-w-sm">
      <div className={`relative flex items-center transition-all duration-200 rounded-xl border ${
        isFocused ? 'border-hit/50 ring-1 ring-hit/20 bg-card' : 'border-border bg-card/50'
      }`}>
        <Search className={`absolute left-3 w-4 h-4 transition-colors ${isFocused ? 'text-hit' : 'text-muted-foreground'}`} />
        <input
          ref={inputRef}
          type="text"
          placeholder="Buscar jugador..."
          className="w-full bg-transparent py-2.5 pl-9 pr-9 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => { setIsFocused(true); if (results.length > 0) setShowDropdown(true); }}
          onBlur={() => setIsFocused(false)}
        />
        {query && (
          <button
            onClick={() => { setQuery(''); setResults([]); setShowDropdown(false); inputRef.current?.focus(); }}
            className="absolute right-3 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        {isSearching && !query && (
          <Loader2 className="absolute right-3 w-4 h-4 animate-spin text-muted-foreground" />
        )}
      </div>

      {showDropdown && results.length > 0 && (
        <div className="absolute top-full mt-2 w-full bg-card border border-border rounded-xl shadow-xl shadow-black/20 overflow-hidden max-h-64 overflow-y-auto z-50 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="px-3 py-2 text-[10px] text-muted-foreground uppercase tracking-wider font-bold border-b border-border">
            {results.length} resultado{results.length !== 1 ? 's' : ''}
          </div>
          {results.map((player, i) => (
            <button
              key={player.id}
              className={`w-full text-left px-3 py-2.5 hover:bg-secondary/80 transition-colors flex items-center gap-3 ${
                i < results.length - 1 ? 'border-b border-border/50' : ''
              }`}
              onClick={() => {
                onSelectPlayer({ id: player.id, name: player.full_name });
                setShowDropdown(false);
                setQuery('');
              }}
            >
              <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center shrink-0">
                <span className="text-xs font-bold text-muted-foreground">{player.full_name.charAt(0)}</span>
              </div>
              <div>
                <div className="text-sm font-bold text-foreground">{player.full_name}</div>
              </div>
            </button>
          ))}
        </div>
      )}

      {showDropdown && results.length === 0 && !isSearching && query.length >= 3 && (
        <div className="absolute top-full mt-2 w-full bg-card border border-border rounded-xl shadow-xl shadow-black/20 p-4 text-center z-50 animate-in fade-in slide-in-from-top-2 duration-150">
          <p className="text-sm text-muted-foreground">No se encontraron jugadores para &ldquo;{query}&rdquo;</p>
        </div>
      )}
    </div>
  );
}