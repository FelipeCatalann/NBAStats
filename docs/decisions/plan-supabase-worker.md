# Plan: Supabase PostgreSQL + Worker para caché persistente

**Fecha:** 20 de mayo de 2026
**Contexto:** La app carga datos directamente desde la API de NBA (`stats.nba.com`) en cada petición del usuario. Esto provoca tiempos de carga de 10-15 segundos para la vista de tendencias y 3-6 segundos para el dashboard de cada jugador. Se busca implementar una base de datos PostgreSQL (Supabase) con un worker en background que precargue los datos cada 15 minutos, eliminando los tiempos de espera del usuario y reduciendo las llamadas a la API de NBA en un ~99%.

**Stack planeado:**
- Supabase (PostgreSQL) — plan gratuito
- Worker como hilo dentro del mismo proceso de FastAPI en Render — sin costo extra
- Cache en base de datos con pre-cálculo de trending

**Beneficios esperados:**
- Trending: de 10-15s a ~20ms
- Dashboard jugador: de 3-6s a ~20ms
- Cero llamadas a API de NBA desde el frontend
- Sin costos adicionales

**Estado:** ✅ Completado

## Archivos creados/modificados

| Archivo | Descripción |
|---------|-------------|
| `migrations/001_init.sql` | Esquema SQL (players, game_logs, trending_cache, league_leaders) |
| `database.py` | Pool de conexión + todas las queries CRUD contra Supabase |
| `worker.py` | Worker en hilo que refresca datos cada 15 minutos |
| `services/nba_service.py` | + funciones `get_league_leaders_for_stat()` y `compute_trending_from_data()` |
| `main.py` | Startup: inicia pool + worker si hay Supabase. Rutas leen de DB primero, fallback a NBA API |
| `requirements.txt` | + `psycopg2-binary` |

## Pendiente
- [ ] Deploy a Render con variable `SUPABASE_DB_URL`
- [ ] Probar worker llenando datos desde Render (mejor tasa de éxito que desde IP residential)
