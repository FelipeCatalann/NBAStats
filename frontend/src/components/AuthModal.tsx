"use client";

import React, { useEffect } from 'react';
import Link from 'next/link';
import { X, Sparkles, ShieldCheck, Bookmark, TrendingUp } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, signInWithGoogle } = useAuth();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isAuthModalOpen) {
        closeAuthModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAuthModalOpen, closeAuthModal]);

  if (!isAuthModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md animate-in fade-in duration-200">
      {/* Click outside backdrop */}
      <div 
        className="absolute inset-0" 
        onClick={closeAuthModal} 
        aria-hidden="true" 
      />

      {/* Modal Dialog */}
      <div 
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="relative w-full max-w-md bg-card/95 border border-border/80 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-hit/10 text-foreground overflow-hidden z-10 animate-in zoom-in-95 duration-200"
      >
        {/* Glowing background accent */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-hit/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-hit/10 rounded-full blur-3xl pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={closeAuthModal}
          className="absolute top-5 right-5 p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors cursor-pointer"
          aria-label="Cerrar ventana"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-hit/10 border border-hit/20 text-hit text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Acceso Inteligente</span>
          </div>
          <h2 id="auth-modal-title" className="text-2xl font-black text-foreground tracking-tight">
            NBA Stats Feliwestt
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1.5 leading-relaxed">
            Inicia sesión para guardar tus selecciones y personalizar tus análisis estadísticos.
          </p>
        </div>

        {/* Features list */}
        <div className="space-y-3 mb-6 bg-background/60 p-4 rounded-2xl border border-border/60">
          <div className="flex items-center gap-3 text-xs text-muted-foreground font-semibold">
            <div className="p-1.5 rounded-lg bg-hit/10 text-hit">
              <TrendingUp className="w-4 h-4" />
            </div>
            <span>Seguimiento de tendencias y promedios reales</span>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground font-semibold">
            <div className="p-1.5 rounded-lg bg-hit/10 text-hit">
              <Bookmark className="w-4 h-4" />
            </div>
            <span>Líneas y jugadores guardados en tu perfil</span>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground font-semibold">
            <div className="p-1.5 rounded-lg bg-hit/10 text-hit">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <span>Sesión persistente y 100% segura con Google</span>
          </div>
        </div>

        {/* Google OAuth Button */}
        <div className="space-y-4">
          <button
            onClick={() => signInWithGoogle()}
            className="w-full flex items-center justify-center gap-3 px-5 py-3.5 rounded-2xl bg-white text-gray-900 hover:bg-gray-100 font-bold text-sm sm:text-base transition-all duration-200 shadow-md hover:shadow-lg active:scale-[0.98] cursor-pointer"
          >
            {/* Google SVG Official Logo */}
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Continuar con Google</span>
          </button>

          {/* Legal micro-copy */}
          <p className="text-[11px] text-center text-muted-foreground leading-relaxed px-2">
            Al continuar, aceptas nuestras{' '}
            <Link 
              href="/terms" 
              onClick={closeAuthModal}
              className="text-foreground underline underline-offset-2 hover:text-hit transition-colors font-medium"
            >
              Condiciones del Servicio
            </Link>{' '}
            y nuestra{' '}
            <Link 
              href="/privacy" 
              onClick={closeAuthModal}
              className="text-foreground underline underline-offset-2 hover:text-hit transition-colors font-medium"
            >
              Política de Privacidad
            </Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
