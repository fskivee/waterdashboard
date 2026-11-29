# AGENTS.md

A static dashboard of Wallonia's water monitoring data. A Python `pipeline/` turns the raw snapshots in `data/` into JSON, and a React `frontend/` app renders that JSON. Groundwater levels are the first dataset, and more will follow.

## Before you work

- **Vocabulary**: read `GLOSSARY.md` and name code, UI copy and docs with its terms (`Station`, `Series`, `GroundwaterBody`, `depthToWater`, `status`, `stale`). When a new domain concept appears, add it to the glossary in the same change.
- **Specs**: `specs/` holds what each feature must do. Read the spec for the feature you're touching, and add a numbered spec there before starting a new dataset or feature.
- **Decisions**: `docs/adr/` records choices that are hard to reverse. Any change to how Status is computed (thresholds, reference period, minimum history, rollup) means updating or superseding ADR 0001 first.

## Conventions

- Identifiers and comments are in English. All user-facing text is in French.
- Depth to water and Groundwater level run in opposite directions: a larger depth means *less* water. State which one a variable holds in its name.
- `data/` contains raw source snapshots, committed as delivered by SPW. They change only when a new snapshot is dropped in. Fixes and cleaning belong in the pipeline, and they get logged in the import report. The one generated file is `data/meso/groundwater_bodies.geojson`, which only `fetch-groundwater-bodies` writes.
- The site is fully static: everything the browser needs comes from the pipeline output. Runtime calls to external services are limited to basemap tiles.
- Source attribution (SPW piezometric network and SPW MESO, CC-BY 4.0) stays visible in the UI footer.
- The Status logic in `pipeline/` is tested with `pytest`. Run the tests after any change to it.

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues (`fskivee/waterdashboard`), managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
