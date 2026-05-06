import React from 'react';

interface PlayerCardProps {
  name: string;
  team: string;
  position: string;
  imageUrl?: string;
}

export default function PlayerCard({ name, team, position, imageUrl }: PlayerCardProps) {
  return (
    <div className="bg-card border border-border rounded-xl p-6 flex items-center gap-6 shadow-sm">
      <div className="w-24 h-24 rounded-full bg-muted overflow-hidden border-2 border-border flex items-center justify-center shrink-0">
        {imageUrl ? (
          <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
        ) : (
          <span className="text-3xl font-bold text-muted-foreground">{name.charAt(0)}</span>
        )}
      </div>
      <div>
        <h2 className="text-3xl font-black text-foreground mb-1">{name}</h2>
        <div className="flex items-center gap-2 text-muted-foreground">
          <span className="font-semibold">{team}</span>
          <span>•</span>
          <span>{position}</span>
        </div>
      </div>
    </div>
  );
}
