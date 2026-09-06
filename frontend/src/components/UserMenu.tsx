"use client";

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { User, LogIn, LogOut, ShieldCheck, FileText, AtSign, ChevronDown, Bookmark } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function UserMenu() {
  const { user, profile, isLoading, openAuthModal, openUsernameModal, openSavedModal, savedPlayers, signOut } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Cerrar al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Esqueleto de carga sin parpadeos
  if (isLoading) {
    return (
      <div className="h-9 w-24 sm:w-28 rounded-xl bg-secondary/60 animate-pulse border border-border/50" />
    );
  }

  // Estado: Usuario NO autenticado
  if (!user) {
    return (
      <button
        onClick={openAuthModal}
        className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-secondary/80 hover:bg-hit/15 border border-border/80 hover:border-hit/50 text-foreground font-bold text-xs sm:text-sm transition-all duration-200 active:scale-95 cursor-pointer shadow-sm group"
      >
        <LogIn className="w-4 h-4 text-hit transition-transform group-hover:scale-110" />
        <span>Ingresar</span>
      </button>
    );
  }

  // Estado: Usuario Autenticado
  const avatarUrl = profile?.avatar_url || user.user_metadata?.avatar_url || user.user_metadata?.picture;
  const username = profile?.username || (user.email?.split('@')[0] || 'fan').toLowerCase();

  return (
    <div className="relative" ref={menuRef}>
      {/* Botón de Perfil */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 p-1 sm:px-2.5 sm:py-1.5 rounded-xl bg-secondary/70 hover:bg-secondary border border-border/80 hover:border-hit/40 transition-all duration-200 active:scale-95 cursor-pointer select-none"
        aria-expanded={isOpen}
      >
        <div className="relative">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={`@${username}`}
              className="w-7 h-7 rounded-lg object-cover border border-border"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-7 h-7 rounded-lg bg-hit/20 text-hit font-black text-xs flex items-center justify-center border border-hit/30">
              {username.charAt(0).toUpperCase()}
            </div>
          )}
          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-hit border-2 border-background" />
        </div>

        <span className="hidden sm:inline text-xs font-bold text-foreground max-w-[90px] truncate">
          @{username}
        </span>
        <ChevronDown className={`w-3.5 h-3.5 text-muted-foreground transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Menú Desplegable */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 sm:w-72 bg-card/95 border border-border/90 rounded-2xl p-2 shadow-2xl shadow-black/50 backdrop-blur-xl z-50 animate-in fade-in zoom-in-95 duration-150">
          {/* Cabecera del Perfil */}
          <div className="p-3 border-b border-border/60 flex items-center gap-3">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={`@${username}`}
                className="w-10 h-10 rounded-xl object-cover border border-border/80 shrink-0"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-hit/20 text-hit font-black text-sm flex items-center justify-center shrink-0 border border-hit/30">
                {username.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs sm:text-sm font-bold text-foreground truncate">
                @{username}
              </p>
              <p className="text-[11px] text-muted-foreground truncate">
                {user.email}
              </p>
            </div>
          </div>

          {/* Opciones de Perfil */}
          <div className="py-1.5 space-y-0.5">
            <button
              onClick={() => {
                setIsOpen(false);
                openSavedModal();
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-foreground hover:bg-secondary/80 transition-colors text-left cursor-pointer group"
            >
              <div className="flex items-center gap-2.5">
                <Bookmark className="w-4 h-4 text-hit fill-hit/20 group-hover:fill-hit transition-colors" />
                <span>Jugadores Guardados</span>
              </div>
              <span className="text-[10px] font-bold text-hit bg-hit/10 px-2 py-0.5 rounded-full border border-hit/30">
                {savedPlayers.length}
              </span>
            </button>

            <button
              onClick={() => {
                setIsOpen(false);
                openUsernameModal();
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-foreground hover:bg-secondary/80 transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <AtSign className="w-4 h-4 text-hit" />
                <span>Editar Alias (@username)</span>
              </div>
              <span className="text-[10px] text-muted-foreground bg-secondary px-1.5 py-0.5 rounded border border-border/50">
                Editar
              </span>
            </button>
          </div>

          {/* Apartado Legal y Transparencia */}
          <div className="pt-2 pb-1 border-t border-border/60">
            <p className="px-3 py-1 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              Legal y Transparencia
            </p>
            <Link
              href="/privacy"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-hit" />
              <span>Política de Privacidad</span>
            </Link>
            <Link
              href="/terms"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
            >
              <FileText className="w-4 h-4 text-hit" />
              <span>Condiciones del Servicio</span>
            </Link>
          </div>

          {/* Cerrar Sesión */}
          <div className="pt-1.5 border-t border-border/60">
            <button
              onClick={() => {
                setIsOpen(false);
                signOut();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-destructive hover:bg-destructive/10 transition-colors text-left cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Cerrar Sesión</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
