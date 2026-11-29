# Water Dashboard

A dashboard of Wallonia's water monitoring data, aimed at water managers and hydrogeologists, with a public-friendly "status now" view. The first dataset is groundwater levels; more datasets will follow.

## Monitoring

**Station** (FR: *station*, *ouvrage*):
A fixed monitoring point where a quantity is measured repeatedly over time. For groundwater, a Station is a well (piezometer).
_Avoid_: Site, point, sensor

**Series** (FR: *chronique*):
The time-ordered sequence of measurements of one quantity at one Station.
_Avoid_: Chronicle, history, dataset

**Station registry** (FR: *couche carto Stations*, `RES_PIEZO__STATIONS`):
The SPW layer that lists each Station's metadata: code, name, commune, coordinates and well details. A Station's code is its registry `ID_PZ` with a `PZ` prefix. A Station appears on the dashboard only when it has both a registry entry and a Series.
_Avoid_: Catalogue, inventory

## Groundwater

**Groundwater body** (FR: *masse d'eau souterraine*, code `CODE_MESO`):
A regulatory unit of aquifer used for water-directive reporting, identified by a code such as `BERWM021` (FR: *code masse d'eau*) and an official name. Every groundwater Station belongs to at most one. Groundwater bodies can be stacked, so a single place on the map can sit above several of them at different depths.
_Avoid_: Aquifer, basin, zone, MESO (as a noun)

**Depth to water** (FR: *profondeur*):
Distance from ground surface down to the water table, in metres. A larger value means less water.
_Avoid_: Level, depth (unqualified)

**Groundwater level** (FR: *niveau piézométrique*, *cote*):
Elevation of the water table above sea level, in metres: ground elevation minus Depth to water. A larger value means more water.
_Avoid_: Piezometric height, water height

**Well depth** (FR: *profondeur de l'ouvrage*, registry `PROFONDEUR`):
How far the well itself goes below ground, in metres. It is a fixed well detail, not a measurement: never call it Depth to water or plain "depth".
_Avoid_: Depth (unqualified), total depth

**Ground elevation** (FR: *altitude du sol*, registry `Z_TOPO`):
Elevation of the ground surface at a Station above sea level, in metres. It turns Depth to water into Groundwater level; a Station without one has no Groundwater level.
_Avoid_: Altitude (unqualified), height

**Reference elevation** (FR: *altitude du repère de mesure*, registry `Z_REPERE`):
Elevation of the fixed point on the well head that readings are taken from, in metres. It is shown as a well detail and isn't used in any computation.
_Avoid_: Benchmark, datum

**Screen** (FR: *crépine*):
The slotted section of a well's casing that lets water in, given as the depths below ground of its top and bottom. It tells which part of the aquifer the Station measures.
_Avoid_: Filter, strainer

**Formation** (FR: *formation aquifère*):
The geological family a Groundwater body belongs to (e.g. Chalk of the Cretaceous, Primary limestones, Quaternary deposits). It's used to separate stacked Groundwater bodies on the map.
_Avoid_: Layer, aquifer type

**Hydrographic district** (FR: *district hydrographique*):
The international river basin a Groundwater body reports to under the Water Framework Directive: Escaut, Meuse or Rhin.
_Avoid_: Basin, catchment

**Status** (FR: *état*):
How a Station's mean Depth to water for the latest complete month ranks against the same month in its earlier years. It is one of five classes: very low, low, normal, high, very high (FR: *très bas, bas, normal, haut, très haut*). A Groundwater body also has a Status, aggregated from its Stations. See `docs/adr/0001-groundwater-status-method.md`.
_Avoid_: Alert, anomaly, condition, level

**Assessed month** (FR: *mois évalué*):
The calendar month a Station's Status rates: its most recent complete month with at least one measurement. It is always shown with the Status, e.g. "Février 2026".
_Avoid_: Current month, reference month

**Reference years** (FR: *années de référence*):
The earlier years in which a Station has at least one reading in the same calendar month as its Assessed month. A Status needs at least 8 of them.
_Avoid_: Baseline, reference period

**Percentile** (FR: *centile*):
Where the Assessed month's mean Depth to water ranks among the Station's Reference years, from 0 to 100. A high Percentile means more water than usual. It decides the Status class.
_Avoid_: Rank, score

**Insufficient history** (FR: *historique insuffisant*):
The Status a Station gets when it doesn't have enough earlier years to rank the month. For a Groundwater body the equivalent is *insufficient data*.

**Usable Station** (FR: *station utilisable*):
A Station that counts towards its Groundwater body's Status: it is not Stale and has a Status (not Insufficient history). A body needs at least 3 of them; with fewer it has *insufficient data* (FR: *données insuffisantes*).
_Avoid_: Valid station, active station

**Class distribution** (FR: *répartition des stations*):
How many of a Groundwater body's Stations fall in each Status class, with Insufficient history and Stale Stations counted apart. It is shown next to the body's Status so a median can't hide disagreement.
_Avoid_: Breakdown, histogram

**Stale** (FR: *obsolète*):
Said of a Station whose last measurement is much older than the dashboard's as-of date. A stale Station keeps its last Status, drawn faded on the map, but is left out of Groundwater body rollups. Station counts per class (on the overview, and in a Groundwater body's class distribution) list it apart as *obsolète*, not in its last class, even when it has Insufficient history.
_Avoid_: Inactive, offline, dead

**As-of date** (FR: *date de référence*):
The date of the most recent measurement in the imported data, shared by the whole dashboard.
_Avoid_: Today, current date
