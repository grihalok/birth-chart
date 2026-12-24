# Griha Lok Birth Chart

The Vedic birth chart calculator behind **navgraha.grihalok.com**, published by
[Griha Lok](https://grihalok.com).

Enter a date, time and place of birth and it returns the full sidereal chart: planetary positions with
nakshatras and Graha Info flags (Pushkara, Mrityu bhaga, gandanta, sandhi, combustion and more),
24 divisional charts, Rasi / Bhava (Sripati) / Navamsa charts in North, South and East Indian styles, Vimshottari,
Yogini and Jaimini Chara dashas, Nadi progression, Tajaka Varshaphala (Muntha, year lord, Pancha-vargiya
and Harsha bala, Mudda dasha), Shadbala, Bhava bala, Vimshopaka, Ashtakavarga, Jaimini points and the panchang.
The Rashi chart, on screen and in the PDF report, carries each graha's chara karaka and all twelve Arudha padas
(AL, UL, A2 to A11). Kundli Milan (`engine/milan.py`, `/api/milan`) scores the Ashtakoota (36 gunas, with the
Gana, Bhakoot and Nadi doshas), Mangal dosha for both charts with its cancellations, and the South Indian
Dashkoota (44 points), checked against professional astrology software on sample pairs; the caste point is
counted where that software's printed totals leave it out. Nothing a visitor enters is stored.
Your Day (`engine/yourday.py`, `POST /api/yourday`, 22 Dec 2026) reads a day for one person's own chart: Chandra Bala
(the Moon counted from the natal Moon; Chandrashtama, the 8th, always decides the headline while it runs; other
houses (Arcchit, 22 Dec): 2, 5, 9, 11 favourable; 1, 3, 4, 10, 12 mixed; 6 and 7 unfavourable), Tara Bala (classical split:
Sampat, Kshema, Sadhana, Mitra, Parama Mitra favourable; Vipat, Pratyak, Naidhana unfavourable; Janma mixed), the
running Vimshottari periods and the next changes, and the Pancha Pakshi bird's day. Its best hour is a daylight
stretch with a favourable Tara, the bird anything but Dying or Sleeping, and none of the day's keep-clear periods,
ranked by the day's clean windows, its strongest part, the bird ruling or eating, then length (at least 20 minutes).
Every reading carries its reason, in English and Hindi.

The KP page adds Western aspects (`engine/aspects.py`), matched figure for figure to KP Star One's three tables:
Planetary Aspects to Planets, Planetary Aspects to Cusps, and Aspects - Transit Planets to Natal Cusps (the last through
`/api/transit` with the chart's `natal_cusps`). Placidus cusps; orbs: Conjunction 11, Opposition 8, Trine, Square and
Sextile 6, Sesquiquadrate and Quincunx 3, Semi-sextile, Semi-quintile (36), Degrees 54, Tredecile (108) and Degree 162 2,
Degrees 126 0.5; the first aspect in order of angle wins, and Degrees 54 and 126 are read to cusps only.

The Panchang's Day's Highlight (`engine/highlight.py`) carries the Day's message (`engine/dayline.py`, 16 Dec 2026):
"Today is [Vara lord]'s day and [Tithi]'s [quality]: [the Tithi's action] and [the strong part of the day]", then the
card's yoga note and hold-off time for the place asked for, and the punchline "Time has a quality. Choose your moment."
On phones the place and date box folds into the card's header, with a sheet for the place, Use My Location and a calendar.

In the app (v1.2), the birth chart is laid out for phones (16 Dec 2026): a slim header with round Edit, New and PDF buttons;
five grouped tabs (Chart, Timing, Strength, Jaimini, KP) with a row of sub-tabs; the Rashi chart first with Karakas and
Arudhas toggles; one chart at a time on Transits, KP and Nadi; a Running Now dasha card; Coming Transits as cards; the
Ashtakavarga as a table or as small charts; sticky first columns on wide tables; am or pm chosen, never assumed; the chart
style in More; and Undo when a saved chart is removed. The website keeps its own layout.

Opened on its own, the page at navgraha.grihalok.com goes to grihalok.com/birth-chart (and `/panchang` to
grihalok.com/daily-panchang), where it is shown inside the site. The API and the embedded frames stay here.

## Settings
Swiss Ephemeris, Lahiri (Chitrapaksha) ayanamsa, true node, whole-sign houses, Parashari vargas,
7 chara karakas, Vimshottari year of 365.2425 days. Arudha padas counted with no exceptions
(a lord in its own house or 7th gives the house itself; K.N. Rao's method, as taught in The Jaimini Code). Results are checked figure by figure against leading professional software.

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
| `api.py` | Web server: the page, `/api/places`, `/api/chart`, `/api/varsha`, `/api/milan`, `/api/docs` |
| `engine/` | The calculator (`chart.py` and its modules), Swiss Ephemeris files in `ephe/`, the town list |
| `static/` | The page: HTML, JavaScript, CSS, fonts |
| `Dockerfile` | Container build for hosting |

## Tests (the release standard)
Every release and update must pass both suites, each with at least 95% coverage (90% until 24 Dec 2026); a failure blocks it.
```
pip install -r uat/requirements-uat.txt && python -m playwright install chromium
python -m pytest tests -q --cov              # unit tests: engine and API (95% floor, setup.cfg)
cd uat && GL_APP_DIR=.. python -m pytest .   # UAT: user journeys in a real browser (needs the full git history)
```
The UAT drives the website and the phone app screens at phone and computer sizes (casting charts, every tab
and chart style, PDF and data downloads, Edit Details, the Panchang and Ephemeris, Saved charts with backup
and import, reminders, Hindi, links into the app), with the phone's native parts stood in for, checks the
charts' pictures (labels inside their houses, nothing overlapping), and fails if any front-end script is under
95% covered. Only sample charts are used. The Render image runs the unit tests before it builds; GitHub Actions
(`tests.yml`) runs both on every change, and the Android and iPhone builds run them first.

## Test copy of the server (24 Dec 2026)
`navgraha-staging` on Render (srv-dcmbb4m8bjmc73fna9kg, https://navgraha-staging.onrender.com, free plan, Singapore)
is built from the same `main` as the live server, with `GL_STAGING=1` (every answer says noindex, so it never shows in
search). Render's link to GitHub does not start deploys on a push (for either service), so the test copy is deployed
after every push to `main` without asking (it is only a test copy); the live server (`griha-lok-birth-chart`) still deploys only
by hand, after the change has been checked on the test copy. The order for every engine or website change:
1. push to `main` and deploy it to the test copy; GitHub runs the unit tests and the UAT, and the test copy's own build runs the unit tests again;
2. check the change on https://navgraha-staging.onrender.com (and on a test app build pointed at it, `GL_API=https://navgraha-staging.onrender.com node build-www.mjs`, when the apps are affected);
3. with Arcchit's yes, deploy the same commit to the live server.
It sleeps after 15 minutes unused; the first visit after that takes about a minute. It is built with
`RESEARCH_OPTIONAL=1` and has no key to the private research (Arcchit's decision, 24 Dec 2026): everything except the
Jaimini Code and Nadiamsa rules, which stay off this public test address. Changes to those rules are checked by the
GitHub tests (which have the key) and by the live server's own build, which stops if the rules are missing.

## Old app versions (the engine's interface)
Apps on phones are not all updated at once, so the engine keeps answering the way every version still in use expects.
- Every call from the app (from 1.4.2) and its widgets carries `?app=<version> <platform>`; `/api/stats` counts the
  versions seen each day (apps before 1.4.2 show as "older app" and "older widget").
- A field the apps read is never renamed, removed or given a new meaning while a version that reads it is in use: a new
  field goes beside it. `ENGINE_API` in `api.py` (sent as the `X-NavGraha-Engine` header and at `/api/version`)
  goes up by one when an old field finally goes.
- The versions in the stores are listed in `tests/store/store-versions.json`. The build server builds each one's app from its
  own commit and plays it through against the current engine (`uat/test_store_apps.py`), and decodes `/api/widget`
  with each one's own widget code (`tests/test_store_widgets.py`; iPhone widgets drop the whole feed if one required
  field is missing). When a version goes live: `python tests/store/add_version.py <version> <build> <commit> "<store>"`;
  when no phone uses it any more: `python tests/store/add_version.py --drop <version>`.

## Licence
Copyright © 2026 Griha Lok.

This program is free software: you can redistribute it and/or modify it under the terms of the
**GNU Affero General Public License, version 3** (see `LICENSE`). It is distributed without any warranty.

It uses the **Swiss Ephemeris** by Astrodienst AG, Switzerland, under the AGPL option of its dual licence
(© 1997–2021 Astrodienst AG). Town data from GeoNames (CC BY 4.0). Fonts Cinzel, Cormorant Garamond and Noto Serif Devanagari under the SIL Open Font Licence.

Astrological interpretation is not part of this software.
