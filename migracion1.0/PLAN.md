# Migración 1.0 — Worker a cron en GCP (Cloud Run + Cloud Scheduler + Neon)

**Fecha:** 2026-08-15
**Objetivo:** Reemplazar Supabase + Render por un stack $0 con Docker: Neon (Postgres) + Cloud Run (backend) + Vercel (frontend). El worker de 15 min pasa a un endpoint `/api/cron/refresh` ejecutado por Cloud Scheduler cada 60 min.

## Regla de ejecución
- **Todos los comandos los ejecuta el usuario** en su terminal (PowerShell). El agente solo prepara archivos y guía los pasos uno a uno, nunca ejecuta Docker/GCP de forma automática.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Presupuesto | $0 estricto (free tiers) |
| Hosting backend | Google Cloud Run (escala a cero) |
| Base de datos | Neon (Postgres serverless, free tier 0.5GB) |
| Frontend | Se queda en Vercel |
| Seguridad cron | OIDC (service account) + `X-Cron-Token` como segunda capa |
| Frecuencia | Cada 60 min (`0 * * * *`) |
| Deploy | Docker push manual a Artifact Registry |
| Datos | Migración con `pg_dump` desde Supabase |

## Fase 0 — Prerequisitos GCP

1. Instalar y autenticar `gcloud CLI`
2. Crear proyecto en Google Cloud + activar facturación (tarjeta para verificación, no se cobra)
3. Configurar **alerta de presupuesto de $1** (facturación → presupuestos y alertas)
4. Habilitar APIs:
   ```powershell
   gcloud services enable run.googleapis.com artifactregistry.googleapis.com cloudscheduler.googleapis.com
   ```
5. Crear repo en Artifact Registry:
   ```powershell
   gcloud artifacts repositories create nba-api --repository-format=docker --location=<REGION> --description="NBA API images"
   ```
6. Crear base en **Neon** (neon.tech, free tier) y migrar datos:
   ```powershell
   pg_dump "<SUPABASE_DB_URL>" --no-owner --no-privileges -f dump.sql
   psql "<NEON_DATABASE_URL>" -f dump.sql
   ```

## Fase 1 — Cambios de código

### Archivos nuevos
- `backend/Dockerfile` — imagen python:3.10-slim + uvicorn
- `backend/.dockerignore` — excluye venv, .env, tests, logs
- `docker-compose.yml` — postgres:16 + backend (dev local)
- `backend/tests/test_cron.py` — tests del endpoint cron

### Archivos modificados
- `backend/main.py`:
  - `refresh_lock = threading.Lock()` global
  - Endpoint `GET /api/cron/refresh`:
    - Verifica OIDC JWT (`google-auth` → `verify_oauth2_token`, audience = URL del servicio)
    - Verifica header `X-Cron-Token` contra env `CRON_TOKEN`
    - Lock no bloqueante → `200 {"status": "already_running"}` si hay corrida en curso
    - Ejecuta `worker.refresh_all()` → `{"status": "ok", "elapsed_s": N}`
  - Startup: thread solo si `RUN_WORKER_THREAD=1` (default; Render/local intactos)
- `backend/requirements.txt` — añadir `google-auth`

## Fase 2 — Imagen Docker

```powershell
docker build -t <REGION>-docker.pkg.dev/<PROYECTO>/nba-api/nba-api:v1 .\backend
gcloud auth configure-docker <REGION>-docker.pkg.dev
docker push <REGION>-docker.pkg.dev/<PROYECTO>/nba-api/nba-api:v1
```

## Fase 3 — Deploy Cloud Run

```powershell
gcloud run deploy nba-api --image=<IMAGEN> --port=8000 `
  --timeout=3600s --max-instances=1 --min-instances=0 `
  --memory=512Mi --cpu=1 --allow-unauthenticated `
  --set-env-vars DATABASE_URL=<NEON_DATABASE_URL>,CRON_TOKEN=<SECRETO>,RUN_WORKER_THREAD=0,ENVIRONMENT=production
```

### Parámetros y por qué
| Parámetro | Valor | Motivo |
|---|---|---|
| `--timeout=3600s` | 60 min (máx) | El refresh puede tardar 30-40 min en el primer ciclo |
| `--max-instances=1` | 1 | El lock en memoria solo es efectivo con 1 instancia |
| `--min-instances=0` | 0 | Escala a cero → costo $0 |
| `--memory=512Mi` | 512MB | Suficiente para pandas + 5 threads; subir a 1GB solo si hay OOM |
| `--allow-unauthenticated` | sí | El frontend (Vercel) consume la API públicamente |

## Fase 4 — Cloud Scheduler

1. Crear service account para OIDC:
   ```powershell
   gcloud iam service-accounts create scheduler-sa --display-name="Cloud Scheduler invoker"
   ```
2. Otorgar `roles/run.invoker` sobre el servicio:
   ```powershell
   gcloud run services add-iam-policy-binding nba-api `
     --member=serviceAccount:scheduler-sa@<PROYECTO>.iam.gserviceaccount.com `
     --role=roles/run.invoker
   ```
3. Crear el job (cada 60 min):
   ```powershell
   gcloud scheduler jobs create http nba-refresh `
     --schedule="0 * * * *" `
     --uri=<URL_CLOUD_RUN>/api/cron/refresh `
     --http-method=GET `
     --oidc-service-account-email=scheduler-sa@<PROYECTO>.iam.gserviceaccount.com `
     --oidc-token-audience=<URL_CLOUD_RUN>/api/cron/refresh `
     --headers="X-Cron-Token=<SECRETO>"
   ```

## Fase 5 — Verificación y transición

1. Probar el endpoint manualmente:
   ```powershell
   curl -H "X-Cron-Token: <SECRETO>" <URL_CLOUD_RUN>/api/cron/refresh
   ```
   (para OIDC manual: `gcloud auth print-identity-token` y enviarlo como Bearer)
2. Revisar logs de Cloud Run en la primera corrida del Scheduler
3. Confirmar `/api/trending` respondiendo con `source: trending_cache`
4. Apuntar Vercel a la nueva URL: `NEXT_PUBLIC_API_URL=<URL_CLOUD_RUN>`
5. Una vez estable: desactivar Render (y opcionalmente `RUN_WORKER_THREAD=0` ya está en producción)

## Costo esperado

- **Típico: $0.00/mes** (escala a cero entre crons; CPU solo se factura durante requests)
- **Peor caso: ~$0.2-0.5/mes** (memoria idle entre crons)
- Protección: alerta de presupuesto de $1

## Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| First cycle > 60 min (timeout Cloud Run) | Datos ya migrados con pg_dump → primer ciclo rápido |
| Cloud Scheduler reintenta y duplica | Lock no bloqueante → `already_running` |
| Multi-instancia rompe lock en memoria | `--max-instances=1` |
| OOM con pandas en 512MB | Subir a 1GB si se observa en logs |
| Cold start 3-5s tras inactividad | Imperceptible para uso personal |

## Nota futura (evolución profesional)

Si algún día se necesitan jobs de larga duración con $0 absoluto: **Cloud Run Jobs + Eventarc + Pub/Sub**, con Cloud Scheduler disparando ejecuciones. Documentado para referencia.
