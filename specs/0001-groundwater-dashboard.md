# Spec 0001: Groundwater dashboard (release 1)

The vocabulary is in [GLOSSARY.md](../GLOSSARY.md). The Status method is fixed by [ADR 0001](../docs/adr/0001-groundwater-status-method.md).

## Problem Statement

Wallonia's groundwater monitoring network (about 260 Stations) produces long daily Series of Depth to water, but they reach managers as one spreadsheet per well plus a separate shapefile. To answer a simple question like "is groundwater low right now, and where?", a water manager or hydrogeologist has to open dozens of files, compare each well with its own past by hand, and mentally group wells by Groundwater body. The public and local authorities have no readable view at all. Raw depths can't be compared between wells, because a 40 m depth is normal in one aquifer and alarming in another, and a larger number means *less* water, which confuses non-specialists.

## Solution

A static, French-language web dashboard built from the SPW data snapshots. It shows:

- a **map** of Wallonia with every Groundwater body and Station coloured by its **Status**, which ranks the latest complete month against the same month in that Station's earlier years (*très bas → très haut*);
- a **Groundwater body page** that summarises the Status of all its Stations;
- a **Station page** with the full Series, the current year drawn against that Station's historical monthly band, and the well's technical details.

A re-runnable pipeline turns each new data snapshot into the site's data. The site is published on GitHub Pages first, and later as a Docker image on a home server.

## User Stories

### Overview and map
1. As a water manager, I want to open the dashboard and immediately see the overall groundwater situation for Wallonia, so that I can tell in seconds whether there is a drought concern.
2. As a water manager, I want to see the As-of date prominently, so that I know how recent the data is.
3. As a water manager, I want summary counts of Stations per Status class, so that I can tell the overall situation at a glance. Stale Stations are counted apart, as *obsolète*, so old readings don't weigh on the current picture.
4. As a water manager, I want summary counts of Groundwater bodies per Status class, so that I can report at the regulatory level.
5. As a viewer, I want Groundwater bodies drawn as areas coloured by their Status, so that I can see regional patterns.
6. As a viewer, I want Stations drawn as dots coloured by their Status, so that I can see local variation within a body.
7. As a hydrogeologist, I want to filter the map by Formation, so that stacked Groundwater bodies stop hiding each other.
8. As a viewer, I want "all formations" as the default, so that the first view is complete.
9. As a viewer, I want hovering a Groundwater body to highlight it and show its name, code and Status, so that I can identify it without leaving the map.
10. As a viewer, I want hovering a Station to show its name, code, Status and last measurement date, so that I can identify it quickly.
11. As a viewer, I want to click a Station or a body to open its page, so that I can drill down.
12. As a viewer, I want a legend explaining the Status colours, including the grey for Insufficient history and the faded look of Stale Stations, so that I read the map correctly.
13. As a viewer, I want Stale Stations shown faded in the colour of their last Status, so that I don't mistake old information for current information.
14. As a viewer, I want a searchable list of Stations and bodies by name, code or commune, so that I can find "my" well without hunting on the map.
15. As a member of the public, I want the Status shown with plain French words (*très bas, bas, normal, haut, très haut*), so that I understand it without hydrogeology training.
16. As a viewer, I want the dashboard to work on a phone, so that I can check it in the field.

### Groundwater body page
17. As a water manager, I want to see a body's official name, code, Formation and hydrographic district, so that I know exactly which regulatory unit I'm looking at.
18. As a water manager, I want to see the body's Status and the median percentile it comes from, so that I understand how strong the signal is.
19. As a water manager, I want to see how the body's Stations are spread across Status classes (e.g. "12 normal, 5 low, 2 very low"), with Stale Stations counted apart as on the overview, so that I can tell whether the median hides disagreement.
20. As a water manager, I want "insufficient data" shown when fewer than 3 non-Stale Stations are usable, so that I don't over-trust a single well.
21. As a hydrogeologist, I want a table of the body's Stations with their Status, percentile, last measurement date and Stale flag, so that I can inspect each one.
22. As a hydrogeologist, I want the body's area and its Stations highlighted on a small map, so that I can see where the body lies.
23. As a hydrogeologist, I want a link to the official SPW description sheet for the body, so that I can read the regulatory context.
24. As a viewer, I want bodies with no Stations shown with an explanation, so that their absence isn't confusing.

### Station page
25. As a hydrogeologist, I want the full Series charted from the first measurement to the As-of date, so that I can see the long-term trend.
26. As a hydrogeologist, I want the depth axis inverted (more water = higher on the chart), so that the chart reads intuitively.
27. As a hydrogeologist, I want to switch between Depth to water and Groundwater level, so that I can compare with elevation-based references.
28. As a hydrogeologist, I want the level option hidden when the Station has no ground elevation, so that I'm never shown a meaningless value.
29. As a hydrogeologist, I want to zoom and pan the Series chart, so that I can inspect specific events.
30. As a water manager, I want the current year's monthly means drawn over the Station's historical monthly distribution (min/max, 10–90%, 25–75% bands, median), so that I can see how unusual this year is.
31. As a water manager, I want the Station's Status, percentile and the month it applies to (e.g. "Février 2026"), so that I know exactly what is being rated.
32. As a viewer, I want "historique insuffisant" shown with the number of years available, so that I understand why there's no Status.
33. As a viewer, I want a Stale Station to show its last Status with "dernière mesure le …", so that I know the information is old.
34. As a hydrogeologist, I want the well's details (code, name, commune, former commune, nature, total depth, screen interval, ground elevation, reference elevation, EU-directive network membership, how it's read), so that I can judge the measurement context.
35. As a hydrogeologist, I want a link to the Station's Groundwater body, so that I can move up to the regulatory unit.
36. As a viewer, I want Stations without a Groundwater body clearly marked as such, so that I understand why they're left out of rollups.
37. As a viewer, I want each page to have a shareable URL, so that I can send a colleague a link to a specific Station or body.

### Data pipeline and operations
38. As the maintainer, I want to drop a new SPW snapshot into the data folder and re-run one command, so that the dashboard updates without manual work.
39. As the maintainer, I want an import report listing Series with no Station metadata, Stations with no Series, Stale Stations and any parsing anomalies, so that I can check data quality.
40. As the maintainer, I want Series with no Station metadata imported using their spreadsheet coordinates, so that no measured well is lost.
41. As the maintainer, I want the Groundwater body geometry fetched from SPW by a re-runnable command and committed, so that the build doesn't depend on SPW services being up.
42. As the maintainer, I want CI to run the pipeline, the tests and the site build on every push, and to deploy to GitHub Pages from the main branch, so that publishing is automatic.
43. As the maintainer, I want a Docker image that serves the same static build, so that I can host it on my home server later.
44. As the maintainer, I want the per-Station data loaded only when a Station page is opened, so that the overview loads fast.
45. As a data provider, I want both SPW sources credited in the footer, as their licences require, so that the attribution terms are respected.

## Implementation Decisions

### Modules

**Pipeline (Python):**

- **Station registry reader**: reads the piezometric station shapefile (Lambert 72) and returns Station metadata with WGS84 coordinates.
- **Series reader**: reads one Series spreadsheet. It parses the `#`-prefixed header (station code, name, lat/lon, parameter, unit) and the timestamp/value rows, and returns a Station code, header metadata and an ordered daily Series of Depth to water. It must tolerate the known quirks: the row count stored as a float, and decimal noise in values.
- **Groundwater body reader**: reads the committed, simplified body GeoJSON plus the description table (code, name, Formation, district, area, link to the description sheet).
- **Groundwater body fetcher**: a separate command, not part of the normal build. It downloads the official MESO GeoPackage, reprojects it from EPSG:3812 to WGS84, simplifies it, and writes the committed GeoJSON.
- **Status module** (deep module, pure): takes one Station's Series and the As-of date and returns the Status assessment: the assessed month, the percentile, the class (or insufficient history with the years available), and the monthly historical distribution used for the Station-page band. It applies ADR 0001 exactly: monthly means, latest complete month, percentile against all earlier years for that calendar month, ranking flipped because a larger depth means less water, an 8-year minimum, and five classes at 10/25/75/90.
- **Rollup module** (pure): given the Stations of one Groundwater body, their Statuses and Stale flags, returns the body Status: the median percentile of non-Stale Stations, mapped to a class, or insufficient data below 3; plus the class distribution, with Stale Stations counted apart. The same counting function produces the overview's summary counts.
- **Build orchestrator**: joins Stations to Series by Station code and to bodies by `CODE_MESO` = `CODE_MASSE`. It sets the As-of date (the latest measurement across all Series), flags Stale Stations (last measurement more than 60 days before the As-of date), computes Groundwater level as `Z_TOPO` minus Depth to water where `Z_TOPO` exists, and writes the output contract and the import report.

**Web (Vite + React + TypeScript):**

- **Data client**: fetches and types the index on load, and each Station's detail file on demand.
- **Overview page**: map, Formation filter, legend, summary counts, search list.
- **Groundwater body page** and **Station page**, as described in the user stories.
- **Status presentation**: a single source for class labels (French), colours (diverging red → beige → blue, greys for stale and insufficient) and ordering, shared by the map, legend, badges and charts.
- **Routing**: React Router in hash mode, with routes for the overview, a body by code and a Station by code.
- **Map**: react-map-gl on MapLibre with the OpenFreeMap basemap. Body areas and Stations are GeoJSON layers styled by Status.
- **Charts**: ECharts, for the Series chart with dataZoom and an inverted depth axis, and for the monthly-band chart.

### Output contract (pipeline → web)

The contract is versioned, carrying a schema version, and both sides test against it. It has three parts:

- **Index**: As-of date, schema version, source attributions, and summary counts (Stations per class with Stale Stations apart, and Groundwater bodies per class). The pipeline computes every count with the same rule as the body class distributions, so the web app only displays them.
  - **Groundwater bodies**: one entry per body with code, name, Formation, district, area, description-sheet link, Status (class, median percentile or insufficient data), class distribution and Station codes.
  - **Stations**: one entry per Station with code, name, commune, WGS84 coordinates, Groundwater body code (nullable), Status (class, percentile, assessed month, or insufficient history with years available), last measurement date, Stale flag, and whether a Groundwater level is available.
- **Body geometry**: a GeoJSON FeatureCollection of the Groundwater bodies, keyed by code, carrying Formation.
- **Station detail** (one per Station): the full well metadata, the daily Series (dates and Depth to water, with Groundwater level derivable from the ground elevation), and the monthly historical distribution (per calendar month: min, p10, p25, median, p75, p90, max) plus the current year's monthly means.

The import report is a pipeline output for the maintainer. It isn't part of the web contract.

### Other decisions

- Station code is the Station identifier everywhere (e.g. `PZ1095`). The shapefile's `ID_PZ` maps to it with the `PZ` prefix added.
- Raw data and the generated body GeoJSON are committed. Pipeline output isn't committed: CI regenerates it.
- CI is a GitHub Actions workflow: install, pipeline, Python tests, web tests, build, then deploy to Pages on main.
- The Docker image is a multi-stage build: build the pipeline output and the web app, then serve them with nginx.
- Code identifiers are in English and follow the glossary. All UI text is in French.

## Testing Decisions

- Good tests check external behaviour through a public seam (inputs in, contract out) and never internal helpers or intermediate data structures. A refactor that keeps the contract shouldn't break a test.
- **Seam A: the pipeline output contract (primary).** Run the full build on a small committed fixture snapshot and assert on the index, Station details and import report. The snapshot has a few tiny Series spreadsheets, a mini station shapefile, a mini body table and geometry. It must cover:
  - a Series with no Station metadata;
  - a Station with no Series;
  - a Stale Station;
  - a Station with insufficient history;
  - a body with fewer than 3 usable Stations;
  - a Station with no ground elevation.
- **Seam B: the Status and Rollup modules (pure).** These get table-style tests for edge cases that would be tedious as fixture files:
  - a partial current month being ignored;
  - exactly 8 earlier years versus 7;
  - early years with one reading a month;
  - tied values;
  - the flipped ranking (greater depth gives a lower class);
  - the class boundaries at exactly 10/25/75/90;
  - a median with an even number of Stations;
  - Stale Stations excluded from the rollup.
- **Seam C: the web app fed with fixture JSON.** Vitest + Testing Library render the overview (counts, legend, search), the body page and the Station page from contract-shaped fixtures. Assert on visible French text and on the routes being reachable. Map and chart canvases aren't unit-tested. A post-build smoke check confirms the built site loads its index, and a post-build browser check (Playwright, headless Chromium) loads the built site, fails on console errors and confirms the Stations are drawn on the map.
- Shared contract fixtures: the web tests' fixture JSON must validate against the same contract definition the pipeline's output is checked against, so the two sides can't drift apart.
- No prior art exists in the repo. These tests set the pattern for future datasets.

## Out of Scope

- Datasets other than groundwater levels: water quality, river flows, abstraction, precipitation. These are later specs.
- Live or scheduled fetching from SPW or other APIs. Release 1 is snapshot-based.
- Forecasting, trend detection or alerting/notifications.
- Comparing a Station with neighbouring Stations, or interpolated groundwater surfaces.
- User accounts, authentication, editing or annotations.
- An English UI or other translations (the code structure shouldn't prevent them later).
- Exporting data (CSV or image download).
- The production Docker deployment on the home server, beyond providing the image.

## Further Notes

- The snapshot ends 2026-03-11, so the first published Status is for **February 2026**.
- Six Series have no Station metadata (e.g. PZ106977, PZ17548) and two Stations have no Series (PZ20202, PZ5889). PZ10078's Series is delivered as `Chroniques_piézométriques.xlsx` rather than a `DESO_*` file, so Series are identified by their header, not their file name. The import report should list them every run so the maintainer can ask SPW about them.
- Three Groundwater bodies (BERWE032, BERWM094, BERWM102) have no Stations, so they always show as having no data.
- The MESO geometry is flattened and stacked bodies overlap, which is why the Formation filter exists.
- Before release, confirm the licence and attribution wording for the piezometric network data with SPW. The MESO layer is explicitly CC-BY 4.0.
- Later datasets should reuse the Station/Series core and add their own glossary terms, spec and, if needed, an ADR.
