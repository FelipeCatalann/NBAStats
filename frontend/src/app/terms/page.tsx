import React from 'react';
import Link from 'next/link';
import { FileText, ArrowLeft, AlertTriangle, Scale, ShieldAlert, BookOpen, CheckCircle } from 'lucide-react';

export const metadata = {
  title: "Condiciones del Servicio | NBA Stats Feliwestt",
  description: "Términos y condiciones de uso para NBA Stats Feliwestt",
};

export default function TermsPage() {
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
            <FileText className="w-5 h-5" />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-hit">
            Términos de Uso
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-foreground mb-3">
          Condiciones del Servicio
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground mb-8">
          Última actualización: 5 de septiembre de 2026. Por favor lee atentamente estas condiciones antes de utilizar la plataforma NBA Stats Feliwestt.
        </p>

        <div className="space-y-6">
          {/* Section 1 */}
          <section className="bg-card/70 border border-border/80 rounded-2xl p-6 sm:p-8 backdrop-blur-sm">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-lg bg-secondary text-foreground">
                <BookOpen className="w-4 h-4 text-hit" />
              </div>
              <h2 className="text-lg font-bold text-foreground">1. Naturaleza del Servicio</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              **NBA Stats Feliwestt** es una plataforma de analítica visual y estadística deportiva diseñada para estudiar el rendimiento de jugadores de baloncesto de la National Basketball Association (NBA). Todas las métricas, clasificaciones de tendencia, porcentajes de acierto (*hit rate*) y promedios son generados de forma automática con fines estrictamente informativos, de entretenimiento y estadísticos.
            </p>
          </section>

          {/* Section 2 */}
          <section className="bg-card/70 border border-border/80 rounded-2xl p-6 sm:p-8 backdrop-blur-sm">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-lg bg-secondary text-destructive">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <h2 className="text-lg font-bold text-foreground">2. Descargo de Responsabilidad sobre Apuestas Deportivas</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed mb-3">
              **Este sitio web NO es una casa de apuestas, operador de juego ni intermediario financiero.** No aceptamos ni gestionamos apuestas con dinero real de ningún tipo.
            </p>
            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1.5 pl-2">
              <li>Las referencias a líneas de proposición de jugadores (*player props*) u over/under son meramente referenciales para el análisis estadístico histórico.</li>
              <li>El rendimiento pasado de un jugador no garantiza resultados futuros en ningún partido.</li>
              <li>El usuario asume la responsabilidad exclusiva de cualquier decisión personal o económica que tome en plataformas de apuestas externas. Promovemos el juego responsable y moderado.</li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="bg-card/70 border border-border/80 rounded-2xl p-6 sm:p-8 backdrop-blur-sm">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-lg bg-secondary text-foreground">
                <CheckCircle className="w-4 h-4 text-hit" />
              </div>
              <h2 className="text-lg font-bold text-foreground">3. Cuentas de Usuario y Google OAuth</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed mb-2">
              Al iniciar sesión con tu cuenta de Google:
            </p>
            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1.5 pl-2">
              <li>Te comprometes a utilizar información verídica y a mantener la confidencialidad del acceso a tu cuenta personal de Google.</li>
              <li>No debes realizar conductas maliciosas, intentos de sobrecarga deliberada (*scraping* abusivo o denegación de servicio) contra las APIs de la plataforma.</li>
              <li>Nos reservamos el derecho de suspender o restringir el acceso a cuentas que vulneren la seguridad o estabilidad del servicio.</li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="bg-card/70 border border-border/80 rounded-2xl p-6 sm:p-8 backdrop-blur-sm">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-lg bg-secondary text-foreground">
                <Scale className="w-4 h-4 text-hit" />
              </div>
              <h2 className="text-lg font-bold text-foreground">4. Propiedad Intelectual y Fuentes de Datos</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Las marcas comerciales, logotipos, nombres de equipos y fotografías de jugadores de la NBA son propiedad exclusiva de la National Basketball Association y de sus respectivas franquicias. Se muestran en esta plataforma únicamente con propósitos informativos, editoriales y estadísticos bajo el principio de uso legítimo.
            </p>
          </section>

          {/* Section 5 */}
          <section className="bg-card/70 border border-border/80 rounded-2xl p-6 sm:p-8 backdrop-blur-sm">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-lg bg-secondary text-foreground">
                <ShieldAlert className="w-4 h-4 text-hit" />
              </div>
              <h2 className="text-lg font-bold text-foreground">5. Limitación de Responsabilidad</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              El servicio se proporciona &quot;tal cual&quot; (&quot;as is&quot;) según disponibilidad. Aunque nos esforzamos por mantener la precisión y actualidad de las estadísticas conectadas con las fuentes oficiales de la NBA, no garantizamos la ausencia total de retrasos temporales o errores en la transmisión de datos de partidos en vivo.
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
            <Link href="/privacy" className="hover:text-foreground transition-colors font-medium">
              Política de Privacidad
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
