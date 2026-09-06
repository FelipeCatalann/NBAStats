"use client";

import React from 'react';
import { AuthProvider } from '@/context/AuthContext';
import AuthModal from '@/components/AuthModal';
import UsernameModal from '@/components/UsernameModal';

export default function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      {children}
      <AuthModal />
      <UsernameModal />
    </AuthProvider>
  );
}
