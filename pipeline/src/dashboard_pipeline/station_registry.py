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
                    groundwater_body_code=(record["CODE_MESO"] or "").strip() or None,
                )
            )
    return stations
