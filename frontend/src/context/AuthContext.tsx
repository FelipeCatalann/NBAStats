"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabaseClient';

export interface UserProfile {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
  email: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface SavedPlayer {
  id: number;
  name: string;
  team?: string;
  addedAt?: string;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  session: Session | null;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  isUsernameModalOpen: boolean;
  isSavedModalOpen: boolean;
  savedPlayers: SavedPlayer[];
  openAuthModal: () => void;
  closeAuthModal: () => void;
  openUsernameModal: () => void;
  closeUsernameModal: () => void;
  openSavedModal: () => void;
  closeSavedModal: () => void;
  toggleSavePlayer: (player: { id: number; name: string; team?: string }) => Promise<void>;
  isPlayerSaved: (id: number) => boolean;
  signInWithGoogle: () => Promise<{ error: Error | null }>;
  sendEmailOtp: (email: string) => Promise<{ error: Error | null }>;
  verifyEmailOtp: (email: string, token: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  updateUsername: (newUsername: string) => Promise<{ success: boolean; error?: string }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isUsernameModalOpen, setIsUsernameModalOpen] = useState(false);
  const [isSavedModalOpen, setIsSavedModalOpen] = useState(false);
  const [savedPlayers, setSavedPlayers] = useState<SavedPlayer[]>([]);

  const loadSavedPlayers = useCallback((currentUser: User | null) => {
    if (!currentUser) {
      setSavedPlayers([]);
      return;
    }
    try {
      const metaSaved: SavedPlayer[] = currentUser.user_metadata?.saved_players || [];
      if (Array.isArray(metaSaved) && metaSaved.length > 0) {
        setSavedPlayers(metaSaved);
        if (typeof window !== 'undefined') {
          localStorage.setItem(`nba_saved_${currentUser.id}`, JSON.stringify(metaSaved));
        }
        return;
      }
      if (typeof window !== 'undefined') {
        const local = localStorage.getItem(`nba_saved_${currentUser.id}`);
        if (local) {
          setSavedPlayers(JSON.parse(local));
        }
      }
    } catch (e) {
      console.error('Error al cargar jugadores guardados:', e);
    }
  }, []);

  const fetchProfile = useCallback(async (userId: string, currentUser?: User) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        console.warn('No se pudo cargar el perfil desde DB:', error.message);
      }

      if (data) {
        setProfile(data);
      } else if (currentUser) {
        const rawMeta = currentUser.user_metadata || {};
        const emailPrefix = (currentUser.email?.split('@')[0] || 'usuario').replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
        setProfile({
          id: userId,
          username: emailPrefix,
          full_name: null,
          avatar_url: rawMeta.avatar_url || rawMeta.picture || null,
          email: currentUser.email || null,
        });
      }
    } catch (err) {
      console.error('Error al recuperar perfil de usuario:', err);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    async function initSession() {
      try {
        if (typeof window !== 'undefined') {
          const url = new URL(window.location.href);
          const hashStr = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash;
          const hashParams = new URLSearchParams(hashStr);
          const oauthError = url.searchParams.get('error_description') || url.searchParams.get('error') || hashParams.get('error_description') || hashParams.get('error');
          if (oauthError) {
            console.error('Error de autenticación recibido:', oauthError);
            url.searchParams.delete('error');
            url.searchParams.delete('error_description');
            url.searchParams.delete('error_code');
            window.history.replaceState({}, '', url.pathname + (url.search ? url.search : ''));
          }

          const code = url.searchParams.get('code');
          if (code) {
            const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
            if (exchangeError) {
              console.error('Error al intercambiar código PKCE:', exchangeError.message);
            }
            url.searchParams.delete('code');
            url.searchParams.delete('type');
            window.history.replaceState({}, '', url.pathname + (url.search ? url.search : '') + url.hash);
          }
        }

        const { data: { session: initialSession }, error } = await supabase.auth.getSession();
        if (error) {
          console.warn('Aviso al recuperar sesión inicial:', error.message);
        }

        if (mounted) {
          setSession(initialSession);
          setUser(initialSession?.user ?? null);
          if (initialSession?.user) {
            await fetchProfile(initialSession.user.id, initialSession.user);
            loadSavedPlayers(initialSession.user);
            setIsAuthModalOpen(false);
          }
        }
      } catch (e) {
        console.error('Error de sesión:', e);
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    initSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, currentSession) => {
        if (!mounted) return;

        setSession(currentSession);
        setUser(currentSession?.user ?? null);

        if (currentSession?.user) {
          await fetchProfile(currentSession.user.id, currentSession.user);
          loadSavedPlayers(currentSession.user);
          setIsAuthModalOpen(false);
        } else {
          setProfile(null);
          setSavedPlayers([]);
        }

        setIsLoading(false);
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile, loadSavedPlayers]);

  const openAuthModal = () => setIsAuthModalOpen(true);
  const closeAuthModal = () => setIsAuthModalOpen(false);
  const openUsernameModal = () => setIsUsernameModalOpen(true);
  const closeUsernameModal = () => setIsUsernameModalOpen(false);
  const openSavedModal = () => setIsSavedModalOpen(true);
  const closeSavedModal = () => setIsSavedModalOpen(false);

  const toggleSavePlayer = async (player: { id: number; name: string; team?: string }) => {
    if (!user) {
      openAuthModal();
      return;
    }

    const exists = savedPlayers.some((p) => p.id === player.id);
    let updated: SavedPlayer[];
    if (exists) {
      updated = savedPlayers.filter((p) => p.id !== player.id);
    } else {
      const newEntry: SavedPlayer = {
        id: player.id,
        name: player.name,
        team: player.team || 'NBA',
        addedAt: new Date().toISOString(),
      };
      updated = [newEntry, ...savedPlayers];
    }

    setSavedPlayers(updated);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(`nba_saved_${user.id}`, JSON.stringify(updated));
      }
      await supabase.auth.updateUser({
        data: { saved_players: updated },
      });
    } catch (err) {
      console.error('Error al sincronizar jugador guardado:', err);
    }
  };

  const isPlayerSaved = (id: number) => {
    return savedPlayers.some((p) => p.id === id);
  };

  const signInWithGoogle = async () => {
    try {
      const redirectUrl = typeof window !== 'undefined' ? window.location.origin : 'https://nbastatslan.pages.dev';
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: 'offline',
            prompt: 'select_account',
          },
        },
      });

      if (error) throw error;
      return { error: null };
    } catch (err: any) {
      console.error('Error en login con Google:', err);
      return { error: err };
    }
  };

  const sendEmailOtp = async (email: string) => {
    try {
      const cleanEmail = email
        .replace(/[\u200B-\u200D\uFEFF\u200E\u200F\u202A-\u202E\u0000-\u001F\u007F-\u009F]/g, '')
        .replace(/['";\\<>/`$(){}\[\]|=+*^~]/g, '')
        .replace(/\s+/g, '')
        .trim()
        .toLowerCase();

      const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,63}$/;
      if (!EMAIL_REGEX.test(cleanEmail)) {
        throw new Error('Dirección de correo electrónico inválida.');
      }

      const { error } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          shouldCreateUser: true,
        },
      });
      if (error) throw error;
      return { error: null };
    } catch (err: any) {
      console.error('Error al enviar PIN por correo:', err);
      return { error: err };
    }
  };

  const verifyEmailOtp = async (email: string, token: string) => {
    try {
      const cleanEmail = email
        .replace(/[\u200B-\u200D\uFEFF\u200E\u200F\u202A-\u202E\u0000-\u001F\u007F-\u009F]/g, '')
        .replace(/['";\\<>/`$(){}\[\]|=+*^~]/g, '')
        .replace(/\s+/g, '')
        .trim()
        .toLowerCase();
      const cleanToken = token.replace(/[^0-9]/g, '').slice(0, 6);
      let { data, error } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanToken,
        type: 'email',
      });
      if (error) {
        const retry = await supabase.auth.verifyOtp({
          email: cleanEmail,
          token: cleanToken,
          type: 'signup',
        });
        if (!retry.error) {
          data = retry.data;
          error = null;
        }
      }
      if (error) throw error;
      if (data.user) {
        setUser(data.user);
        setSession(data.session);
        await fetchProfile(data.user.id, data.user);
      }
      return { error: null };
    } catch (err: any) {
      console.error('Error al verificar PIN:', err);
      return { error: err };
    }
  };

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      setSession(null);
      setProfile(null);
      setSavedPlayers([]);
    } catch (err) {
      console.error('Error al cerrar sesión:', err);
    }
  };

  const updateUsername = async (newUsername: string): Promise<{ success: boolean; error?: string }> => {
    if (!user) {
      return { success: false, error: 'Debes iniciar sesión para cambiar tu nombre de usuario.' };
    }

    const clean = newUsername.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (clean.length < 3) {
      return { success: false, error: 'El nombre de usuario debe tener al menos 3 caracteres alfanuméricos.' };
    }
    if (clean.length > 20) {
      return { success: false, error: 'El nombre de usuario no puede exceder los 20 caracteres.' };
    }

    try {
      const { data: existing } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', clean)
        .neq('id', user.id)
        .maybeSingle();

      if (existing) {
        return { success: false, error: 'Ese nombre de usuario ya está en uso. Por favor elige otro.' };
      }

      const { error } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          username: clean,
          full_name: null,
          avatar_url: profile?.avatar_url || user.user_metadata?.avatar_url || '',
          email: user.email,
          updated_at: new Date().toISOString(),
        });

      if (error) throw error;

      setProfile((prev) => prev ? { ...prev, username: clean } : null);
      return { success: true };
    } catch (err: any) {
      console.error('Error al actualizar username:', err);
      return { success: false, error: err.message || 'Error al guardar el nombre de usuario.' };
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user.id, user);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        session,
        isLoading,
        isAuthModalOpen,
        isUsernameModalOpen,
        isSavedModalOpen,
        savedPlayers,
        openAuthModal,
        closeAuthModal,
        openUsernameModal,
        closeUsernameModal,
        openSavedModal,
        closeSavedModal,
        toggleSavePlayer,
        isPlayerSaved,
        signInWithGoogle,
        sendEmailOtp,
        verifyEmailOtp,
        signOut,
        updateUsername,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser utilizado dentro de un AuthProvider');
  }
  return context;
}
