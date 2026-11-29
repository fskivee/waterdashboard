"""Reads the piezometric Station registry (SPW shapefile, Lambert 72)."""

from dataclasses import dataclass
from pathlib import Path

import shapefile
from pyproj import Transformer

# Belge 1972 / Belgian Lambert 72 -> WGS84, in (longitude, latitude) order.
_LAMBERT72_TO_WGS84 = Transformer.from_crs("EPSG:31370", "EPSG:4326", always_xy=True)


@dataclass(frozen=True)
class Station:
    code: str
    name: str
    commune: str
    longitude: float
    latitude: float
    groundwater_body_code: str | None  # the registry's CODE_MESO, None when blank
    well_code: str
    former_commune: str
    nature: str
    reading_method: str
    eu_directive_network: bool | None  # None when DCE_RESEAU is neither Oui nor Non
    # Metres; None where the registry is blank.
    well_depth_m: float | None  # total depth of the well, not a Depth to water
    screen_top_depth_m: float | None
    screen_bottom_depth_m: float | None
    ground_elevation_m: float | None  # Z_TOPO: no Groundwater level without it
    reference_elevation_m: float | None

_EU_DIRECTIVE_NETWORK = {"Oui": True, "Non": False}


def _text(value: str | None) -> str:
    return (value or "").strip()


def read_stations(shapefile_path: Path) -> list[Station]:
    """Return every Station in the registry, with WGS84 coordinates.

    The registry's `ID_PZ` becomes the Station code with a `PZ` prefix.
    """
    stations = []
    with shapefile.Reader(str(shapefile_path), encoding="latin1") as reader:
        for shape_record in reader.iterShapeRecords():
            record = shape_record.record
            x_lambert72, y_lambert72 = shape_record.shape.points[0]
            longitude, latitude = _LAMBERT72_TO_WGS84.transform(x_lambert72, y_lambert72)
            stations.append(
                Station(
                    code=f"PZ{record['ID_PZ'].strip()}",
                    name=record["OUVR_NOM"].strip(),
                    commune=record["COMMUNE"].strip(),
                    longitude=longitude,
                    latitude=latitude,
                    groundwater_body_code=_text(record["CODE_MESO"]) or None,
                    well_code=_text(record["OUVR_CODE"]),
                    former_commune=_text(record["ANC_COMMUN"]),
                    nature=_text(record["OUVR_NAT_D"]),
                    reading_method=_text(record["TYPE_ENR"]),
                    eu_directive_network=_EU_DIRECTIVE_NETWORK.get(_text(record["DCE_RESEAU"])),
                    well_depth_m=record["PROFONDEUR"],
                    screen_top_depth_m=record["CREPINE_DE"],
                    screen_bottom_depth_m=record["CREPINE_FI"],
                    ground_elevation_m=record["Z_TOPO"],
                    reference_elevation_m=record["Z_REPERE"],
                )
            )
    return stations
