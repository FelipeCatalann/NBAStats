# Changelog

Todos los cambios notables en este proyecto serán documentados en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
y este proyecto se rige por [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.3.0] - 2026-08-15

### Añadido
- **Migración 1.0 (GCP):** Plan completo en `migracion1.0/PLAN.md` para reemplazar Supabase + Render por Neon + Cloud Run + Cloud Scheduler ($0).
- **Endpoint `/api/cron/refresh`:** Ejecuta `refresh_all()` de forma síncrona para el patrón Cloud Scheduler. Protegido con `X-Cron-Token` (env `CRON_TOKEN`) + verificación OIDC opcional (`CRON_REQUIRE_OIDC=1`, JWT de Cloud Scheduler vía `google-auth`). Lock no bloqueante → `{"status": "already_running"}` si hay corrida en curso.
- **Docker:** `backend/Dockerfile` + `backend/.dockerignore` + `docker-compose.yml` (postgres:16 + backend con healthcheck).
- **Tests:** 8 tests nuevos de `/api/cron/refresh` (34 totales).

### Cambiado
- **Startup condicional:** El worker en thread solo arranca con `RUN_WORKER_THREAD=1` (default). Con `0`, el refresh queda a cargo de `/api/cron/refresh`.
- **`database.py`:** `DB_URL` lee `DATABASE_URL` primero (Docker/Neon), con fallback a `SUPABASE_DB_URL` (Render).

## [1.2.0] - 2026-05-21

### Añadido
- **Supabase PostgreSQL + Worker:** Cache persistente de datos NBA (players, game_logs, trending_cache, league_leaders) con worker en background que refresca cada 15 min vía hilo en FastAPI.
- **Trending con 4 niveles de cache:** Memoria (instantáneo) → trending_cache DB (6h TTL, ~500ms) → supabase_computed (batch query, ~3-4s) → NBA API (último recurso, ~6-30s).
- **Batch query optimization:** 30 queries individuales de game_logs reemplazadas por 1 query con `ROW_NUMBER() OVER (PARTITION BY player_id)`.
- **Cache en memoria:** Resultados de `supabase_computed` se cachean 5 min en RAM para respuestas <300ms en requests siguientes.
- **Test suite:** 26 tests (pytest + httpx.TestClient) con mocks de NBA API y Supabase.
- **CI pipeline:** Tests automáticos en cada push a dev/main vía GitHub Actions.
- **Seguridad:** Rate limiting (slowapi: 30-60 req/min), CORS restringido a `FRONTEND_URL`.
- **Migración de región Supabase:** De sa-east-1 (Brasil) a us-east-1 (N. Virginia) para menor latencia con Render.

### Cambiado
- **Worker:** `trending_cache` TTL de 15 min → 6 horas.
- **Endpoint `/api/trending`:** Orden de resolución: memory cache → trending_cache DB → supabase_computed → NBA API.
- **Worker:** Sesiones `curl_cffi` thread-local para evitar bloqueos entre worker y servidor.

### Arreglado
- **Tiempo de carga de trending:** Reducido de ~1.1 min a ~4.5s (frío) / ~273ms (caliente).

## [1.1.0] - 2026-05-20

### Añadido
- **Combos y Estadísticas Dinámicas:** Soporte para 7 estadísticas individuales (PTS, REB, AST, 3PM, STL, BLK, TOV) y 5 combos precalculados (PRA, PR, PA, RA, STL+BLK) calculados dinámicamente en el cliente.
- **Filtros Interactivos Avanzados:** Panel de control para segmentar partidos por localía (Todos, Casa, Fuera) y rango de muestra ajustable (últimos 5, 10, 20 o 30 juegos).
- **Línea de Referencia Dinámica:** Línea discontinua en el gráfico que muestra el promedio exacto de los datos mostrados según los filtros activos.
- **Box Score Expandido:** Tabla de 8 columnas estadísticas para el último partido jugado.
- **Nuevo Endpoint de API:** `/api/players/{player_id}/games` en el backend.

### Cambiado
- **Ampliación del Historial de Partidos:** De 10 a 30 partidos cargados por defecto.
- **Refactorización de Servicios:** Renombrado `get_player_last_10_games` a `get_player_recent_games`.
- **Compatibilidad del API:** `/api/players/{player_id}/last10` hereda retorno de 30 partidos.
