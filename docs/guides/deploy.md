# Deploy y Rollback

## Flujo

```
dev (trabajo diario)
  → merge a main
    → Render deploya automáticamente desde main (backend)
    → Vercel deploya automáticamente desde main (frontend, fallback)
```

El frontend vive principalmente en **Cloudflare Pages** (`nbastatslan.pages.dev`),
servido como sitio estático (`output: 'export'`). Vercel queda como fallback.

## Frontend — Cloudflare Pages

### Desarrollo local (sin cambios)

```powershell
cd backend; .\venv\Scripts\python -m uvicorn main:app --host 0.0.0.0 --port 8000
cd frontend; $env:NEXT_PUBLIC_API_URL="http://localhost:8000"; pnpm dev
```

### Deploy manual (wrangler)

```powershell
cd frontend
$env:NEXT_PUBLIC_API_URL="<URL_API_RENDER>"; pnpm build
pnpm exec wrangler pages deploy out --project-name=nbastatslan
```

### Deploy automático (Git)

Dashboard de Cloudflare → Workers & Pages → nbastatslan → Settings → Builds →
conectar el repo de GitHub. Producción = rama `main`; cada PR genera preview
en `<hash>-nbastatslan.pages.dev`.

### Variables de build

| Variable | Uso |
|---|---|
| `NEXT_PUBLIC_API_URL` | URL de la API (Render en producción) |
| `NEXT_PUBLIC_CF_ANALYTICS_TOKEN` | Token de Cloudflare Web Analytics (opcional; sin él, el beacon no se renderiza) |

### Rollback (frontend)

Dashboard de Cloudflare → nbastatslan → Deployments → cualquier deploy anterior
→ **Rollback to this deployment**. Cada deploy queda versionado.

### Headers de seguridad

Con `output: 'export'` los `headers()` de `next.config.mjs` se ignoran; los
headers se definen en `frontend/public/_headers` (Pages los lee del output).

## Backend — Render

### Deploy manual

```bash
git checkout main
git merge dev
git push origin main
```

Render detecta el push y deploya solo.

### Rollback (seguro)

**Opción 1 — Desde Render (recomendado, no requiere Git):**

1. Ir a Dashboard de Render → servicio → **Deploy History**
2. Buscar la versión estable anterior
3. Click **"Deploy"** en esa versión
4. Render vuelve a correr esa versión automáticamente

**Opción 2 — Desde Git (sin --force):**

```bash
git checkout main
git log --oneline -5           # ver últimos commits
git revert <commit-hash>       # crea un nuevo commit deshaciendo el cambio
git push origin main           # Render deploya el revert
```

`git revert` no borra historia, solo la deshace de forma segura.

## Lo que NO hacemos sin preguntar

- `git reset --hard` (pierde commits)
- `git push --force` (sobrescribe historia)
- `git push --force-with-lease`
- Borrar branches directamente
- Rebase sobre main sin avisar

Cualquier operación destructiva se consulta primero con el desarrollador.
