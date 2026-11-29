"""fetch-groundwater-bodies: refresh data/meso/groundwater_bodies.geojson from SPW.

Not part of the normal build. It downloads the official MESO GeoPackage (Lambert
2008, EPSG:3812), merges each Groundwater body's area, simplifies it, reprojects
it to WGS84 and writes one GeoJSON feature per body with its description. Commit
the result: the build reads it and never calls SPW.
"""

import argparse
import json
import sqlite3
import struct
import tempfile
import urllib.request
import zipfile
from contextlib import closing
from pathlib import Path

from pyproj import Transformer
from shapely import from_wkb, set_precision, transform, unary_union
from shapely.geometry import mapping

from .build import GROUNDWATER_BODIES_PATH

MESO_GEOPACKAGE_URL = (
    "https://geoservices.wallonie.be/geotraitement/spwdatadownload/results/"
    "05ad72e3-95f8-4188-9ef2-7ac442fb30ad/MESO_GEOPACKAGE_3812.zip"
)
REPO_ROOT = Path(__file__).resolve().parents[3]

# Douglas-Peucker tolerance, in metres: invisible at the zoom levels the map uses,
# and it keeps the file small enough for the overview to load quickly.
SIMPLIFY_TOLERANCE_M = 40
# Five decimals of a degree is about a metre.
WGS84_DECIMALS = 5

_LAMBERT2008_TO_WGS84 = Transformer.from_crs("EPSG:3812", "EPSG:4326", always_xy=True)

# Bytes of the optional envelope after the GeoPackage header, by envelope code.
_ENVELOPE_BYTES = {0: 0, 1: 32, 2: 48, 3: 48, 4: 64}


def geopackage_geometry(blob: bytes):
    """Shapely geometry of a GeoPackage geometry blob (header, then standard WKB)."""
    if blob[:2] != b"GP":
        raise ValueError("not a GeoPackage geometry blob")
    flags = blob[3]
    envelope_bytes = _ENVELOPE_BYTES[(flags >> 1) & 0b111]
    return from_wkb(blob[8 + envelope_bytes:])


def read_groundwater_bodies_gpkg(gpkg_path: Path) -> list[dict]:
    """One feature per Groundwater body of the description table, in WGS84."""
    with closing(sqlite3.connect(gpkg_path)) as db:
        descriptions = db.execute(
            "SELECT code_masse, nom_masse, for_aqu, district_hydro_nom, superficie_km2, "
            "lien_fiche_desc FROM MESO__DESC ORDER BY code_masse"
        ).fetchall()
        # Each LIMITES polygon is one stacking of bodies: an upper one, a lower one, or both.
        # "Masse Inférieure" polygons put a body under a former one (BERWE017, BERWM015,
        # BERWM016) that is no longer in MESO__DESC. SPW's official areas leave them out
        # (BERWM011: 448 km² without them, 799 with), so the drawn areas do too.
        limits = db.execute(
            "SELECT geom, cod_massup, cod_masinf FROM MESO__LIMITES "
            "WHERE config_cplx_masse <> 'Masse Inférieure'"
        ).fetchall()

    polygons_by_code: dict[str, list] = {}
    for blob, upper_code, lower_code in limits:
        polygon = geopackage_geometry(blob)
        for code in {upper_code, lower_code} - {None, ""}:
            polygons_by_code.setdefault(code.strip(), []).append(polygon)

    features = []
    for code, name, formation, district, area_km2, description_url in descriptions:
        code = code.strip()
        if code not in polygons_by_code:
            raise ValueError(f"Groundwater body {code} has no area in MESO__LIMITES")
        area_lambert2008 = unary_union(polygons_by_code[code]).simplify(
            SIMPLIFY_TOLERANCE_M, preserve_topology=True
        )
        area_wgs84 = transform(area_lambert2008, _LAMBERT2008_TO_WGS84.transform, interleaved=False)
        area_wgs84 = set_precision(area_wgs84, 10**-WGS84_DECIMALS)
        features.append(
            {
                "type": "Feature",
                "properties": {
                    "code": code,
                    "name": name.strip(),
                    "formation": formation.strip(),
                    "district": district.strip(),
                    "areaKm2": float(area_km2),
                    "descriptionUrl": description_url.strip(),
                },
                "geometry": mapping(area_wgs84),
            }
        )
    return features


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--out", type=Path, default=REPO_ROOT / "data" / GROUNDWATER_BODIES_PATH,
                        help="GeoJSON to write (default: data/meso/groundwater_bodies.geojson)")
    args = parser.parse_args()

    with tempfile.TemporaryDirectory() as tmp:
        zip_path = Path(tmp) / "groundwater_bodies.zip"
        print(f"Downloading {MESO_GEOPACKAGE_URL}")
        urllib.request.urlretrieve(MESO_GEOPACKAGE_URL, zip_path)
        with zipfile.ZipFile(zip_path) as archive:
            archive.extract("MESO.gpkg", tmp)
        features = read_groundwater_bodies_gpkg(Path(tmp) / "MESO.gpkg")

    collection = {"type": "FeatureCollection", "features": features}
    args.out.parent.mkdir(parents=True, exist_ok=True)
    with args.out.open("w", encoding="utf-8", newline="\n") as f:
        json.dump(collection, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    print(f"{len(features)} Groundwater bodies written to {args.out} "
          f"({args.out.stat().st_size / 1024:.0f} KiB)")


if __name__ == "__main__":
    main()
