"""Build orchestrator: raw snapshot in, output contract out."""

import json
from pathlib import Path

from .contract import SCHEMA_VERSION, validate_index
from .series_reader import Series, read_series
from .station_registry import read_stations

# Layout of an SPW groundwater-level delivery, relative to the data directory.
REGISTRY_PATH = Path("4a-piezo") / "Couche carto Stations" / "RES_PIEZO__STATIONS.shp"
SERIES_DIR = Path("4a-piezo") / "Données stations"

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


def build(data_dir: Path, out_dir: Path) -> dict:
    """Turn the snapshot in `data_dir` into the output contract in `out_dir`."""
    stations = read_stations(data_dir / REGISTRY_PATH)
    series_by_code = read_all_series(data_dir / SERIES_DIR)
    if not series_by_code:
        raise ValueError(f"No Series spreadsheets in {data_dir / SERIES_DIR}")

    as_of = max(series.last_measurement_date for series in series_by_code.values())
    station_entries = [
        {
            "code": station.code,
            "name": station.name,
            "commune": station.commune,
            "longitude": round(station.longitude, 6),
            "latitude": round(station.latitude, 6),
            "lastMeasurementDate": series_by_code[station.code].last_measurement_date.isoformat(),
        }
        for station in sorted(stations, key=lambda s: s.code)
        if station.code in series_by_code
    ]
    index = {
        "schemaVersion": SCHEMA_VERSION,
        "asOf": as_of.isoformat(),
        "attributions": ATTRIBUTIONS,
        "stations": station_entries,
    }
    validate_index(index)

    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "index.json").write_text(
        json.dumps(index, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
    )
    return index
