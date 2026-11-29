# Groundwater Status from monthly-mean percentiles

A Station's Status is the percentile rank of its mean Depth to water for the **latest complete month**, compared with that same calendar month's means in all its earlier years. The ranking is inverted, because a greater depth means less water. The rank maps to five classes: very low ≤10%, low 10–25%, normal 25–75%, high 75–90%, very high >90%. A Station with fewer than 8 earlier years of data for that month gets "insufficient history". A Groundwater body's Status is the median percentile of its non-stale Stations; with fewer than 3 such Stations it gets "insufficient data". The class distribution is always shown next to it.

We use monthly means, not daily values, because the Series are monthly before about 2015 and daily after. Monthly means smooth sensor noise and follow the approach of BRGM's IPS indicator. We use only complete months so the Status doesn't move day by day as a month fills in.

## Considered Options

- **Day-of-year window (±15 days)**: rejected because it doesn't work on the early monthly-only years.
- **Partial current month**: rejected because it's unstable early in the month and not comparable with full-month means.
- **Fixed reference period (e.g. 2010–2024)**: rejected because it would leave newer Stations with no Status. Using all earlier years means each Station has its own reference period.
- **Mean or majority vote for the Groundwater body rollup**: rejected because the median holds up against one outlier Station, which matters when a body has only 3 to 5 wells.
