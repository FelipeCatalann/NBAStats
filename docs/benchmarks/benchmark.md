# Benchmark de Velocidad

**Fecha:** 20 de mayo de 2026
**Entorno:** Local (IP residential, Windows 10)

## Mediciones actuales

| Endpoint | Tiempo | Fuente |
|----------|--------|--------|
| `/api/trending?stat=pts&sample=10&limit=5` | ~6.1s | NBA API directa (fallback) |
| `/api/players/{id}/games` | 3-6s | NBA API directa |
| `/api/leaders` | ~2s | NBA API directa |
| `/api/players/search?q=lebron` | <1s | nba_api (cache local) |
| `/api/health` | <100ms | Sin llamadas externas |

## Notas

- La DB de Supabase está conectada pero vacía (el worker no ha completado un ciclo exitoso desde IP residential por rate limiting).
- Cuando el worker logre poblar Supabase (desde Render u otro entorno), se actualizarán las métricas con los nuevos tiempos de ~20ms.
