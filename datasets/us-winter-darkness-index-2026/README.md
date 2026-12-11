# 2026 US Winter Darkness Index (CC BY 4.0 Open Dataset)

Published by **[Calibrate](https://calibrate.day)** (Dr. Abud Bakri, MD) — live interactive report at **[calibrate.day/studies/us-winter-darkness-index](https://calibrate.day/studies/us-winter-darkness-index)**.

## Summary
NOAA Solar Position calculations for the **100 largest US cities** on **Winter Solstice 2026 (December 21, 2026)**, measuring civil dawn, apparent sunrise, solar noon, apparent sunset, civil dusk, total geometric daylight, and whether a 7:00 AM wake time occurs in darkness.

## Files
- `data.csv` — Flat tabular CSV ready for R, Python/pandas, Excel, and data journalism.
- `data.json` — Structured JSON with city coordinates, IANA timezone, and solar timestamps.

## Key Headline Findings
- **83 of the 100 largest US cities** experience sunrise after 7:00 AM local time on Winter Solstice 2026.
- Western edges of US time zones (including **Indianapolis, IN at 8:02 AM** and **Detroit, MI**) suffer severe clock-vs-sun morning darkness even at mid-latitudes.
- Computed reproducibly via [`@calibrate-day/circadian-math`](https://github.com/SalmaanRauf/circadian-math) (`solarTimes`) and live tools at [calibrate.day/tools/morning-light-planner](https://calibrate.day/tools/morning-light-planner).

## License & Citation
Licensed under **CC BY 4.0** — free to republish, analyze, and embed with attribution to `Calibrate (https://calibrate.day/studies/us-winter-darkness-index)`.
