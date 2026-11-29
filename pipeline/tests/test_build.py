"""Seam A: run the full build on the fixture snapshot and check the output contract."""

import json
from pathlib import Path

import jsonschema
import pytest

from dashboard_pipeline.build import build
from dashboard_pipeline.contract import validate_groundwater_body_geometry, validate_index

SNAPSHOT = Path(__file__).parent / "fixtures" / "snapshot"


@pytest.fixture(scope="module")
def out_dir(tmp_path_factory) -> Path:
    out_dir = tmp_path_factory.mktemp("out")
    build(SNAPSHOT, out_dir)
    return out_dir


@pytest.fixture(scope="module")
def index(out_dir) -> dict:
    return json.loads((out_dir / "index.json").read_text(encoding="utf-8"))


def test_index_validates_against_the_contract(index):
    validate_index(index)
    assert index["schemaVersion"] == 3


def test_as_of_date_is_the_latest_measurement_across_all_series(index):
    assert index["asOf"] == "2026-03-11"


def test_index_lists_only_stations_with_both_metadata_and_a_series(index):
    codes = [s["code"] for s in index["stations"]]
    # PZ9001 has no Series, PZ9002 has no registry entry.
    assert codes == ["PZ1095", "PZ1220", "PZ9003"]


def test_station_entry_carries_registry_metadata_and_last_measurement(index):
    beauban = next(s for s in index["stations"] if s["code"] == "PZ1095")
    assert beauban["name"] == "BEAUBAN"
    assert beauban["commune"] == "Florenville"
    assert beauban["lastMeasurementDate"] == "2026-03-11"


def test_station_coordinates_are_converted_from_lambert72_to_wgs84(index):
    beauban = next(s for s in index["stations"] if s["code"] == "PZ1095")
    # Independent reference: the WGS84 coordinates SPW prints in the Series header.
    assert beauban["longitude"] == pytest.approx(5.29449486022381, abs=1e-5)
    assert beauban["latitude"] == pytest.approx(49.688369233214, abs=1e-5)


def test_series_delivered_under_another_file_name_is_still_read(index):
    herinnes = next(s for s in index["stations"] if s["code"] == "PZ1220")
    assert herinnes["commune"] == "Pecq"
    assert herinnes["lastMeasurementDate"] == "2025-12-31"


def station(index, code) -> dict:
    return next(s for s in index["stations"] if s["code"] == code)


def test_station_is_rated_on_february_2026_against_its_earlier_februaries(index):
    # February 2026 averages 41.35 m; 2 of the 16 earlier Februaries were deeper.
    assert station(index, "PZ1095")["status"] == {
        "class": "low",
        "percentile": 12.5,
        "assessedMonth": "2026-02",
    }
    assert station(index, "PZ1095")["stale"] is False


def test_stale_station_keeps_the_status_of_its_own_latest_complete_month(index):
    herinnes = station(index, "PZ1220")
    # Last measured 2025-12-31, 70 days before the As-of date.
    assert herinnes["stale"] is True
    assert herinnes["status"] == {"class": "veryHigh", "percentile": 100.0, "assessedMonth": "2025-12"}


def test_station_with_fewer_than_8_earlier_years_has_insufficient_history(index):
    assert station(index, "PZ9003")["status"] == {
        "class": "insufficientHistory",
        "yearsAvailable": 6,
        "assessedMonth": "2026-02",
    }
    assert station(index, "PZ9003")["stale"] is False


def body(index, code) -> dict:
    return next(b for b in index["groundwaterBodies"] if b["code"] == code)


def test_groundwater_body_entry_carries_its_official_description_and_stations(index):
    assert body(index, "BERWM092") == {
        "code": "BERWM092",
        "name": "Lias inférieur (Sinémurien) - district de la Meuse",
        "formation": "Formations du Secondaire Jurassique",
        "district": "Meuse",
        "areaKm2": 524.0,
        "descriptionUrl": "https://environnement.wallonie.be/files/eDocs%20Environnement/"
        "Milieux/Eau/DirectiveCadreEau/Data-EDL/FichesMassesEau/FichesMESo/RWM092.pdf",
        # PZ9001 is in BERWM092 too, but has no Series, so it isn't on the dashboard.
        "stationCodes": ["PZ1095", "PZ9003"],
    }


def test_every_groundwater_body_is_listed_even_without_stations(index):
    assert [b["code"] for b in index["groundwaterBodies"]] == ["BERWE061", "BERWM092", "BERWM094"]
    assert body(index, "BERWM094")["stationCodes"] == []


def test_station_entry_carries_its_groundwater_body_code(index):
    assert station(index, "PZ1095")["groundwaterBodyCode"] == "BERWM092"
    assert station(index, "PZ1220")["groundwaterBodyCode"] == "BERWE061"


def test_map_geometry_has_one_area_per_body_keyed_by_code_with_its_formation(out_dir):
    geometry = json.loads((out_dir / "groundwater_bodies.geojson").read_text(encoding="utf-8"))
    validate_groundwater_body_geometry(geometry)
    assert [f["properties"] for f in geometry["features"]] == [
        {"code": "BERWE061", "formation": "Sables du Tertiaire et Dépôts du Quaternaire"},
        {"code": "BERWM092", "formation": "Formations du Secondaire Jurassique"},
        {"code": "BERWM094", "formation": "Formations du Secondaire Jurassique"},
    ]
    assert all(f["geometry"]["type"] in ("Polygon", "MultiPolygon") for f in geometry["features"])


def test_contract_rejects_an_index_without_schema_version(index):
    broken = {k: v for k, v in index.items() if k != "schemaVersion"}
    with pytest.raises(jsonschema.ValidationError):
        validate_index(broken)
