# Deploy y Rollback

## Flujo

```
dev (trabajo diario)
  → merge a main
    → Render deploya automáticamente desde main
```

## Deploy manual

```bash
git checkout main
git merge dev
git push origin main
```

Render detecta el push y deploya solo.

## Rollback (seguro)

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
