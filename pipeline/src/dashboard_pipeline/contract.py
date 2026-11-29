"""The output contract shared with the web app (`contract/` at the repo root)."""

import json
from functools import cache
from pathlib import Path

from jsonschema import Draft202012Validator

SCHEMA_VERSION = 3
CONTRACT_DIR = Path(__file__).resolve().parents[3] / "contract"


@cache
def _validator(schema_file: str) -> Draft202012Validator:
    schema = json.loads((CONTRACT_DIR / schema_file).read_text(encoding="utf-8"))
    return Draft202012Validator(schema, format_checker=Draft202012Validator.FORMAT_CHECKER)


def validate_index(index: dict) -> None:
    """Raise jsonschema.ValidationError if `index` breaks the contract."""
    _validator("index.schema.json").validate(index)


def validate_groundwater_body_geometry(collection: dict) -> None:
    """Raise jsonschema.ValidationError if the map's body geometry breaks the contract."""
    _validator("groundwater-bodies.schema.json").validate(collection)


def validate_station_detail(detail: dict) -> None:
    """Raise jsonschema.ValidationError if a Station detail file breaks the contract."""
    _validator("station-detail.schema.json").validate(detail)
