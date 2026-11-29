"""Seam A: run the full build on the fixture snapshot and check the output contract."""

import json
from pathlib import Path

import jsonschema
import pytest

from dashboard_pipeline.build import build
from dashboard_pipeline.contract import validate_index

SNAPSHOT = Path(__file__).parent / "fixtures" / "snapshot"


@pytest.fixture(scope="module")
def index(tmp_path_factory) -> dict:
    out_dir = tmp_path_factory.mktemp("out")
    build(SNAPSHOT, out_dir)
    return json.loads((out_dir / "index.json").read_text(encoding="utf-8"))


def test_index_validates_against_the_contract(index):
    validate_index(index)
    assert index["schemaVersion"] == 1


def test_as_of_date_is_the_latest_measurement_across_all_series(index):
    assert index["asOf"] == "2026-03-11"


def test_index_lists_only_stations_with_both_metadata_and_a_series(index):
    codes = [s["code"] for s in index["stations"]]
    # PZ9001 has no Series, PZ9002 has no registry entry.
    assert codes == ["PZ1095", "PZ1220"]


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


def test_contract_rejects_an_index_without_schema_version(index):
    broken = {k: v for k, v in index.items() if k != "schemaVersion"}
    with pytest.raises(jsonschema.ValidationError):
        validate_index(broken)
