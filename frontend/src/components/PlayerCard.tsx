import React from 'react';
import { Bookmark } from 'lucide-react';

interface PlayerCardProps {
  name: string;
  team: string;
  position: string;
  imageUrl?: string;
  isSaved?: boolean;
  onToggleSave?: () => void;
}

export default function PlayerCard({ name, team, position, imageUrl, isSaved, onToggleSave }: PlayerCardProps) {
  return (
    <div className="bg-card/80 backdrop-blur-sm border border-border/80 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 sm:gap-5 shadow-lg shadow-black/10">
      <div className="flex items-center gap-4 sm:gap-5 min-w-0 flex-1">
        <div className="w-16 h-16 sm:w-24 sm:h-24 desktop:w-32 desktop:h-32 rounded-2xl bg-background overflow-hidden border border-border/60 shrink-0 shadow-md">
          {imageUrl ? (
            <img src={imageUrl} alt={name} className="w-full h-full object-cover object-top" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-2xl sm:text-4xl font-black text-muted-foreground">{name.charAt(0)}</span>
            </div>
          )}
        </div>
        <div className="text-left flex-1 min-w-0">
          <h2 className="text-xl sm:text-2xl desktop:text-3xl font-black text-foreground leading-tight truncate">{name}</h2>
          <div className="flex items-center gap-2 text-muted-foreground mt-1 text-xs sm:text-sm font-semibold">
            <span className="text-foreground/90 font-bold bg-secondary/80 px-2 py-0.5 rounded-md border border-border/60">{team}</span>
            <span>•</span>
            <span>{position}</span>
          </div>
        </div>
      </div>

      {onToggleSave && (
        <button
          onClick={onToggleSave}
          title={isSaved ? "Quitar de jugadores guardados" : "Guardar jugador en tu cuenta"}
          className={`flex items-center gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl border font-bold text-xs sm:text-sm transition-all duration-200 active:scale-95 cursor-pointer shrink-0 shadow-sm ${
            isSaved
              ? 'bg-hit/15 border-hit/50 text-hit hover:bg-hit/25'
              : 'bg-secondary/70 hover:bg-secondary border-border text-muted-foreground hover:text-foreground'
          }`}
        >
          <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-hit text-hit' : ''}`} />
          <span className="hidden sm:inline">{isSaved ? 'Guardado' : 'Guardar'}</span>
        </button>
      )}
    </div>
  );
}