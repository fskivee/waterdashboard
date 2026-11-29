# Groundwater Status from monthly-mean percentiles

A Station's Status is the percentile rank of its mean Depth to water for the **latest complete month**, compared with that same calendar month's means in all its earlier years. The ranking is inverted, because a greater depth means less water. The rank maps to five classes: very low ≤10%, low 10–25%, normal 25–75%, high 75–90%, very high ≥90% (exact boundaries below). A Station with fewer than 8 earlier years of data for that month gets "insufficient history". A Groundwater body's Status is the median percentile of its non-stale Stations; with fewer than 3 such Stations it gets "insufficient data". The class distribution is always shown next to it.

We use monthly means, not daily values, because the Series are monthly before about 2015 and daily after. Monthly means smooth sensor noise and follow the approach of BRGM's IPS indicator. We use only complete months so the Status doesn't move day by day as a month fills in.

## Method details

_Amended 2026-11-29, before the first implementation, to make the method exact enough to test._

1. **Monthly mean.** A month's mean is the mean of all its Depth to water readings, rounded to the millimetre. A single reading is enough. Many wells are still read about once a month: since 2016, about 2,300 Station-months have fewer than 5 readings.
2. **Complete month.** A calendar month is complete when the As-of date falls on or after its last day.
3. **Assessed month.** This is the Station's most recent complete month with at least one reading. For most Stations in a snapshot it is the month before the As-of month: February 2026 for an As-of date of 2026-03-11. A Station with no reading that month is assessed on its previous month with data, and the page always names the month rated. A Stale Station keeps the Status of its own latest complete month, which is why it "keeps its last Status".
4. **Reference years.** These are all years before the assessed month's year in which the same calendar month has at least one reading. The Station needs at least 8 of them (N ≥ 8). Otherwise its Status is insufficient history, together with N.
5. **Percentile.** P = 100 × (n_deeper + ½ × n_equal) / N, where n_deeper counts the reference years whose mean is deeper than the assessed month's, and n_equal those with the same mean to the millimetre. A deeper mean means drier, so a high P means more water than usual. The driest month on record gets P = 0 when nothing ties with it.
6. **Classes.** The boundaries are symmetric, so swapping "more water" and "less water" swaps the classes exactly:

   | Class | Percentile |
   |---|---|
   | Very low (*très bas*) | P ≤ 10 |
   | Low (*bas*) | 10 < P ≤ 25 |
   | Normal (*normal*) | 25 < P < 75 |
   | High (*haut*) | 75 ≤ P < 90 |
   | Very high (*très haut*) | P ≥ 90 |

7. **Stale.** A Station is Stale when its last measurement is more than 60 days before the As-of date.
8. **Groundwater body rollup.** It uses the Stations that are not Stale and have a Status, so Stations with insufficient history don't count. With 3 or more such Stations, the body gets the median of their percentiles (the mean of the two middle values when the count is even), mapped to the classes above. With fewer, it gets insufficient data.

## Considered Options

- **Day-of-year window (±15 days)**: rejected because it doesn't work on the early monthly-only years.
- **Partial current month**: rejected because it's unstable early in the month and not comparable with full-month means.
- **Fixed reference period (e.g. 2010–2024)**: rejected because it would leave newer Stations with no Status. Using all earlier years means each Station has its own reference period.
- **Mean or majority vote for the Groundwater body rollup**: rejected because the median holds up against one outlier Station, which matters when a body has only 3 to 5 wells.
- **A minimum number of readings per month** (e.g. 15 days): rejected because it would drop the many wells still read about once a month.
- **No Status when the month before the As-of month has no reading**: rejected because 11 Series in the 2026-03-11 snapshot have no February reading without being Stale. Rating their latest month with data, and naming it, keeps them on the map.
- **Strict "very high >90%", as first written**: changed to ≥90 to mirror "very low ≤10". With few reference years, P takes coarse steps and often lands exactly on a boundary. At N = 10 (steps of 5), the asymmetric version rated P = 10 very low but P = 90 only high.
- **Weak or strict ranking instead of mid-rank for ties**: rejected because each one pushes ties to one side. Mid-rank keeps a month equal to every reference year at P = 50.
