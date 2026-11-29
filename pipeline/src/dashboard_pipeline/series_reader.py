"""Reads one SPW Series spreadsheet of Depth to water."""

import warnings
from dataclasses import dataclass
from datetime import date, datetime
from pathlib import Path

import openpyxl

# SPW values carry float noise (39.105000000000004); millimetres are the real precision.
_DEPTH_TO_WATER_DECIMALS = 3


@dataclass(frozen=True)
class Series:
    station_code: str
    header: dict[str, object]
    dates: list[date]
    depth_to_water_m: list[float]

    @property
    def last_measurement_date(self) -> date:
        return self.dates[-1]


def read_series(path: Path) -> Series:
    """Parse the `#`-prefixed header and the timestamp/value rows, ordered by date.

    The header's row count is ignored: SPW stores it sometimes as a float and
    sometimes as an int, and the rows themselves are authoritative.
    """
    with warnings.catch_warnings():
        # SPW workbooks ship without a default style; openpyxl warns on each one.
        warnings.filterwarnings("ignore", "Workbook contains no default style", UserWarning)
        workbook = openpyxl.load_workbook(path, read_only=True, data_only=True)
    try:
        sheet = workbook.worksheets[0]
        header: dict[str, object] = {}
        depth_to_water_by_date: dict[date, float] = {}
        for row in sheet.iter_rows(values_only=True):
            if not row:
                continue
            first = row[0]
            if isinstance(first, str) and first.startswith("#"):
                header[first[1:].strip()] = row[1] if len(row) > 1 else None
            elif isinstance(first, datetime) and len(row) > 1 and isinstance(row[1], (int, float)):
                depth_to_water_by_date[first.date()] = round(float(row[1]), _DEPTH_TO_WATER_DECIMALS)
    finally:
        workbook.close()

    station_code = str(header.get("Numéro Station") or "").strip()
    if not station_code:
        raise ValueError(f"{path.name}: no Station code in the Series header")
    if not depth_to_water_by_date:
        raise ValueError(f"{path.name}: the Series has no measurements")
    dates = sorted(depth_to_water_by_date)
    return Series(
        station_code=station_code,
        header=header,
        dates=dates,
        depth_to_water_m=[depth_to_water_by_date[d] for d in dates],
    )
