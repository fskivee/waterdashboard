"""Status of one Station, exactly as ADR 0001 defines it.

Pure: one Series and the As-of date in, one Status assessment out.
"""

import calendar
from dataclasses import dataclass
from datetime import date
from decimal import ROUND_HALF_UP, Decimal
from fractions import Fraction

from .series_reader import Series

MIN_REFERENCE_YEARS = 8
STALE_AFTER_DAYS = 60


@dataclass(frozen=True)
class Assessed:
    """The assessed month ranked against N >= 8 reference years."""

    status_class: str  # veryLow, low, normal, high or veryHigh
    percentile: float  # 0-100; high means more water than usual
    assessed_month: date  # first day of the month


@dataclass(frozen=True)
class InsufficientHistory:
    """Fewer than 8 reference years for the assessed month."""

    years_available: int
    assessed_month: date | None  # None when the Series has no complete month yet


def assess_status(series: Series, as_of: date) -> Assessed | InsufficientHistory:
    mean_depth_to_water_mm = _monthly_mean_depth_to_water_mm(series)
    complete_months = [m for m in mean_depth_to_water_mm if _is_complete(m, as_of)]
    if not complete_months:
        return InsufficientHistory(years_available=0, assessed_month=None)

    assessed_month = max(complete_months)
    assessed_depth_to_water_mm = mean_depth_to_water_mm[assessed_month]
    reference_depth_to_water_mm = [
        mean_mm
        for month, mean_mm in mean_depth_to_water_mm.items()
        if month.month == assessed_month.month and month.year < assessed_month.year
    ]
    n_reference_years = len(reference_depth_to_water_mm)
    if n_reference_years < MIN_REFERENCE_YEARS:
        return InsufficientHistory(years_available=n_reference_years, assessed_month=assessed_month)

    # A deeper mean means drier, so the years deeper than this month push P up.
    n_deeper = sum(1 for mm in reference_depth_to_water_mm if mm > assessed_depth_to_water_mm)
    n_equal = sum(1 for mm in reference_depth_to_water_mm if mm == assessed_depth_to_water_mm)
    percentile = 100 * (n_deeper + Fraction(n_equal, 2)) / n_reference_years
    return Assessed(
        status_class=status_class(percentile),
        percentile=round(float(percentile), 1),
        assessed_month=assessed_month,
    )


def is_stale(last_measurement_date: date, as_of: date) -> bool:
    return (as_of - last_measurement_date).days > STALE_AFTER_DAYS


def _monthly_mean_depth_to_water_mm(series: Series) -> dict[date, int]:
    """Mean of each calendar month's Depth to water readings, rounded to the millimetre."""
    readings_m: dict[date, list[Decimal]] = {}
    for day, depth_to_water_m in zip(series.dates, series.depth_to_water_m):
        # Decimal of the printed value, so float noise can't tip a half-millimetre.
        readings_m.setdefault(day.replace(day=1), []).append(Decimal(str(depth_to_water_m)))
    return {
        month: int((sum(values) / len(values) * 1000).quantize(Decimal(1), ROUND_HALF_UP))
        for month, values in readings_m.items()
    }


def _is_complete(month: date, as_of: date) -> bool:
    last_day = calendar.monthrange(month.year, month.month)[1]
    return as_of >= month.replace(day=last_day)


def status_class(percentile: Fraction | Decimal | float) -> str:
    """The class of a percentile, for a Station or a Groundwater body."""
    # Symmetric boundaries: ADR 0001, method detail 6.
    if percentile <= 10:
        return "veryLow"
    if percentile <= 25:
        return "low"
    if percentile < 75:
        return "normal"
    if percentile < 90:
        return "high"
    return "veryHigh"
