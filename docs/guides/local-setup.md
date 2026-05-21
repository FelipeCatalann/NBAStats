# Inicio Local

_Instrucciones probadas y funcionales de la sesión del 20 de mayo de 2026._

## Requisitos previos

- Python 3.10 (venv creado en `backend\venv\`)
- Node.js 18+ con `pnpm` instalado globalmente
- Frontend con dependencias instaladas al menos una vez (`pnpm install`)
- Supabase: proyecto creado y connection string disponible

## 1. Backend (FastAPI)

Abrir **Terminal 1** (Windows PowerShell):

```powershell
cd C:\Users\fecat\dev\ProyectoNbaStats
$env:SUPABASE_DB_URL="postgresql://postgres.yslfhtsxsaburudtnpfg:[PASSWORD]@aws-1-sa-east-1.pooler.supabase.com:6543/postgres"
cd backend
venv\Scripts\python -m uvicorn main:app --host 0.0.0.0 --port 8000
```

Reemplazar `[PASSWORD]` por la contraseña real del proyecto Supabase.

Al iniciar correctamente verás:

```
[DB] Migration applied
[Worker] Starting data refresh...
[App] Worker thread started with Supabase
```

**Nota:** La variable `$env:SUPABASE_DB_URL` solo dura en la terminal actual. Si cierras la terminal, debes volver a setearla.

### Verificar backend

```powershell
curl.exe http://localhost:8000/api/health
# Debe retornar: {"status":"ok","supabase":true}
```

### Sin Supabase (modo lento)

Si no configuras `SUPABASE_DB_URL`, la app funciona igual pero usando la API directa de NBA:

```powershell
cd backend
venv\Scripts\python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Las requests tardan 3-15s y no hay worker ni caché persistente.

## 2. Frontend (Next.js)

Abrir **Terminal 2** (cualquier shell):

```powershell
cd C:\Users\fecat\dev\ProyectoNbaStats\frontend
npx next dev
```

Abrir http://localhost:3000 en el navegador.

**Importante:** El backend debe estar corriendo antes de abrir el frontend.

## Variables de entorno

| Variable | Obligatoria | Descripción |
|----------|-------------|-------------|
| `SUPABASE_DB_URL` | No | Connection string de Supabase. Sin ella, usa NBA API directa |
| `ENVIRONMENT` | No | `"production"` oculta docs. Por defecto: `"development"` |
