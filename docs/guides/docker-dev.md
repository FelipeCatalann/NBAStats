# Guía: Desarrollo local con Docker

**Cómo trabajar día a día con el stack local (postgres en Docker + backend/frontend en tu PC).**

---

## Concepto general

En desarrollo diario, Docker corre **solo la base de datos**. El backend y el frontend corren directo en tu PC con auto-recarga (se reinician solos al guardar cambios de código).

```
Docker (lo "aburrido")              Tu PC (lo que desarrollas)
┌────────────────────────┐          ┌────────────────────────────────┐
│ docker compose up db   │          │ Terminal 2: backend FastAPI    │
│ postgres:16            │ ◄──────► │   uvicorn --reload             │
│ puerto 5432            │          │ Terminal 3: frontend Next.js   │
└────────────────────────┘          │   pnpm dev (hot reload)        │
                                    └────────────────────────────────┘
```

**Regla práctica:**

| Situación | Qué corres |
|---|---|
| Desarrollo diario (cambios Python/visuales) | Solo `db` en Docker + backend con `--reload` |
| Chequeo final antes de desplegar ("como producción") | `docker compose up --build` (todo en contenedores)) |

---

## Desarrollo diario (opción estándar)

### Terminal 1 — Base de datos (única pieza en Docker)

```powershell
cd C:\Users\fecat\dev\ProyectoNbaStats
docker compose up db
```

- Levanta postgres:16 en `localhost:5432`
- Usuario: `postgres` / Contraseña: `postgres` / Base: `nba`
- **Los datos viven en el volumen `pgdata`**: puedes cerrar y abrir Docker mil veces, los datos sobreviven

### Terminal 2 — Backend con auto-recarga

```powershell
cd C:\Users\fecat\dev\ProyectoNbaStats\backend
$env:DATABASE_URL="postgresql://postgres:postgres@localhost:5432/nba"
$env:RUN_WORKER_THREAD="0"
.\venv\Scripts\python -m uvicorn main:app --reload --port 8000
```

- `--reload`: al guardar cualquier archivo `.py`, el servidor se reinicia solo (1-2s)
- `RUN_WORKER_THREAD=0`: desactiva el worker (evita llamadas a la API NBA con timeouts desde tu IP residencial mientras desarrollas). Quítalo si quieres probar el worker
- Verifica en: http://localhost:8000/api/health → `{"status": "ok", "supabase": true}`

### Terminal 3 — Frontend

```powershell
cd C:\Users\fecat\dev\ProyectoNbaStats\frontend
pnpm dev
```

- Hot reload: guardas un `.tsx` y el navegador se actualiza solo
- Abre: http://localhost:3000

---

## Chequeo "como producción" (Docker completo)

Antes de desplegar, verifica que todo funciona igual que correrá en la nube:

```powershell
cd C:\Users\fecat\dev\ProyectoNbaStats
docker compose up --build
```

- Levanta **postgres + backend** en contenedores (el backend usa la misma imagen Docker que se despliega a producción)
- Cambios de código requieren reconstruir: `Ctrl+C` → `docker compose up --build`
- Verifica: http://localhost:8000/api/health

**Nota:** con todo en Docker, los cambios de backend NO se reflejan al guardar — la imagen copia el código al construirse. Ese es el costo de fidelidad total con producción.

---

## Datos: cómo se llenan y cómo se mantienen

- La base arranca **vacía**. Se llena de dos formas:
  1. **Worker** (llamadas a la API NBA): lento desde IP residencial (muchos timeouts), mejor desde la nube
  2. **Migración desde Supabase** con `pg_dump` + `psql`:
     ```powershell
     pg_dump "<SUPABASE_DB_URL>" --no-owner --no-privileges -f dump.sql
     Get-Content dump.sql | docker compose exec -T db psql -U postgres -d nba
     ```
- El volumen `pgdata` persiste aunque borres contenedores

### Comandos útiles de datos

```powershell
# Contar registros (jugadores, partidos)
docker compose exec db psql -U postgres -d nba -c "SELECT (SELECT COUNT(*) FROM players) AS jugadores, (SELECT COUNT(*) FROM game_logs) AS partidos;"

# Ver últimos partidos de un jugador (orden cronológico correcto)
docker compose exec db psql -U postgres -d nba -c "SELECT game_date, matchup, pts FROM game_logs WHERE player_id=1641705 ORDER BY TO_DATE(game_date, 'Mon DD, YYYY') DESC LIMIT 10;"

# Resetear la base de datos por completo (borra TODO)
docker compose down -v
```

### Resetear solo la app (conservando datos)

```powershell
docker compose restart backend
```

---

## Problemas conocidos

| Síntoma | Causa | Solución |
|---|---|---|
| `Error getting gamelog ... curl: (28) timeout` | API NBA bloquea IPs residenciales | Normal en local; los retries cada ciclo completan lo que falta. En producción (nube) casi no ocurre |
| Partidos aparecen en orden raro | (Corregido) `game_date` es texto; las queries usan `TO_DATE()` | — |
| Backend no conecta a la DB | `DATABASE_URL` no seteada en la sesión | Re-ejecuta el `$env:DATABASE_URL=...` de la Terminal 2 (solo vive en esa terminal) |
| Puerto 5432 ocupado | Otro postgres corriendo en el PC | Deten el otro servicio o cambia el puerto en `docker-compose.yml` |

---

## Relación con producción

| Local (desarrollo) | Producción actual |
|---|---|
| postgres en contenedor Docker | Supabase (Postgres administrado) |
| Backend local con `--reload` | Render (backend FastAPI + worker) |
| Frontend `pnpm dev` | Vercel |

La app lee la variable `DATABASE_URL` primero; solo si no existe cae a `SUPABASE_DB_URL` (ver `backend/database.py`). Por eso el mismo código funciona en ambos mundos.
