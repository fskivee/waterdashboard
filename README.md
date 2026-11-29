# Water Dashboard

A dashboard of Wallonia's water monitoring data, aimed at water managers, hydrogeologists and the public.

The first release covers **groundwater levels**. For each of the ~260 wells in the SPW piezometric network, and for each of the 34 groundwater bodies (*masses d'eau souterraine*), it shows a **Status**: how the latest complete month compares with the same month in earlier years (*très bas → très haut*). It also shows each well's full daily record.

> **Project status:** the map shows every Station coloured by its Status, with a legend and counts per class, and the Groundwater bodies as areas coloured by their own Status, with a Formation filter. Each body has its own page with its Status, class distribution and Station table. The Station pages come next. See [specs/0001-groundwater-dashboard.md](specs/0001-groundwater-dashboard.md).

## How it works

```
data/  (raw SPW snapshots: xlsx, shapefile)
  └─► pipeline/  (Python: import, reproject, compute Status)
        └─► JSON  (index + one file per station)
              └─► frontend/  (React + MapLibre + ECharts, static build)
                    └─► GitHub Pages  ·  Docker (nginx)
```

- The Status method is in [docs/adr/0001-groundwater-status-method.md](docs/adr/0001-groundwater-status-method.md).
- The domain vocabulary (French ↔ English) is in [GLOSSARY.md](GLOSSARY.md).

## Repository layout

| Path         | Contents                                          |
|--------------|---------------------------------------------------|
| `data/`      | Raw source data snapshots, committed as delivered |
| `pipeline/`  | Python data pipeline (`uv`, `pytest`)             |
| `frontend/`  | Vite + React + TypeScript front end (Vitest)      |
| `contract/`  | JSON Schema of the pipeline → web output contract |
| `specs/`     | Feature specifications                            |
| `docs/adr/`  | Architecture decision records                     |

## Getting started

You need [uv](https://docs.astral.sh/uv/) and Node.js 24 or later.

```sh
# 1. Pipeline: turn the snapshot in data/ into frontend/public/data/ (index, body areas, one detail file per Station)
cd pipeline
uv sync
uv run build-data        # --data and --out override the default paths
uv run pytest
uv run fetch-groundwater-bodies   # only to refresh data/meso/ from SPW; commit the result

# 2. Web app: serve it locally at http://localhost:5173
cd ../frontend
npm install
npm run dev
npm test                 # Vitest
npm run build            # static site in frontend/dist/, then: npm run smoke-check
npm run test:e2e         # browser check of the build (first: npx playwright install chromium)
```

The web app reads the pipeline output, so run `build-data` again after a new snapshot lands in `data/`. The output isn't committed. CI regenerates it on every push and deploys `main` to GitHub Pages (`.github/workflows/ci.yml`).

The pipeline output must match the JSON Schema in `contract/`. The pipeline validates every file it writes against that schema, and the web tests validate their fixtures against it. A change to the output starts with the schema, and a breaking change bumps `schemaVersion`.

## Data sources

- **Groundwater level network**: Service public de Wallonie (SPW), Direction des Eaux souterraines, *réseau piézométrique*. This snapshot runs to 2026-03-11.
- **Groundwater bodies (MESO)**: Service public de Wallonie (SPW), [*Masses d'eau souterraine*](https://geoportail.wallonie.be/catalogue/05ad72e3-95f8-4188-9ef2-7ac442fb30ad.html), CC-BY 4.0.
