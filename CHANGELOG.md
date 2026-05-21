# Changelog

Todos los cambios notables en este proyecto serán documentados en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
y este proyecto se rige por [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-05-20

### Añadido
- **Combos y Estadísticas Dinámicas:** Soporte para 7 estadísticas individuales (PTS, REB, AST, 3PM, STL, BLK, TOV) y 5 combos precalculados (PRA, PR, PA, RA, STL+BLK) calculados dinámicamente en el cliente.
- **Filtros Interactivos Avanzados:** Panel de control para segmentar partidos por localía (Todos, Casa, Fuera) y rango de muestra ajustable (últimos 5, 10, 20 o 30 juegos) en [page.tsx](file:///c:/Users/fecat/dev/ProyectoNbaStats/frontend/src/app/page.tsx).
- **Línea de Referencia Dinámica:** Línea discontinua en el gráfico [StatChart.tsx](file:///c:/Users/fecat/dev/ProyectoNbaStats/frontend/src/components/StatChart.tsx) que muestra el promedio exacto de los datos mostrados según los filtros activos.
- **Box Score Expandido:** Tabla informativa de 8 columnas estadísticas (`Min`, `Pts`, `Reb`, `Ast`, `3PM`, `Stl`, `Blk`, `Tov`) para el último partido jugado.
- **Nuevo Endpoint de API:** Endpoint `/api/players/{player_id}/games` en el backend para obtener el historial reciente con límites configurables.

### Cambiado
- **Ampliación del Historial de Partidos:** Incremento de 10 a 30 partidos cargados por defecto del backend para posibilitar el filtrado dinámico en frontend.
- **Refactorización de Servicios:** Renombrado el método del servicio en [nba_service.py](file:///c:/Users/fecat/dev/ProyectoNbaStats/backend/services/nba_service.py) de `get_player_last_10_games` a [get_player_recent_games](file:///c:/Users/fecat/dev/ProyectoNbaStats/backend/services/nba_service.py#L35).
- **Compatibilidad del API:** Modificado el endpoint `/api/players/{player_id}/last10` en [main.py](file:///c:/Users/fecat/dev/ProyectoNbaStats/backend/main.py) para heredar el retorno de 30 partidos y garantizar la retrocompatibilidad con los filtros del frontend.
