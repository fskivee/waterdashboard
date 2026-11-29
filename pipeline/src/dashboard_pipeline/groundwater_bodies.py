"""Reads the committed Groundwater body GeoJSON written by `fetch-groundwater-bodies`."""

import json
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class GroundwaterBody:
    code: str  # e.g. BERWM092, the MESO `CODE_MASSE`
    name: str
    formation: str
    district: str  # hydrographic district: Escaut, Meuse or Rhin
    area_km2: float
    description_url: str  # the SPW description sheet (PDF)
    geometry: dict  # GeoJSON Polygon or MultiPolygon, WGS84


def read_groundwater_bodies(geojson_path: Path) -> list[GroundwaterBody]:
    collection = json.loads(geojson_path.read_text(encoding="utf-8"))
    bodies = []
    for feature in collection["features"]:
        p = feature["properties"]
        bodies.append(
            GroundwaterBody(
                code=p["code"],
                name=p["name"],
                formation=p["formation"],
                district=p["district"],
                area_km2=float(p["areaKm2"]),
                description_url=p["descriptionUrl"],
                geometry=feature["geometry"],
            )
        )
    return bodies
