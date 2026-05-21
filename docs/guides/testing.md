# Plan de Tests: NBA Stats

## Stack

| Capa | Herramienta | Archivos |
|------|------------|----------|
| Backend | `pytest` + `httpx.TestClient` + `pytest-cov` | `backend/tests/*.py` |
| Smoke | Script powershell con `curl` | `scripts/smoke-test.ps1` |
| E2E | Playwright | `frontend/e2e/*.spec.ts` |

## Estructura

```
backend/tests/
├── conftest.py              # Fixtures globales
├── test_health.py           # GET /api/health
├── test_players.py          # /api/players/search, /api/players/{id}/games
├── test_leaders.py          # /api/leaders
├── test_trending.py         # /api/trending
└── test_nba_service.py      # Unit tests: search, trending, leaders

scripts/
└── smoke-test.ps1           # Verifica endpoints después de deploy

frontend/e2e/
└── home.spec.ts             # Playwright: carga homepage, navega stats
```

## Matriz de pruebas

| Tipo | Qué prueba | Dónde corre | Depende de deploy |
|------|-----------|-------------|-------------------|
| Unit | `search_players()`, `get_trending_for_stat()`, `compute_trending_from_data()` mockeando NBA API | Local (`pytest`) | No |
| API (integración) | Endpoints FastAPI con TestClient, mockeando DB | Local (`pytest`) | No |
| Smoke | Health + trending + leaders contra URL real | CI o manual post-deploy | Sí |
| E2E | Carga de homepage, clics en navbar, respuesta de cards | Local (`pnpm exec playwright test`) | Sí (necesita backend + frontend corriendo) |

## Lo que NO incluye

- Tests de worker (depende de Supabase y NBA API real — difícil de mockear)
- Tests de base de datos real (no se crea DB de testing)
- Tests de frontend unitarios (Jest/Vitest — requiere config adicional)
- Coverage mínimo exigido (solo se mide sin umbral)

## Comandos

```bash
# Backend
cd backend
pip install pytest httpx pytest-cov
python -m pytest tests/ -v --cov=services --cov=main

# Smoke
.\scripts\smoke-test.ps1 -Url "https://tuapp.onrender.com"

# Frontend E2E (requiere backend + frontend corriendo)
cd frontend
pnpm add -D @playwright/test
pnpm exec playwright test
```

## CI / GitHub Actions

El workflow está definido en `.github/workflows/tests.yml`.

Se ejecuta automáticamente en cada `push` a `dev` o `main`, y en cada PR a `main`:

```
push a dev/main o PR → GitHub Actions
  → setup Python 3.10
  → pip install -r requirements.txt + pytest
  → pytest tests/ -v --cov
  → upload coverage report como artifact
```

Resultado visible en la pestaña **Actions** del repositorio en GitHub.
Badge de estado (agregar a `README.md`):

```
[![Tests](https://github.com/CATALAN-Okayge/NBAStats/actions/workflows/tests.yml/badge.svg)](https://github.com/CATALAN-Okayge/NBAStats/actions/workflows/tests.yml)
```
