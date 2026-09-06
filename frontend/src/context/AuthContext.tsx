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

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  session: Session | null;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  isUsernameModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  openUsernameModal: () => void;
  closeUsernameModal: () => void;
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

  // Cargar perfil desde la base de datos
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
        // Fallback inmediato con los metadatos de Google si aún no se sincroniza la DB
        const rawMeta = currentUser.user_metadata || {};
        const emailPrefix = (currentUser.email?.split('@')[0] || 'usuario').replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
        setProfile({
          id: userId,
          username: emailPrefix,
          full_name: rawMeta.full_name || rawMeta.name || emailPrefix,
          avatar_url: rawMeta.avatar_url || rawMeta.picture || null,
          email: currentUser.email || null,
        });
      }
    } catch (err) {
      console.error('Error al recuperar perfil de usuario:', err);
    }
  }, []);

  // Inicializar y escuchar cambios de sesión en Supabase Auth
  useEffect(() => {
    let mounted = true;

    async function initSession() {
      try {
        const { data: { session: initialSession }, error } = await supabase.auth.getSession();
        if (error) {
          console.warn('Aviso al recuperar sesión inicial:', error.message);
        }

        if (mounted) {
          setSession(initialSession);
          setUser(initialSession?.user ?? null);
          if (initialSession?.user) {
            await fetchProfile(initialSession.user.id, initialSession.user);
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
        } else {
          setProfile(null);
        }

        setIsLoading(false);
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const openAuthModal = () => setIsAuthModalOpen(true);
  const closeAuthModal = () => setIsAuthModalOpen(false);
  const openUsernameModal = () => setIsUsernameModalOpen(true);
  const closeUsernameModal = () => setIsUsernameModalOpen(false);

  // Iniciar sesión con Google OAuth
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

  // Enviar código PIN de 6 dígitos al correo
  const sendEmailOtp = async (email: string) => {
    try {
      const cleanEmail = email.trim().toLowerCase();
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

  // Verificar código PIN de 6 dígitos
  const verifyEmailOtp = async (email: string, token: string) => {
    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanToken = token.trim();
      const { data, error } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanToken,
        type: 'email',
      });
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

  // Cerrar sesión
  const signOut = async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      setSession(null);
      setProfile(null);
    } catch (err) {
      console.error('Error al cerrar sesión:', err);
    }
  };

  // Actualizar nombre de usuario personalizado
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
      // Verificar si ya existe en profiles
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
          full_name: profile?.full_name || user.user_metadata?.full_name || clean,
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
        openAuthModal,
        closeAuthModal,
        openUsernameModal,
        closeUsernameModal,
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
