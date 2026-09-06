"use client";

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { X, Mail, KeyRound, ArrowLeft, ArrowRight, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, signInWithGoogle, sendEmailOtp, verifyEmailOtp } = useAuth();

  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);

  const otpInputsRef = useRef<(HTMLInputElement | null)[]>([]);

  // Reiniciar estado al cerrar
  useEffect(() => {
    if (!isAuthModalOpen) {
      setStep('email');
      setEmail('');
      setOtp(['', '', '', '', '', '']);
      setError(null);
      setSuccessMsg(null);
      setCountdown(0);
      setIsLoading(false);
    }
  }, [isAuthModalOpen]);

  // Temporizador para reenvío de PIN
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  // Manejar tecla Escape para cerrar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isAuthModalOpen) {
        closeAuthModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAuthModalOpen, closeAuthModal]);

  // Bloquear scroll del fondo mientras el modal está abierto
  useEffect(() => {
    if (isAuthModalOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isAuthModalOpen]);

  if (!isAuthModalOpen) return null;

  // Enviar código PIN al correo
  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setError('Por favor ingresa una dirección de correo electrónico válida.');
      return;
    }

    setIsLoading(true);
    const { error: sendError } = await sendEmailOtp(cleanEmail);
    setIsLoading(false);

    if (sendError) {
      setError(sendError.message || 'No fue posible enviar el código. Intenta nuevamente.');
      return;
    }

    setStep('otp');
    setCountdown(60);
    setSuccessMsg(`Enviamos un PIN de 6 dígitos a ${cleanEmail}`);
    setTimeout(() => {
      otpInputsRef.current[0]?.focus();
    }, 100);
  };

  // Reenviar PIN
  const handleResendOtp = async () => {
    if (countdown > 0 || isLoading) return;
    await handleSendOtp();
  };

  // Manejar entrada en cada casilla del PIN
  const handleOtpChange = (index: number, val: string) => {
    const char = val.replace(/[^0-9]/g, '').slice(-1);
    const newOtp = [...otp];
    newOtp[index] = char;
    setOtp(newOtp);

    // Auto avanzar al siguiente casillero
    if (char && index < 5) {
      otpInputsRef.current[index + 1]?.focus();
    }

    // Si se completaron los 6 dígitos, verificar automáticamente
    if (char && index === 5 && newOtp.every((digit) => digit !== '')) {
      handleVerifyOtp(undefined, newOtp.join(''));
    }
  };

  // Teclas especiales en casilleros (Backspace, flechas)
  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!otp[index] && index > 0) {
        otpInputsRef.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpInputsRef.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      otpInputsRef.current[index + 1]?.focus();
    }
  };

  // Pegar código completo de 6 dígitos
  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 6);
    if (!pasted) return;

    const newOtp = [...otp];
    for (let i = 0; i < pasted.length; i++) {
      newOtp[i] = pasted[i];
    }
    setOtp(newOtp);

    const nextIndex = Math.min(pasted.length, 5);
    otpInputsRef.current[nextIndex]?.focus();

    if (pasted.length === 6) {
      handleVerifyOtp(undefined, pasted);
    }
  };

  // Verificar código PIN
  const handleVerifyOtp = async (e?: React.FormEvent, tokenToVerify?: string) => {
    if (e) e.preventDefault();
    setError(null);

    const token = tokenToVerify || otp.join('');
    if (token.length !== 6) {
      setError('Por favor ingresa los 6 dígitos del PIN.');
      return;
    }

    setIsLoading(true);
    const { error: verifyError } = await verifyEmailOtp(email, token);
    setIsLoading(false);

    if (verifyError) {
      setError('El PIN es inválido o ha expirado. Verifica el código e intenta nuevamente.');
      return;
    }

    closeAuthModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md select-none animate-in fade-in duration-200">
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
        className="relative w-full max-w-md bg-[#0c1015] border border-border/80 rounded-3xl p-6 sm:p-8 shadow-2xl text-foreground overflow-hidden z-10 animate-in zoom-in-95 duration-200"
      >
        {/* Subtle accent glow */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-hit/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-hit/10 rounded-full blur-3xl pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={closeAuthModal}
          className="absolute top-5 right-5 p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
          aria-label="Cerrar ventana"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <h2 id="auth-modal-title" className="text-2xl font-black text-foreground tracking-tight">
            NBA Stats Feliwestt
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1.5 leading-relaxed">
            {step === 'email' 
              ? 'Ingresa tu correo para recibir tu PIN de acceso o continúa con Google.' 
              : 'Ingresa el PIN de 6 dígitos que enviamos a tu correo para acceder.'}
          </p>
        </div>

        {/* Mensajes de Alerta / Éxito */}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center gap-2.5 text-xs text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* PASO 1: Formulario de Correo */}
        {step === 'email' ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-muted-foreground mb-1.5">
                Correo Electrónico
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  required
                  autoFocus
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-secondary/70 border border-border focus:border-hit focus:ring-1 focus:ring-hit outline-none text-foreground text-sm transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !email.trim()}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-hit hover:bg-hit/90 text-hit-foreground font-bold text-sm transition-all shadow-md active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-background border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Continuar</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {/* Separador */}
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border/80" />
              </div>
              <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
                <span className="bg-[#0c1015] px-3 text-muted-foreground font-semibold">o también</span>
              </div>
            </div>

            {/* Google OAuth Button */}
            <button
              type="button"
              onClick={() => signInWithGoogle()}
              className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl bg-white text-gray-900 hover:bg-gray-100 font-bold text-sm transition-all shadow-sm active:scale-[0.98] cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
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
          </form>
        ) : (
          /* PASO 2: Verificación de PIN de 6 dígitos */
          <form onSubmit={(e) => handleVerifyOtp(e)} className="space-y-4">
            {/* Mensaje destacado avisando que ponga el código que le llega al correo */}
            <div className="p-4 rounded-2xl bg-secondary/70 border border-hit/30 text-center space-y-1.5">
              <div className="w-10 h-10 rounded-xl bg-hit/15 text-hit flex items-center justify-center mx-auto mb-1 border border-hit/30">
                <Mail className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-foreground">
                Revisa tu correo electrónico
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Ingresa el código PIN de 6 dígitos que enviamos a <span className="font-bold text-foreground">{email}</span> para completar tu acceso:
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-hit" />
                  <span>Código de 6 dígitos</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setStep('email');
                    setError(null);
                    setSuccessMsg(null);
                  }}
                  className="text-xs text-muted-foreground hover:text-hit flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span>Cambiar correo</span>
                </button>
              </div>

              {/* Casilleros de 6 dígitos */}
              <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => {
                      otpInputsRef.current[index] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                    onPaste={handleOtpPaste}
                    className="w-full h-12 sm:h-14 text-center text-xl sm:text-2xl font-black rounded-xl bg-secondary/80 border border-border focus:border-hit focus:ring-2 focus:ring-hit/40 outline-none text-foreground transition-all"
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || otp.some((d) => !d)}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-hit hover:bg-hit/90 text-hit-foreground font-bold text-sm transition-all shadow-md active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-background border-t-transparent rounded-full animate-spin" />
              ) : (
                <span>Verificar e Ingresar</span>
              )}
            </button>

            {/* Reenviar PIN */}
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={countdown > 0 || isLoading}
                className="text-xs text-muted-foreground hover:text-foreground font-medium disabled:opacity-50 disabled:pointer-events-none transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                {countdown > 0 ? (
                  <span>Reenviar PIN en {countdown}s</span>
                ) : (
                  <span className="underline underline-offset-2">¿No recibiste el PIN? Reenviar</span>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Legal micro-copy */}
        <p className="text-[11px] text-center text-muted-foreground leading-relaxed px-2 mt-6">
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
  );
}
