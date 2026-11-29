"""Regenerate the tiny fixture snapshot under tests/fixtures/snapshot/.

The snapshot mirrors the layout and quirks of a real SPW delivery in data/:
a Lambert 72 station shapefile plus one Series spreadsheet per Station, and
the Groundwater body GeoJSON that `fetch-groundwater-bodies` writes. Its
output is committed; re-run this script only when the fixture must change:

    uv run python tests/fixtures/make_snapshot.py
"""

import json
from datetime import datetime
from pathlib import Path

import openpyxl
import shapefile

SNAPSHOT = Path(__file__).parent / "snapshot" / "4a-piezo"
REGISTRY_DIR = SNAPSHOT / "Couche carto Stations"
SERIES_DIR = SNAPSHOT / "Données stations"
BODIES_PATH = Path(__file__).parent / "snapshot" / "meso" / "groundwater_bodies.geojson"

# Same projection file as the real delivery.
LAMBERT72_PRJ = (
    'PROJCS["Belge_Lambert_1972",GEOGCS["GCS_Belge_1972",DATUM["D_Belge_1972",'
    'SPHEROID["International_1924",6378388.0,297.0]],PRIMEM["Greenwich",0.0],'
    'UNIT["Degree",0.0174532925199433]],PROJECTION["Lambert_Conformal_Conic"],'
    'PARAMETER["False_Easting",150000.01256],PARAMETER["False_Northing",5400088.4378],'
    'PARAMETER["Central_Meridian",4.367486666666666],PARAMETER["Standard_Parallel_1",49.8333339],'
    'PARAMETER["Standard_Parallel_2",51.16666723333333],PARAMETER["Latitude_Of_Origin",90.0],'
    'UNIT["Meter",1.0]]'
)

# Registry records. PZ1095 and PZ1220 are copied from the real shapefile.
# PZ9001 is a Station with no Series; PZ9003 has too short a Series for a Status,
# no ground elevation (Z_TOPO), and only the top of its screen: the registry allows both.
STATIONS = [
    dict(OBJECTID=101, CODE_MESO="BERWM092", ID_PZ="1095", OUVR_CODE="67/7/6/003",
         OUVR_NOM="BEAUBAN", COMMUNE="Florenville", ANC_COMMUN="Florenville",
         OUVR_NAT_C="PF", OUVR_NAT_D="PUITS FORE", DCE_RESEAU="Oui",
         TYPE_ENR="automatique avec télétransmission des données",
         X_LB72=216802.0, Y_LB72=42275.0, Z_REPERE=359.7, Z_TOPO=359.13,
         PROFONDEUR=76.6, CREPINE_DE=38.0, CREPINE_FI=76.6),
    dict(OBJECTID=106, CODE_MESO="BERWE061", ID_PZ="1220", OUVR_CODE="37/2/3/004",
         OUVR_NOM="FORAGE F4 HERINNES", COMMUNE="Pecq", ANC_COMMUN="Hérinnes",
         OUVR_NAT_C="PF", OUVR_NAT_D="PUITS FORE", DCE_RESEAU="Oui",
         TYPE_ENR="automatique avec télétransmission des données",
         X_LB72=79452.0, Y_LB72=157087.0, Z_REPERE=14.34, Z_TOPO=13.37,
         PROFONDEUR=37.0, CREPINE_DE=30.0, CREPINE_FI=36.0),
    dict(OBJECTID=900, CODE_MESO="BERWM092", ID_PZ="9001", OUVR_CODE="00/0/0/001",
         OUVR_NOM="SANS CHRONIQUE", COMMUNE="Namur", ANC_COMMUN="Namur",
         OUVR_NAT_C="PZ", OUVR_NAT_D="PIEZOMETRE", DCE_RESEAU="Non",
         TYPE_ENR="manuel", X_LB72=185000.0, Y_LB72=128000.0, Z_REPERE=90.5,
         Z_TOPO=90.0, PROFONDEUR=20.0, CREPINE_DE=10.0, CREPINE_FI=20.0),
    dict(OBJECTID=901, CODE_MESO="BERWM092", ID_PZ="9003", OUVR_CODE="00/0/0/003",
         OUVR_NOM="HISTORIQUE COURT", COMMUNE="Gembloux", ANC_COMMUN="Gembloux",
         OUVR_NAT_C="PZ", OUVR_NAT_D="PIEZOMETRE", DCE_RESEAU="Non",
         TYPE_ENR="manuel", X_LB72=170000.0, Y_LB72=140000.0, Z_REPERE=160.5,
         Z_TOPO=None, PROFONDEUR=30.0, CREPINE_DE=15.0, CREPINE_FI=None),
]


def write_registry() -> None:
    REGISTRY_DIR.mkdir(parents=True, exist_ok=True)
    with shapefile.Writer(str(REGISTRY_DIR / "RES_PIEZO__STATIONS"),
                          shapeType=shapefile.POINT, encoding="latin1") as w:
        w.field("OBJECTID", "N", 38, 0)
        for name, size in [("CODE_MESO", 15), ("ID_PZ", 10), ("OUVR_CODE", 20),
                           ("OUVR_NOM", 254), ("COMMUNE", 50), ("ANC_COMMUN", 50),
                           ("OUVR_NAT_C", 10), ("OUVR_NAT_D", 60), ("DCE_RESEAU", 5),
                           ("TYPE_ENR", 100)]:
            w.field(name, "C", size)
        for name in ["X_LB72", "Y_LB72", "Z_REPERE", "Z_TOPO", "PROFONDEUR",
                     "CREPINE_DE", "CREPINE_FI"]:
            w.field(name, "N", 38, 8)
        for s in STATIONS:
            w.point(s["X_LB72"], s["Y_LB72"])
            w.record(**s)
    (REGISTRY_DIR / "RES_PIEZO__STATIONS.prj").write_text(LAMBERT72_PRJ, encoding="ascii")


def write_series(filename: str, code: str, name: str, lat: str, lon: str,
                 rows: list[tuple[datetime, float]], row_count: int | float) -> None:
    """Write one Series spreadsheet in the SPW layout (`#` header, then rows)."""
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = f"DESO_{code}_Prof_Cmd.Rel.Abs"[:31]
    for row in [
        ("#Numéro Station", code),
        ("#Nom Station", name),
        ("#Latitude Station", lat),
        ("#Longitude Station", lon),
        ("#Nom Paramètre", "Profondeur"),
        ("#Nom Chronique", "20b-Profondeur.Jour.Complete.Sol_WEB"),
        ("#Nom Unité", "meter"),
        ("#Lignes", row_count),
        ("#", None),
        ("#Timestamp", "Value"),
        *rows,
    ]:
        ws.append(row)
    SERIES_DIR.mkdir(parents=True, exist_ok=True)
    wb.save(SERIES_DIR / filename)


def square(longitude: float, latitude: float, half_side: float = 0.05) -> dict:
    """A small WGS84 square polygon centred on a point."""
    w, e = longitude - half_side, longitude + half_side
    s, n = latitude - half_side, latitude + half_side
    return {"type": "Polygon", "coordinates": [[[w, s], [e, s], [e, n], [w, n], [w, s]]]}


SHEETS_URL = ("https://environnement.wallonie.be/files/eDocs%20Environnement/Milieux/Eau/"
              "DirectiveCadreEau/Data-EDL/FichesMassesEau/FichesMESo/")

# Groundwater bodies, in the layout `fetch-groundwater-bodies` writes. Attributes are
# copied from the real MESO layer; the geometry is a stand-in square near each body's
# Stations. BERWM094 has no Station, as in the real network.
GROUNDWATER_BODIES = [
    dict(code="BERWM092", name="Lias inférieur (Sinémurien) - district de la Meuse",
         formation="Formations du Secondaire Jurassique", district="Meuse", areaKm2=524.0,
         geometry=square(5.29, 49.69)),
    dict(code="BERWE061", name="Sables du Thanétien des Flandres",
         formation="Sables du Tertiaire et Dépôts du Quaternaire", district="Escaut",
         areaKm2=389.0, geometry=square(3.37, 50.72)),
    dict(code="BERWM094", name="Calcaires du Bajocien-Bathonien (Dogger)",
         formation="Formations du Secondaire Jurassique", district="Meuse", areaKm2=53.0,
         geometry=square(5.6, 49.6)),
]


def write_groundwater_bodies() -> None:
    features = []
    for body in GROUNDWATER_BODIES:
        properties = {k: v for k, v in body.items() if k != "geometry"}
        properties["descriptionUrl"] = f"{SHEETS_URL}{body['code'][2:]}.pdf"
        features.append({"type": "Feature", "properties": properties, "geometry": body["geometry"]})
    BODIES_PATH.parent.mkdir(parents=True, exist_ok=True)
    BODIES_PATH.write_text(
        json.dumps({"type": "FeatureCollection", "features": features}, ensure_ascii=False, indent=1)
        + "\n",
        encoding="utf-8",
        newline="\n",
    )


def main() -> None:
    write_registry()
    write_groundwater_bodies()
    # Monthly readings, then daily ones. Ends on the snapshot's As-of date.
    # The row count is stored as a float, and values carry decimal noise.
    # Status: 16 earlier Februaries from 40.0 m (2010) to 41.5 m (2025); February
    # 2026 averages 41.35 m, so 2 earlier years are deeper: P = 12.5, low.
    # The partial March 2026 is much shallower and must be ignored.
    pz1095 = [
        (datetime(2010, 1, 20), 41.58),
        *[(datetime(2010 + i, 2, 15), 40.0 + 0.1 * i) for i in range(16)],
        (datetime(2010, 3, 23), 41.230000000000004),
        *[(datetime(2026, 2, day), 41.3 if day <= 14 else 41.4) for day in range(1, 29)],
        (datetime(2026, 3, 9), 39.1),
        (datetime(2026, 3, 10), 39.105000000000004),
        (datetime(2026, 3, 11), 39.11),
    ]
    write_series("DESO_PZ1095_Prof_CmdRelAbsCompSolWEB.xlsx", "PZ1095", "BEAUBAN",
                 "49.688369233214", "5.29449486022381", pz1095, float(len(pz1095)))
    # Delivered under a different file name, with an integer row count.
    # Stale: last measured 2025-12-31. It keeps the Status of December 2025, which
    # is shallower than all 14 earlier Decembers: P = 100, very high.
    pz1220 = [
        (datetime(2011, 1, 27), 3.16),
        *[(datetime(2011 + i, 12, 15), 3.5 + 0.05 * i) for i in range(14)],
        (datetime(2025, 12, 30), 3.3000000000000003),
        (datetime(2025, 12, 31), 3.36),
    ]
    write_series("Chroniques_piézométriques.xlsx", "PZ1220", "FORAGE F4 HERINNES",
                 "50.7200667", "3.3696768", pz1220, len(pz1220))
    # A Series with no Station in the registry.
    pz9002 = [(datetime(2020, 5, 1), 12.0), (datetime(2026, 2, 1), 11.5)]
    write_series("DESO_PZ9002_Prof_CmdRelAbsCompSolWEB.xlsx", "PZ9002", "SANS STATION",
                 "50.4", "4.8", pz9002, float(len(pz9002)))
    # Insufficient history: only 6 Februaries before February 2026.
    pz9003 = [
        *[(datetime(2020 + i, 2, 15), 8.0 + 0.1 * i) for i in range(7)],
        *[(datetime(2026, 3, day), 8.2) for day in range(1, 6)],
    ]
    write_series("DESO_PZ9003_Prof_CmdRelAbsCompSolWEB.xlsx", "PZ9003", "HISTORIQUE COURT",
                 "50.5", "4.7", pz9003, float(len(pz9003)))

if __name__ == "__main__":
    main()
