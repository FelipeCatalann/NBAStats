# Proyecto NBA Stats App (Inspirado en prop.cash)

## Visión General
El objetivo de este proyecto es construir una aplicación web de estadísticas de la NBA orientada a facilitar la toma de decisiones para apuestas deportivas (player props), tomando como principal inspiración la plataforma **prop.cash**. La aplicación busca emular y mejorar su experiencia de usuario (UX), su interfaz visual (UI), y la presentación clara de tendencias estadísticas.

## Estado Actual / Progreso (Actualizado)
Actualmente, el proyecto cuenta con un frontend y un backend funcionales con las siguientes características implementadas:
- **Página de Inicio (Líderes):** Al cargar la aplicación, se muestra un dashboard con los top 5 líderes de anotación de la temporada actual.
- **Buscador de Jugadores:** Un componente de búsqueda que permite encontrar jugadores de la NBA en tiempo real usando un endpoint del backend.
- **Dashboard del Jugador ("Player Props"):** Al seleccionar un jugador, se despliega una vista detallada:
  - **Tarjeta del Jugador:** Muestra la información básica y la fotografía del jugador.
  - **Configuración de Línea de Apuesta:** Permite modificar la línea y seleccionar la estadística a evaluar (Puntos, Rebotes, Asistencias).
  - **Gráfico Estadístico (Últimos 10 juegos):** Un gráfico de barras (usando `recharts`) que visualiza el rendimiento reciente, marcando claramente los aciertos (Over) en verde y los fallos (Under) en rojo frente a la línea establecida.
  - **Resumen Estadístico:** Calcula dinámicamente el promedio y el "Hit Rate" (porcentaje de acierto) de los últimos 10 juegos para la estadística y línea seleccionadas.
  - **Último Partido (Box Score):** Muestra un resumen detallado del rendimiento en el partido más reciente.

## Características Pendientes
- Filtros Avanzados (Head-to-Head, Local/Visitante, Descanso).
- Integración de cuotas de apuestas reales (Odds) usando The Odds API.
- Soporte para bases de datos / caché (Redis y PostgreSQL) para mejorar los tiempos de respuesta de la API de la NBA.

## Arquitectura Actual
- **Frontend:** Next.js (App Router) + React + Tailwind CSS + Lucide React + Recharts. Se ejecuta localmente en el puerto 3000.
- **Backend:** Python (FastAPI) con la librería `nba_api` para extraer datos oficiales de la NBA. Se ejecuta localmente en el puerto 8000.
- **Comunicación:** El frontend se comunica directamente con la API RESTful expuesta por FastAPI.

## APIs y Fuentes de Datos
- **nba_api (Python):** Se está utilizando esta librería en el backend para consultar:
  - Jugadores activos (búsqueda).
  - Líderes de liga (`LeagueLeaders`).
  - Historial de juegos por jugador (`PlayerGameLog`): *Configurado para extraer e integrar automáticamente tanto la **Temporada Regular** como los **Playoffs**, asegurando que los últimos 10 juegos sean siempre los más recientes.*
- *A futuro*: Integración con Balldontlie API o The Odds API.

## Estética y Diseño (UI/UX)
- **Tema:** Dark Mode con una estética premium y moderna.
- **Colores:** Paleta neutra para el fondo (grises oscuros/negros) con acentos de color verde (`hit`) para resaltar aciertos.
- **Componentes:** Tarjetas (cards) limpias con bordes definidos y transiciones suaves al hacer hover.
