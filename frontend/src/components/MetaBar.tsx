"use client";

import React, { useEffect, useState } from 'react';
import { RefreshCw, CalendarDays } from 'lucide-react';

interface Meta {
  last_update: string | null;
  last_game_date: string | null;
}

function formatAgo(iso: string): string {
  const diffMin = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (diffMin < 1) return 'menos de 1 min';
  if (diffMin < 60) return `${diffMin} min`;
  const h = Math.floor(diffMin / 60);
  return `${h} h ${diffMin % 60} min`;
}

function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function MetaBar() {
  const [meta, setMeta] = useState<Meta | null>(null);

  useEffect(() => {
    const fetchMeta = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
        const res = await fetch(`${apiUrl}/api/meta`);
        if (res.ok) setMeta(await res.json());
      } catch (e) {
        console.error('Error fetching meta', e);
      }
    };
    fetchMeta();
  }, []);

  if (!meta || (!meta.last_update && !meta.last_game_date)) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-muted-foreground animate-in fade-in duration-300">
      {meta.last_update && (
        <span className="inline-flex items-center gap-1.5 bg-card border border-border rounded-lg px-3 py-1.5">
          <RefreshCw className="w-3 h-3 text-hit" />
          Actualizado hace {formatAgo(meta.last_update)}
        </span>
      )}
      {meta.last_game_date && (
        <span className="inline-flex items-center gap-1.5 bg-card border border-border rounded-lg px-3 py-1.5">
          <CalendarDays className="w-3 h-3 text-hit" />
          Último partido NBA: {formatDate(meta.last_game_date)}
        </span>
      )}
    </div>
  );
}
