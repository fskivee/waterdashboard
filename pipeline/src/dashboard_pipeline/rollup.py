"""Groundwater body Status and the Station counts, exactly as ADR 0001 defines them.

Pure: Station Statuses in, body Status and counts out. Every Station count on the
dashboard, the overview's and each body's class distribution, comes from
`count_by_category`, so they all follow one rule.
"""

from collections.abc import Iterable
from dataclasses import dataclass
from decimal import ROUND_HALF_UP, Decimal
from statistics import median

from .status import Assessed, InsufficientHistory, status_class

MIN_USABLE_STATIONS = 3

STATUS_CLASSES = ("veryLow", "low", "normal", "high", "veryHigh")
# A Stale Station counts as stale, never in its last class (GLOSSARY.md, *Stale*).
STATION_CATEGORIES = (*STATUS_CLASSES, "insufficientHistory", "stale")
BODY_CATEGORIES = (*STATUS_CLASSES, "insufficientData")


@dataclass(frozen=True)
class RatedStation:
    """What the rollup needs to know about one Station."""

    groundwater_body_code: str | None
    status: Assessed | InsufficientHistory
    stale: bool


@dataclass(frozen=True)
class BodyAssessed:
    """The median percentile of 3 or more usable Stations."""

    status_class: str  # veryLow, low, normal, high or veryHigh
    median_percentile: float  # 0-100, rounded to one decimal


@dataclass(frozen=True)
class InsufficientData:
    """Fewer than 3 usable Stations: not Stale, and with a Status."""

    usable_stations: int


@dataclass(frozen=True)
class BodyRollup:
    status: BodyAssessed | InsufficientData
    distribution: dict[str, int]  # count_by_category of the body's Stations


def station_category(station: RatedStation) -> str:
    if station.stale:
        return "stale"
    if isinstance(station.status, Assessed):
        return station.status.status_class
    return "insufficientHistory"


def count_by_category(stations: Iterable[RatedStation]) -> dict[str, int]:
    """Number of Stations in each category, every category present, in display order."""
    counts = dict.fromkeys(STATION_CATEGORIES, 0)
    for station in stations:
        counts[station_category(station)] += 1
    return counts


def roll_up(body_code: str, stations: Iterable[RatedStation]) -> BodyRollup:
    """The Status and class distribution of one body, from all Stations of any body."""
    own_stations = [s for s in stations if s.groundwater_body_code == body_code]
    # The percentiles as published, to one decimal, so the median matches the
    # figures a reader sees on the Station table. Decimal keeps the mean of the two
    # middle values exact before it is classed.
    usable_percentiles = [
        Decimal(str(s.status.percentile))
        for s in own_stations
        if not s.stale and isinstance(s.status, Assessed)
    ]
    status: BodyAssessed | InsufficientData
    if len(usable_percentiles) < MIN_USABLE_STATIONS:
        status = InsufficientData(usable_stations=len(usable_percentiles))
    else:
        median_percentile = median(usable_percentiles)
        status = BodyAssessed(
            status_class=status_class(median_percentile),
            median_percentile=float(median_percentile.quantize(Decimal("0.1"), ROUND_HALF_UP)),
        )
    return BodyRollup(status=status, distribution=count_by_category(own_stations))


def count_bodies_by_category(rollups: Iterable[BodyRollup]) -> dict[str, int]:
    """Number of Groundwater bodies in each class, or with insufficient data."""
    counts = dict.fromkeys(BODY_CATEGORIES, 0)
    for rollup in rollups:
        status = rollup.status
        counts[status.status_class if isinstance(status, BodyAssessed) else "insufficientData"] += 1
    return counts
