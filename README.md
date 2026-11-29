# Water Dashboard

A dashboard of Wallonia's water monitoring data, aimed at water managers, hydrogeologists and the public.

The first release covers **groundwater levels**. For each of the ~260 wells in the SPW piezometric network, and for each of the 34 groundwater bodies (*masses d'eau souterraine*), it shows a **Status**: how the latest complete month compares with the same month in earlier years (*très bas → très haut*). It also shows each well's full daily record.

> **Project status:** specification stage. The pipeline and web app are not implemented yet. See [specs/0001-groundwater-dashboard.md](specs/0001-groundwater-dashboard.md).

## How it works

```
data/  (raw SPW snapshots: xlsx, shapefile)
  └─► pipeline/  (Python: import, reproject, compute Status)
        └─► JSON  (index + one file per station)
              └─► web/  (React + MapLibre + ECharts, static build)
                    └─► GitHub Pages  ·  Docker (nginx)
```

- The Status method is in [docs/adr/0001-groundwater-status-method.md](docs/adr/0001-groundwater-status-method.md).
- The domain vocabulary (French ↔ English) is in [GLOSSARY.md](GLOSSARY.md).

## Repository layout

| Path         | Contents                                          |
|--------------|---------------------------------------------------|
| `data/`      | Raw source data snapshots, committed as delivered |
| `pipeline/`  | Python data pipeline (`uv`, `pytest`), planned    |
| `web/`       | Vite + React + TypeScript front end, planned      |
| `specs/`     | Feature specifications                            |
| `docs/adr/`  | Architecture decision records                     |

## Data sources

- **Groundwater level network**: Service public de Wallonie (SPW), Direction des Eaux souterraines, *réseau piézométrique*. This snapshot runs to 2026-03-11.
- **Groundwater bodies (MESO)**: Service public de Wallonie (SPW), [*Masses d'eau souterraine*](https://geoportail.wallonie.be/catalogue/05ad72e3-95f8-4188-9ef2-7ac442fb30ad.html), CC-BY 4.0.
