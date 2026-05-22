import React from 'react';

interface PlayerCardProps {
  name: string;
  team: string;
  position: string;
  imageUrl?: string;
}

export default function PlayerCard({ name, team, position, imageUrl }: PlayerCardProps) {
  const initials = name.split(' ').map(n => n.charAt(0)).join('').substring(0, 2);

  return (
    <div className="card-base p-5 flex items-center gap-5">
      <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-secondary to-muted overflow-hidden border border-border/50 flex items-center justify-center shrink-0 shadow-lg">
        {imageUrl ? (
          <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
        ) : (
          <span className="text-2xl font-black text-muted-foreground">{initials}</span>
        )}
      </div>
      <div className="min-w-0">
        <h2 className="text-xl font-black text-foreground truncate">{name}</h2>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs font-semibold bg-hit/10 text-hit px-2 py-0.5 rounded-md">{team}</span>
          <span className="text-xs text-muted-foreground">·</span>
          <span className="text-xs text-muted-foreground font-medium">{position}</span>
        </div>
      </div>
    </div>
  );
}