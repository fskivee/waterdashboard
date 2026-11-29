"""Seam A: run the full build on the fixture snapshot and check the output contract."""

import json
from pathlib import Path

import jsonschema
import pytest

from dashboard_pipeline.build import build
from dashboard_pipeline.contract import (
    validate_groundwater_body_geometry,
    validate_index,
    validate_station_detail,
)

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
    assert index["schemaVersion"] == 4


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
        # PZ9003 has insufficient history, so PZ1095 is the only usable Station.
        "status": {"class": "insufficientData", "usableStations": 1},
        "distribution": {
            "veryLow": 0,
            "low": 1,
            "normal": 0,
            "high": 0,
            "veryHigh": 0,
            "insufficientHistory": 1,
            "stale": 0,
        },
    }


def test_a_stale_station_counts_as_stale_and_not_towards_its_body_status(index):
    herinnes_body = body(index, "BERWE061")
    assert herinnes_body["status"] == {"class": "insufficientData", "usableStations": 0}
    assert herinnes_body["distribution"]["stale"] == 1
    assert herinnes_body["distribution"]["veryHigh"] == 0


def test_a_body_without_stations_has_insufficient_data_and_an_empty_distribution(index):
    dogger = body(index, "BERWM094")
    assert dogger["status"] == {"class": "insufficientData", "usableStations": 0}
    assert set(dogger["distribution"].values()) == {0}


def test_summary_counts_stations_per_category_with_stale_stations_apart(index):
    # PZ1095 is low; PZ1220 is very high but Stale; PZ9003 has 6 earlier years.
    assert index["summary"]["stationCounts"] == {
        "veryLow": 0,
        "low": 1,
        "normal": 0,
        "high": 0,
        "veryHigh": 0,
        "insufficientHistory": 1,
        "stale": 1,
    }


def test_summary_counts_groundwater_bodies_per_class(index):
    assert index["summary"]["bodyCounts"] == {
        "veryLow": 0,
        "low": 0,
        "normal": 0,
        "high": 0,
        "veryHigh": 0,
        "insufficientData": 3,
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


def station_detail(out_dir, code) -> dict:
    return json.loads((out_dir / "stations" / f"{code}.json").read_text(encoding="utf-8"))


def test_one_contract_valid_detail_file_per_station_on_the_dashboard(out_dir, index):
    written = sorted(path.stem for path in (out_dir / "stations").glob("*.json"))
    assert written == [s["code"] for s in index["stations"]]
    for code in written:
        validate_station_detail(station_detail(out_dir, code))


def test_station_detail_carries_the_well_details_from_the_registry(out_dir):
    detail = station_detail(out_dir, "PZ1095")
    assert {k: v for k, v in detail.items() if k != "series"} == {
        "schemaVersion": 4,
        "code": "PZ1095",
        "name": "BEAUBAN",
        "wellCode": "67/7/6/003",
        "commune": "Florenville",
        "formerCommune": "Florenville",
        "nature": "PUITS FORE",
        "wellDepthM": 76.6,
        "screenTopDepthM": 38.0,
        "screenBottomDepthM": 76.6,
        "groundElevationM": 359.13,
        "referenceElevationM": 359.7,
        "euDirectiveNetwork": True,
        "readingMethod": "automatique avec télétransmission des données",
    }


def test_station_detail_carries_the_full_daily_series_of_depth_to_water(out_dir):
    series = station_detail(out_dir, "PZ1095")["series"]
    # 1 + 16 + 1 monthly readings, the 28 days of February 2026, then 3 days of March.
    assert len(series["dates"]) == len(series["depthToWaterM"]) == 49
    assert series["dates"][:2] == ["2010-01-20", "2010-02-15"]
    assert series["dates"][-1] == "2026-03-11"
    # The spreadsheet's decimal noise (39.105000000000004) is gone.
    assert series["depthToWaterM"][-3:] == [39.1, 39.105, 39.11]


def test_registry_blanks_become_null_details(out_dir):
    detail = station_detail(out_dir, "PZ9003")
    assert detail["groundElevationM"] is None
    assert detail["screenTopDepthM"] == 15.0
    assert detail["screenBottomDepthM"] is None
    assert detail["euDirectiveNetwork"] is False


def test_contract_rejects_an_index_without_schema_version(index):
    broken = {k: v for k, v in index.items() if k != "schemaVersion"}
    with pytest.raises(jsonschema.ValidationError):
        validate_index(broken)
