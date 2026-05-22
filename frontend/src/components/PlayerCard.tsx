import React from 'react';

interface PlayerCardProps {
  name: string;
  team: string;
  position: string;
  imageUrl?: string;
}

export default function PlayerCard({ name, team, position, imageUrl }: PlayerCardProps) {
  return (
    <div className="bg-card border border-border rounded-xl p-5 flex flex-col sm:flex-row items-center gap-5">
      <div className="w-28 h-28 desktop:w-36 desktop:h-36 rounded-2xl bg-background overflow-hidden border-2 border-border/50 shrink-0 shadow-lg shadow-black/10">
        {imageUrl ? (
          <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-4xl font-black text-muted-foreground">{name.charAt(0)}</span>
          </div>
        )}
      </div>
      <div className="text-center sm:text-left">
        <h2 className="text-2xl sm:text-3xl desktop:text-4xl font-black text-foreground leading-tight">{name}</h2>
        <div className="flex items-center justify-center sm:justify-start gap-2 text-muted-foreground mt-1">
          <span className="text-sm font-bold">{team}</span>
          <span className="text-muted-foreground/40">•</span>
          <span className="text-sm font-semibold">{position}</span>
        </div>
      </div>
    </div>
  );
}