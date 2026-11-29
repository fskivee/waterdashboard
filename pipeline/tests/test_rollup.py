"""Seam B: the Rollup module, table-style against ADR 0001 (method detail 8)."""

from datetime import date

import pytest

from dashboard_pipeline.rollup import (
    BodyAssessed,
    InsufficientData,
    RatedStation,
    count_bodies_by_category,
    count_by_category,
    roll_up,
)
from dashboard_pipeline.status import Assessed, InsufficientHistory, status_class

FEBRUARY_2026 = date(2026, 2, 1)
BODY = "BERWM092"


def rated(percentile: float, *, stale: bool = False, body: str | None = BODY) -> RatedStation:
    status = Assessed(status_class(percentile), percentile, FEBRUARY_2026)
    return RatedStation(groundwater_body_code=body, status=status, stale=stale)


def short_history(*, stale: bool = False, body: str | None = BODY) -> RatedStation:
    status = InsufficientHistory(years_available=6, assessed_month=FEBRUARY_2026)
    return RatedStation(groundwater_body_code=body, status=status, stale=stale)


def test_a_body_gets_the_median_percentile_of_its_stations():
    rollup = roll_up(BODY, [rated(5.0), rated(50.0), rated(95.0)])
    assert rollup.status == BodyAssessed(status_class="normal", median_percentile=50.0)


def test_an_even_count_takes_the_mean_of_the_two_middle_percentiles():
    # Middle values 20.0 and 30.0: the median 25.0 sits on the low/normal boundary.
    rollup = roll_up(BODY, [rated(30.0), rated(5.0), rated(20.0), rated(95.0)])
    assert rollup.status == BodyAssessed(status_class="low", median_percentile=25.0)


def test_an_even_median_is_rounded_to_one_decimal_after_classing():
    # Median 10.05: low, although it prints as 10.1 only after rounding half up.
    rollup = roll_up(BODY, [rated(10.0), rated(10.1), rated(80.0), rated(2.0)])
    assert rollup.status == BodyAssessed(status_class="low", median_percentile=10.1)


def test_stale_stations_are_left_out_of_the_median():
    # Without the exclusion the two Stale very-high Stations would pull the median up.
    stations = [rated(5.0), rated(8.0), rated(12.0), rated(100.0, stale=True), rated(95.0, stale=True)]
    assert roll_up(BODY, stations).status == BodyAssessed(status_class="veryLow", median_percentile=8.0)


def test_stations_with_insufficient_history_are_left_out_of_the_median():
    stations = [rated(40.0), rated(50.0), short_history(), short_history()]
    assert roll_up(BODY, stations).status == InsufficientData(usable_stations=2)


def test_fewer_than_3_usable_stations_give_insufficient_data():
    stations = [rated(40.0), rated(50.0), rated(60.0, stale=True)]
    assert roll_up(BODY, stations).status == InsufficientData(usable_stations=2)


def test_exactly_3_usable_stations_are_enough():
    assert isinstance(roll_up(BODY, [rated(40.0), rated(50.0), rated(60.0)]).status, BodyAssessed)


def test_a_body_without_stations_has_insufficient_data():
    assert roll_up(BODY, []).status == InsufficientData(usable_stations=0)


def test_stations_without_a_body_never_count():
    stations = [rated(5.0), rated(8.0), rated(95.0, body=None), rated(90.0, body=None)]
    rollup = roll_up(BODY, stations)
    assert rollup.status == InsufficientData(usable_stations=2)
    assert sum(rollup.distribution.values()) == 2


def test_stations_of_another_body_never_count():
    stations = [rated(5.0), rated(8.0), rated(12.0), rated(95.0, body="BERWE061")]
    rollup = roll_up(BODY, stations)
    assert rollup.status == BodyAssessed(status_class="veryLow", median_percentile=8.0)
    assert rollup.distribution["veryHigh"] == 0


def test_the_distribution_is_included_even_with_insufficient_data():
    rollup = roll_up(BODY, [rated(50.0), short_history(), rated(95.0, stale=True)])
    assert rollup.status == InsufficientData(usable_stations=1)
    assert rollup.distribution == {
        "veryLow": 0,
        "low": 0,
        "normal": 1,
        "high": 0,
        "veryHigh": 0,
        "insufficientHistory": 1,
        "stale": 1,
    }


def test_a_stale_station_counts_as_stale_never_in_its_last_class():
    stations = [rated(5.0, stale=True), short_history(stale=True), rated(50.0), short_history()]
    assert count_by_category(stations) == {
        "veryLow": 0,
        "low": 0,
        "normal": 1,
        "high": 0,
        "veryHigh": 0,
        "insufficientHistory": 1,
        "stale": 2,
    }


def test_count_by_category_lists_every_category_in_order():
    assert list(count_by_category([])) == [
        "veryLow",
        "low",
        "normal",
        "high",
        "veryHigh",
        "insufficientHistory",
        "stale",
    ]


def test_count_by_category_counts_stations_of_every_body_and_none():
    stations = [rated(5.0), rated(5.0, body="BERWE061"), rated(5.0, body=None)]
    assert count_by_category(stations)["veryLow"] == 3


@pytest.mark.parametrize(
    ("percentiles", "expected"),
    [([], "insufficientData"), ([2.0, 4.0, 6.0], "veryLow"), ([95.0, 96.0, 97.0], "veryHigh")],
)
def test_bodies_are_counted_per_class_and_insufficient_data(percentiles, expected):
    rollups = [
        roll_up(BODY, [rated(p) for p in percentiles]),
        roll_up("BERWE061", [rated(50.0, body="BERWE061")] * 3),
    ]
    counts = count_bodies_by_category(rollups)
    assert list(counts) == ["veryLow", "low", "normal", "high", "veryHigh", "insufficientData"]
    assert counts[expected] == 1
    assert counts["normal"] == 1
    assert sum(counts.values()) == 2
