"use client";

import React, { useState, useEffect } from 'react';
import { Search, Loader2 } from 'lucide-react';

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
        const apiKey = process.env.NEXT_PUBLIC_API_SECRET || '';
        const res = await fetch(`${apiUrl}/api/players/search?q=${query}`, {
          headers: { 'x-api-key': apiKey }
        });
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
    }, 500);

    return () => clearTimeout(debounce);
  }, [query]);

  return (
    <div className="relative w-full max-w-md z-50">
      <div className="relative flex items-center">
        <Search className="absolute left-3 text-muted-foreground w-5 h-5" />
        <input
          type="text"
          placeholder="Buscar jugador (ej. WEMBACABRA, PADREJames, Divingoat)..."
          className="w-full bg-card border border-border rounded-full py-3 pl-10 pr-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-hit focus:border-transparent transition-all"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => { if (results.length > 0) setShowDropdown(true); }}
        />
        {isSearching && (
          <Loader2 className="absolute right-3 w-5 h-5 animate-spin text-muted-foreground" />
        )}
      </div>

      {showDropdown && results.length > 0 && (
        <div className="absolute top-full mt-2 w-full bg-card border border-border rounded-lg shadow-xl overflow-hidden max-h-60 overflow-y-auto">
          {results.map(player => (
            <button
              key={player.id}
              className="w-full text-left px-4 py-3 hover:bg-muted transition-colors border-b border-border last:border-0"
              onClick={() => {
                onSelectPlayer({ id: player.id, name: player.full_name });
                setShowDropdown(false);
                setQuery('');
              }}
            >
              <div className="font-semibold text-foreground">{player.full_name}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
