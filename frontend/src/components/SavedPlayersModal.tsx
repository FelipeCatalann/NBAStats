"use client";

import React, { useEffect } from 'react';
import { X, Bookmark, Trash2, ArrowRight, User } from 'lucide-react';
import { useAuth, SavedPlayer } from '@/context/AuthContext';

interface SavedPlayersModalProps {
  onSelectPlayer: (player: { id: number; name: string }) => void;
}

export default function SavedPlayersModal({ onSelectPlayer }: SavedPlayersModalProps) {
  const { isSavedModalOpen, closeSavedModal, savedPlayers, toggleSavePlayer } = useAuth();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isSavedModalOpen) {
        closeSavedModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSavedModalOpen, closeSavedModal]);

  // Bloquear scroll de la página de fondo mientras el modal esté abierto
  useEffect(() => {
    if (isSavedModalOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isSavedModalOpen]);

  if (!isSavedModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm select-none animate-in fade-in duration-200">
      {/* Backdrop click */}
      <div 
        className="absolute inset-0" 
        onClick={closeSavedModal} 
        aria-hidden="true" 
      />

      {/* Modal Card */}
      <div 
        role="dialog"
        aria-modal="true"
        aria-labelledby="saved-players-title"
        className="relative w-full max-w-lg bg-[#0c1015] border border-border/80 rounded-3xl p-6 sm:p-7 shadow-2xl text-foreground overflow-hidden z-10 animate-in zoom-in-95 duration-200 flex flex-col max-h-[85vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-hit/10 text-hit border border-hit/20">
              <Bookmark className="w-5 h-5 fill-hit" />
            </div>
            <div>
              <h2 id="saved-players-title" className="text-lg font-black text-foreground">
                Jugadores Guardados
              </h2>
              <p className="text-xs text-muted-foreground">
                {savedPlayers.length} {savedPlayers.length === 1 ? 'jugador en tu lista' : 'jugadores en tu lista'}
              </p>
            </div>
          </div>

          <button
            onClick={closeSavedModal}
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
            aria-label="Cerrar ventana"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content list */}
        <div className="flex-1 overflow-y-auto py-4 space-y-2.5 scrollbar-thin">
          {savedPlayers.length === 0 ? (
            <div className="text-center py-12 px-4 space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-secondary/80 border border-border flex items-center justify-center mx-auto text-muted-foreground">
                <Bookmark className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-foreground">Aún no tienes jugadores guardados</h3>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto leading-relaxed">
                Toca el botón &quot;Guardar&quot; en la ficha de cualquier jugador para tener acceso rápido a sus estadísticas desde aquí.
              </p>
            </div>
          ) : (
            savedPlayers.map((player) => (
              <div
                key={player.id}
                className="group flex items-center justify-between p-3 rounded-2xl bg-secondary/40 hover:bg-secondary/80 border border-border/60 hover:border-hit/40 transition-all duration-200"
              >
                {/* Clickable player button */}
                <button
                  onClick={() => {
                    onSelectPlayer({ id: player.id, name: player.name });
                    closeSavedModal();
                  }}
                  className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-xl overflow-hidden bg-background border border-border/80 shrink-0 shadow-inner">
                    <img
                      src={`https://cdn.nba.com/headshots/nba/latest/260x190/${player.id}.png`}
                      alt={player.name}
                      className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-200"
                      loading="lazy"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-bold text-foreground group-hover:text-hit transition-colors truncate">
                      {player.name}
                    </h4>
                    <p className="text-[11px] text-muted-foreground font-semibold">
                      {player.team || 'NBA'}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-hit group-hover:translate-x-0.5 transition-all mr-2 shrink-0 opacity-0 group-hover:opacity-100 hidden sm:block" />
                </button>

                {/* Remove button */}
                <button
                  onClick={() => toggleSavePlayer(player)}
                  title="Quitar de guardados"
                  className="p-2 rounded-xl text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0 ml-1"
                  aria-label={`Eliminar a ${player.name} de guardados`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
