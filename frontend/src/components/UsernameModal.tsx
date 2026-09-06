"use client";

import React, { useState, useEffect } from 'react';
import { X, AtSign, Check, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function UsernameModal() {
  const { isUsernameModalOpen, closeUsernameModal, profile, updateUsername } = useAuth();
  const [usernameInput, setUsernameInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (profile?.username) {
      setUsernameInput(profile.username);
    }
  }, [profile]);

  if (!isUsernameModalOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const clean = usernameInput.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (clean.length < 3) {
      setErrorMsg('El alias debe contener al menos 3 caracteres.');
      return;
    }

    setIsSaving(true);
    const res = await updateUsername(clean);
    setIsSaving(false);

    if (res.success) {
      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        closeUsernameModal();
      }, 900);
    } else {
      setErrorMsg(res.error || 'No se pudo guardar el alias.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="absolute inset-0" 
        onClick={closeUsernameModal} 
        aria-hidden="true" 
      />

      <div className="relative w-full max-w-sm bg-card/95 border border-border/80 rounded-3xl p-6 sm:p-7 shadow-2xl shadow-hit/10 text-foreground overflow-hidden z-10 animate-in zoom-in-95 duration-200">
        <button
          onClick={closeUsernameModal}
          className="absolute top-5 right-5 p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors cursor-pointer"
          aria-label="Cerrar ventana"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-5">
          <div className="w-10 h-10 rounded-2xl bg-hit/10 text-hit border border-hit/20 flex items-center justify-center mb-3">
            <AtSign className="w-5 h-5" />
          </div>
          <h2 className="text-xl font-black tracking-tight text-foreground">
            Personaliza tu Alias
          </h2>
          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
            Elige el nombre con el que te identificarás en NBA Stats Feliwestt.
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">
              Nombre de Usuario
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3.5 text-sm font-bold text-hit select-none">
                @
              </span>
              <input
                type="text"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                placeholder="tu_alias"
                maxLength={20}
                className="w-full bg-background/90 border border-border/80 rounded-xl pl-8 pr-4 py-2.5 text-sm font-bold text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-hit focus:ring-1 focus:ring-hit transition-all"
                autoFocus
              />
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              De 3 a 20 caracteres (letras, números y guion bajo).
            </p>
          </div>

          {errorMsg && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="pt-2 flex gap-2">
            <button
              type="button"
              onClick={closeUsernameModal}
              className="flex-1 px-4 py-2.5 rounded-xl bg-secondary border border-border/80 text-foreground font-bold text-xs hover:bg-secondary/80 transition-all cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving || isSuccess}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-hit text-white font-bold text-xs hover:bg-hit/90 active:scale-95 transition-all shadow-md shadow-hit/20 disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isSuccess ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>¡Guardado!</span>
                </>
              ) : (
                <span>Guardar Alias</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
