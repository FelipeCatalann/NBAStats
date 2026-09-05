import React from 'react';
import Link from 'next/link';
import { ShieldCheck, ArrowLeft, Lock, Database, EyeOff, UserCheck, Mail } from 'lucide-react';

export const metadata = {
  title: "Política de Privacidad | NBA Stats Feliwestt",
  description: "Política de Privacidad y tratamiento de datos para NBA Stats Feliwestt",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-hit selection:text-white">
      {/* Header */}
      <header className="border-b border-border/80 bg-background/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1 text-hit" />
            <span>Volver al Dashboard</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-hit animate-pulse" />
            <span className="text-xs font-semibold text-muted-foreground">NBA Stats Feliwestt</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        {/* Title Badge */}
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 rounded-xl bg-hit/10 text-hit border border-hit/20">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-hit">
            Transparencia y Seguridad
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-foreground mb-3">
          Política de Privacidad
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground mb-8">
          Última actualización: 5 de septiembre de 2026. Esta política describe cómo recopilamos, usamos y protegemos tu información cuando utilizas nuestra plataforma de análisis de estadísticas y player props de la NBA.
        </p>

        <div className="space-y-6">
          {/* Section 1 */}
          <section className="bg-card/70 border border-border/80 rounded-2xl p-6 sm:p-8 backdrop-blur-sm">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-lg bg-secondary text-foreground">
                <UserCheck className="w-4 h-4 text-hit" />
              </div>
              <h2 className="text-lg font-bold text-foreground">1. Datos que Recopilamos</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed mb-3">
              Para brindar una experiencia personalizada y permitirte guardar jugadores favoritos, pronósticos y configuraciones de líneas, recopilamos únicamente la información indispensable mediante el inicio de sesión oficial con **Google OAuth**:
            </p>
            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1.5 pl-2">
              <li><strong className="text-foreground">Nombre y apellido:</strong> Obtenidos de tu perfil público de Google para identificar tu cuenta.</li>
              <li><strong className="text-foreground">Correo electrónico:</strong> Proporcionado por Google para autenticar tu identidad de forma segura.</li>
              <li><strong className="text-foreground">Foto de perfil (Avatar):</strong> Para visualizar tu imagen en el encabezado de la aplicación.</li>
              <li><strong className="text-foreground">Nombre de usuario (@username):</strong> Un alias opcional elegido por ti para personalizar tu perfil dentro de la plataforma.</li>
            </ul>
            <p className="text-xs text-muted-foreground/80 mt-3 italic">
              * No solicitamos ni tenemos acceso a contraseñas, datos bancarios ni información privada de tu cuenta de Google.
            </p>
          </section>

          {/* Section 2 */}
          <section className="bg-card/70 border border-border/80 rounded-2xl p-6 sm:p-8 backdrop-blur-sm">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-lg bg-secondary text-foreground">
                <Database className="w-4 h-4 text-hit" />
              </div>
              <h2 className="text-lg font-bold text-foreground">2. Finalidad del Tratamiento de Datos</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed mb-2">
              Utilizamos los datos exclusivamente para las siguientes funciones dentro del sitio web:
            </p>
            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1.5 pl-2">
              <li>Permitir el inicio de sesión y mantener tu sesión activa entre visitas mediante almacenamiento local seguro.</li>
              <li>Almacenar y sincronizar tus configuraciones de análisis de estadísticas y líneas de apuestas.</li>
              <li>Garantizar la seguridad de la plataforma y prevenir accesos no autorizados.</li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="bg-card/70 border border-border/80 rounded-2xl p-6 sm:p-8 backdrop-blur-sm">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-lg bg-secondary text-foreground">
                <EyeOff className="w-4 h-4 text-hit" />
              </div>
              <h2 className="text-lg font-bold text-foreground">3. No Comercialización de Información</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              **NBA Stats Feliwestt jamás vende, alquila, transfiere ni comercializa tus datos personales con terceros.** Tu información no es compartida con empresas de publicidad ni casas de apuestas con fines de marketing.
            </p>
          </section>

          {/* Section 4 */}
          <section className="bg-card/70 border border-border/80 rounded-2xl p-6 sm:p-8 backdrop-blur-sm">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-lg bg-secondary text-foreground">
                <Lock className="w-4 h-4 text-hit" />
              </div>
              <h2 className="text-lg font-bold text-foreground">4. Almacenamiento y Seguridad</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed mb-2">
              Implementamos rigurosos estándares de seguridad en la nube:
            </p>
            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1.5 pl-2">
              <li>Los perfiles se almacenan en bases de datos PostgreSQL alojadas en **Supabase**, con políticas de aislamiento a nivel de fila (Row Level Security - RLS).</li>
              <li>Las sesiones se gestionan mediante tokens JWT autenticados con protocolos estándar de la industria (OAuth 2.0).</li>
              <li>Todo el tráfico entre tu navegador y nuestros servidores viaja cifrado mediante protocolos HTTPS / TLS.</li>
            </ul>
          </section>

          {/* Section 5 */}
          <section className="bg-card/70 border border-border/80 rounded-2xl p-6 sm:p-8 backdrop-blur-sm">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-lg bg-secondary text-foreground">
                <Mail className="w-4 h-4 text-hit" />
              </div>
              <h2 className="text-lg font-bold text-foreground">5. Tus Derechos y Contacto</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed mb-3">
              Tienes derecho a acceder, actualizar o solicitar la eliminación definitiva de tu cuenta y de cualquier dato asociado en cualquier momento. Puedes cerrar sesión directamente desde el menú de usuario de la plataforma.
            </p>
            <p className="text-sm text-muted-foreground">
              Para consultas relacionadas con la privacidad o para solicitar la eliminación de tu cuenta, puedes comunicarte con nosotros a través de nuestro canal oficial de soporte.
            </p>
          </section>
        </div>

        {/* Bottom return link */}
        <div className="mt-12 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-secondary border border-border/80 text-foreground font-bold text-sm hover:border-hit/50 hover:bg-secondary/80 active:scale-95 transition-all shadow-sm"
          >
            <ArrowLeft className="w-4 h-4 text-hit" />
            Volver a NBA Stats Feliwestt
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/40 py-6 text-center text-xs text-muted-foreground">
        <div className="max-w-4xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} NBA Stats Feliwestt. Todos los derechos reservados.</p>
          <div className="flex items-center gap-4">
            <Link href="/terms" className="hover:text-foreground transition-colors font-medium">
              Condiciones del Servicio
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
