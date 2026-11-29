"""Build orchestrator: raw snapshot in, output contract out."""

import json
from datetime import date
from pathlib import Path

from .contract import (
    SCHEMA_VERSION,
    validate_groundwater_body_geometry,
    validate_index,
    validate_station_detail,
)
from .groundwater_bodies import GroundwaterBody, read_groundwater_bodies
from .rollup import (
    BodyAssessed,
    BodyRollup,
    RatedStation,
    count_bodies_by_category,
    count_by_category,
    roll_up,
)
from .series_reader import Series, read_series
from .station_registry import Station, read_stations
from .status import Assessed, InsufficientHistory, assess_status, is_stale

# Layout of an SPW groundwater-level delivery, relative to the data directory.
REGISTRY_PATH = Path("4a-piezo") / "Couche carto Stations" / "RES_PIEZO__STATIONS.shp"
SERIES_DIR = Path("4a-piezo") / "Données stations"
# Written by `fetch-groundwater-bodies` from the SPW MESO layer, then committed.
GROUNDWATER_BODIES_PATH = Path("meso") / "groundwater_bodies.geojson"

ATTRIBUTIONS = [
    {
        "label": "Réseau piézométrique : Service public de Wallonie (SPW), "
        "Direction des Eaux souterraines",
    },
    {
        "label": "Masses d'eau souterraine (MESO) : Service public de Wallonie (SPW)",
        "url": "https://geoportail.wallonie.be/catalogue/05ad72e3-95f8-4188-9ef2-7ac442fb30ad.html",
        "licence": "CC-BY 4.0",
    },
]


def read_all_series(series_dir: Path) -> dict[str, Series]:
    """Read every Series spreadsheet, keyed by the Station code in its header."""
    series_by_code: dict[str, Series] = {}
    for path in sorted(series_dir.glob("*.xlsx")):
        series = read_series(path)
        if series.station_code in series_by_code:
            raise ValueError(f"Two Series spreadsheets for Station {series.station_code}")
        series_by_code[series.station_code] = series
    return series_by_code


def status_entry(status: Assessed | InsufficientHistory) -> dict:
    """The contract's view of a Status assessment."""
    if isinstance(status, Assessed):
        entry: dict = {"class": status.status_class, "percentile": status.percentile}
    else:
        entry = {"class": "insufficientHistory", "yearsAvailable": status.years_available}
    if status.assessed_month is not None:
        entry["assessedMonth"] = status.assessed_month.strftime("%Y-%m")
    return entry


def rate_station(station: Station, series: Series, as_of: date, body_codes: set[str]) -> RatedStation:
    """A Station's Status and Stale flag, with the body it joins."""
    body_code = station.groundwater_body_code
    return RatedStation(
        # Joined on CODE_MESO = CODE_MASSE; a code missing from the MESO layer can't link.
        groundwater_body_code=body_code if body_code in body_codes else None,
        status=assess_status(series, as_of),
        stale=is_stale(series.last_measurement_date, as_of),
    )


def station_entry(station: Station, series: Series, rated: RatedStation) -> dict:
    """The index entry of a Station that has both registry metadata and a Series."""
    return {
        "code": station.code,
        "name": station.name,
        "commune": station.commune,
        "longitude": round(station.longitude, 6),
        "latitude": round(station.latitude, 6),
        "groundwaterBodyCode": rated.groundwater_body_code,
        "lastMeasurementDate": series.last_measurement_date.isoformat(),
        "status": status_entry(rated.status),
        "stale": rated.stale,
    }


def station_detail(station: Station, series: Series) -> dict:
    """The detail file of a Station: its well details and its full daily Series."""
    return {
        "schemaVersion": SCHEMA_VERSION,
        "code": station.code,
        "name": station.name,
        "wellCode": station.well_code,
        "commune": station.commune,
        "formerCommune": station.former_commune,
        "nature": station.nature,
        "wellDepthM": station.well_depth_m,
        "screenTopDepthM": station.screen_top_depth_m,
        "screenBottomDepthM": station.screen_bottom_depth_m,
        "groundElevationM": station.ground_elevation_m,
        "referenceElevationM": station.reference_elevation_m,
        "euDirectiveNetwork": station.eu_directive_network,
        "readingMethod": station.reading_method,
        "series": {
            "dates": [day.isoformat() for day in series.dates],
            "depthToWaterM": series.depth_to_water_m,
        },
    }


def body_status_entry(rollup: BodyRollup) -> dict:
    """The contract's view of a Groundwater body Status."""
    if isinstance(rollup.status, BodyAssessed):
        return {"class": rollup.status.status_class, "medianPercentile": rollup.status.median_percentile}
    return {"class": "insufficientData", "usableStations": rollup.status.usable_stations}


def groundwater_body_entry(body: GroundwaterBody, station_entries: list[dict], rollup: BodyRollup) -> dict:
    """The index entry of a Groundwater body: its description, Stations and Status."""
    return {
        "code": body.code,
        "name": body.name,
        "formation": body.formation,
        "district": body.district,
        "areaKm2": body.area_km2,
        "descriptionUrl": body.description_url,
        "stationCodes": [s["code"] for s in station_entries if s["groundwaterBodyCode"] == body.code],
        "status": body_status_entry(rollup),
        "distribution": rollup.distribution,
    }


def groundwater_body_geometry(bodies: list[GroundwaterBody]) -> dict:
    """What the map draws: each body's area, keyed by code and carrying its Formation."""
    return {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "properties": {"code": body.code, "formation": body.formation},
                "geometry": body.geometry,
            }
            for body in bodies
        ],
    }


def _write_compact_json(path: Path, content: dict) -> None:
    path.write_text(json.dumps(content, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def build(data_dir: Path, out_dir: Path) -> dict:
    """Turn the snapshot in `data_dir` into the output contract in `out_dir`."""
    stations = read_stations(data_dir / REGISTRY_PATH)
    bodies = sorted(read_groundwater_bodies(data_dir / GROUNDWATER_BODIES_PATH), key=lambda b: b.code)
    body_codes = {body.code for body in bodies}
    series_by_code = read_all_series(data_dir / SERIES_DIR)
    if not series_by_code:
        raise ValueError(f"No Series spreadsheets in {data_dir / SERIES_DIR}")

    as_of = max(series.last_measurement_date for series in series_by_code.values())
    dashboard_stations = [
        station for station in sorted(stations, key=lambda s: s.code) if station.code in series_by_code
    ]
    rated_stations = [
        rate_station(station, series_by_code[station.code], as_of, body_codes)
        for station in dashboard_stations
    ]
    station_entries = [
        station_entry(station, series_by_code[station.code], rated)
        for station, rated in zip(dashboard_stations, rated_stations)
    ]
    rollups = {body.code: roll_up(body.code, rated_stations) for body in bodies}
    index = {
        "schemaVersion": SCHEMA_VERSION,
        "asOf": as_of.isoformat(),
        "attributions": ATTRIBUTIONS,
        "summary": {
            "stationCounts": count_by_category(rated_stations),
            "bodyCounts": count_bodies_by_category(rollups.values()),
        },
        "groundwaterBodies": [
            groundwater_body_entry(body, station_entries, rollups[body.code]) for body in bodies
        ],
        "stations": station_entries,
    }
    validate_index(index)
    geometry = groundwater_body_geometry(bodies)
    validate_groundwater_body_geometry(geometry)
    details = [station_detail(station, series_by_code[station.code]) for station in dashboard_stations]
    for detail in details:
        validate_station_detail(detail)

    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "index.json").write_text(
        json.dumps(index, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
    )
    # Compact: the body areas are the largest file the overview loads.
    _write_compact_json(out_dir / "groundwater_bodies.geojson", geometry)
    # Compact too: each holds a daily Series. Files from an earlier run are cleared first,
    # so a Station that left the snapshot leaves no page behind.
    details_dir = out_dir / "stations"
    details_dir.mkdir(exist_ok=True)
    for old in details_dir.glob("*.json"):
        old.unlink()
    for detail in details:
        _write_compact_json(details_dir / f"{detail['code']}.json", detail)
    return index
