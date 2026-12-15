# Griha Lok Birth Chart

The Vedic birth chart calculator behind **navgraha.grihalok.com**, published by
[Griha Lok](https://grihalok.com).

Enter a date, time and place of birth and it returns the full sidereal chart: planetary positions with
nakshatras and Graha Info flags (Pushkara, Mrityu bhaga, gandanta, sandhi, combustion and more),
24 divisional charts, Rasi / Bhava (Sripati) / Navamsa charts in North and South Indian styles, Vimshottari,
Yogini and Jaimini Chara dashas, Nadi progression, Tajaka Varshaphala (Muntha, year lord, Pancha-vargiya
and Harsha bala, Mudda dasha), Shadbala, Bhava bala, Vimshopaka, Ashtakavarga, Jaimini points and the panchang.
Nothing a visitor enters is stored.

## Settings
Swiss Ephemeris, Lahiri (Chitrapaksha) ayanamsa, true node, whole-sign houses, Parashari vargas,
7 chara karakas, Vimshottari year of 365.2425 days. Results are checked figure by figure against leading professional software.

## Run it
```
pip install -r requirements.txt -r requirements-build.txt
python build_places.py        # builds engine/places.json.gz, the town list (once)
uvicorn api:app
```
Then open http://localhost:8000 (or http://localhost:8000/?demo for a sample chart).
`python engine/chart.py "Name" YYYY-MM-DD HH:MM tz lat lon` prints a chart on the command line.

| Path | What it is |
|---|---|
| `api.py` | Web server: the page, `/api/places`, `/api/chart`, `/api/varsha`, `/api/docs` |
| `engine/` | The calculator (`chart.py` and its modules), Swiss Ephemeris files in `ephe/`, the town list |
| `static/` | The page: HTML, JavaScript, CSS, fonts |
| `Dockerfile` | Container build for hosting |

## Licence
Copyright © 2026 Griha Lok.

This program is free software: you can redistribute it and/or modify it under the terms of the
**GNU Affero General Public License, version 3** (see `LICENSE`). It is distributed without any warranty.

It uses the **Swiss Ephemeris** by Astrodienst AG, Switzerland, under the AGPL option of its dual licence
(© 1997–2021 Astrodienst AG). Town data from GeoNames (CC BY 4.0). Fonts Cinzel, Cormorant Garamond and Noto Serif Devanagari under the SIL Open Font Licence.

Astrological interpretation is not part of this software.
