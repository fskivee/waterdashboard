"""Seam B: the Status module, table-style against ADR 0001."""

from datetime import date, timedelta

import pytest

from dashboard_pipeline.series_reader import Series
from dashboard_pipeline.status import Assessed, InsufficientHistory, assess_status, is_stale

AS_OF = date(2026, 3, 11)


def series(readings: dict[date, float]) -> Series:
    dates = sorted(readings)
    return Series("PZ1", {}, dates, [readings[d] for d in dates])


def february_history(depth_to_water_by_year: dict[int, float]) -> dict[date, float]:
    """One reading on 15 February of each year."""
    return {date(year, 2, 15): depth for year, depth in depth_to_water_by_year.items()}


def test_rates_the_latest_complete_month_against_the_same_month_in_earlier_years():
    # Ten earlier Februaries from 40.0 m (wettest) to 40.9 m (driest).
    readings = february_history({2016 + i: 40.0 + 0.1 * i for i in range(10)})
    # February 2026 at 40.75 m: deeper than 2 of the 10 earlier years.
    readings[date(2026, 2, 10)] = 40.75

    assert assess_status(series(readings), AS_OF) == Assessed(
        status_class="low", percentile=20.0, assessed_month=date(2026, 2, 1)
    )


def test_a_partial_current_month_is_ignored():
    readings = february_history({2016 + i: 40.0 + 0.1 * i for i in range(10)})
    readings[date(2026, 2, 10)] = 40.75
    # March 2026 is still filling in on the As-of date, and very dry so far.
    for day in range(1, 12):
        readings[date(2026, 3, day)] = 50.0

    status = assess_status(series(readings), AS_OF)

    assert status.assessed_month == date(2026, 2, 1)
    assert status.status_class == "low"


def test_a_month_is_complete_on_its_last_day():
    readings = {date(2016 + i, 3, 15): 40.0 for i in range(10)}
    readings[date(2026, 3, 31)] = 40.0

    status = assess_status(series(readings), date(2026, 3, 31))

    assert status.assessed_month == date(2026, 3, 1)


def test_a_station_with_no_reading_last_month_is_assessed_on_its_latest_month_with_data():
    readings = {date(2015 + i, 1, 15): 40.0 for i in range(11)}

    status = assess_status(series(readings), AS_OF)

    assert status.assessed_month == date(2025, 1, 1)


def test_exactly_eight_earlier_years_are_enough():
    readings = february_history({2018 + i: 40.0 + 0.1 * i for i in range(8)})
    readings[date(2026, 2, 10)] = 40.35

    status = assess_status(series(readings), AS_OF)

    assert status == Assessed(status_class="normal", percentile=50.0, assessed_month=date(2026, 2, 1))


def test_seven_earlier_years_give_insufficient_history_with_the_years_available():
    readings = february_history({2019 + i: 40.0 + 0.1 * i for i in range(7)})
    readings[date(2026, 2, 10)] = 40.35
    # Other calendar months don't count as reference years for February.
    readings.update({date(2010 + i, 6, 15): 40.0 for i in range(10)})

    assert assess_status(series(readings), AS_OF) == InsufficientHistory(
        years_available=7, assessed_month=date(2026, 2, 1)
    )


def test_a_series_with_no_complete_month_has_insufficient_history():
    readings = {date(2026, 3, 1) + timedelta(days=d): 40.0 for d in range(11)}

    assert assess_status(series(readings), AS_OF) == InsufficientHistory(
        years_available=0, assessed_month=None
    )


def test_early_years_with_one_reading_a_month_weigh_the_same_as_daily_years():
    # 2016-2025: one February reading each, from 40.0 to 40.9 m.
    readings = february_history({2016 + i: 40.0 + 0.1 * i for i in range(10)})
    # February 2026 read daily: 14 days at 40.7 m and 14 at 40.8 m average 40.75 m.
    for day in range(1, 29):
        readings[date(2026, 2, day)] = 40.7 if day <= 14 else 40.8

    status = assess_status(series(readings), AS_OF)

    assert status.percentile == 20.0


def test_monthly_means_are_compared_to_the_millimetre():
    readings = february_history({2016 + i: 40.0 + 0.1 * i for i in range(10)})
    # 40.600, 40.600 and 40.601 m average 40.6003 m, which rounds to 40.600 m:
    # the same mean as February 2022, so a tie.
    readings.update({date(2026, 2, 9): 40.6, date(2026, 2, 10): 40.6, date(2026, 2, 11): 40.601})

    status = assess_status(series(readings), AS_OF)

    # 3 deeper years and 1 tie out of 10.
    assert status.percentile == 35.0


def test_tied_years_count_half():
    # Every earlier February is the same as February 2026.
    readings = february_history({2016 + i: 40.0 for i in range(10)})
    readings[date(2026, 2, 10)] = 40.0

    status = assess_status(series(readings), AS_OF)

    assert status.percentile == 50.0
    assert status.status_class == "normal"


def test_the_deepest_month_on_record_is_very_low_and_the_shallowest_very_high():
    history = february_history({2016 + i: 40.0 + 0.1 * i for i in range(10)})

    deepest = assess_status(series({**history, date(2026, 2, 10): 45.0}), AS_OF)
    shallowest = assess_status(series({**history, date(2026, 2, 10): 35.0}), AS_OF)

    # A larger Depth to water means less water, so the ranking is flipped.
    assert (deepest.status_class, deepest.percentile) == ("veryLow", 0.0)
    assert (shallowest.status_class, shallowest.percentile) == ("veryHigh", 100.0)


@pytest.mark.parametrize(
    ("n_deeper", "n_equal", "expected_percentile", "expected_class"),
    [
        (2, 0, 10.0, "veryLow"),
        (2, 1, 12.5, "low"),
        (5, 0, 25.0, "low"),
        (5, 1, 27.5, "normal"),
        (14, 1, 72.5, "normal"),
        (15, 0, 75.0, "high"),
        (17, 1, 87.5, "high"),
        (18, 0, 90.0, "veryHigh"),
    ],
)
def test_class_boundaries_at_exactly_10_25_75_and_90(
    n_deeper, n_equal, expected_percentile, expected_class
):
    # 20 reference years: n_deeper at 45 m, n_equal at 40 m, the rest at 35 m.
    depths_to_water = [45.0] * n_deeper + [40.0] * n_equal
    depths_to_water += [35.0] * (20 - len(depths_to_water))
    readings = february_history({2006 + i: depth for i, depth in enumerate(depths_to_water)})
    readings[date(2026, 2, 10)] = 40.0

    status = assess_status(series(readings), AS_OF)

    assert (status.percentile, status.status_class) == (expected_percentile, expected_class)


@pytest.mark.parametrize(
    ("last_measurement_date", "expected_stale"),
    [(date(2026, 1, 10), False), (date(2026, 1, 9), True)],
)
def test_a_station_is_stale_when_its_last_measurement_is_more_than_60_days_old(
    last_measurement_date, expected_stale
):
    # 2026-01-10 is exactly 60 days before the As-of date.
    assert is_stale(last_measurement_date, AS_OF) is expected_stale
