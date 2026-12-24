"""Griha Lok birth chart web API.

Serves the front end (static/) and two endpoints:
  GET  /api/places?q=pani        -> towns matching the text, with state, country, coordinates, timezone
  POST /api/chart                -> the full chart.py output for one birth
  GET  /api/ephemeris?year=2026&month=12&at=05:30&timezone=Asia/Kolkata -> daily sidereal positions for a month
  GET  /api/widget?lat=28.61&lon=77.21&timezone=Asia/Kolkata -> what the phone widgets show (today, tomorrow, festivals ahead)
Run locally:  uvicorn api:app --reload      (then open http://localhost:8000)
"""
import gzip, json, os, re, sys, unicodedata
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from typing import Optional
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse, RedirectResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "engine"))
import chart  # noqa: E402  (engine/chart.py, the same file as the desktop calculator)

app = FastAPI(title="Griha Lok Birth Chart", docs_url="/api/docs", openapi_url="/api/openapi.json")
app.add_middleware(GZipMiddleware, minimum_size=2000)
# the phone app (Capacitor) calls the API from its own origin
# www-grihalok-com.filesusr.com serves the Wix "Embed code" blocks (the Daily Panchang uses /api/places)
app.add_middleware(CORSMiddleware, allow_methods=["GET", "POST"], allow_headers=["content-type", "x-gl-test", "x-navgraha-app"],
                   expose_headers=["x-navgraha-engine"],
                   allow_origins=os.environ.get("CORS_ORIGINS", "https://localhost,capacitor://localhost,http://localhost,https://grihalok.com,https://www.grihalok.com,https://www-grihalok-com.filesusr.com").split(","))


# ---------------------------------------------------------------- places
def _norm(s):
    return "".join(c for c in unicodedata.normalize("NFKD", s.lower()) if c.isalnum() or c == " ").strip()


with gzip.open(os.path.join(HERE, "engine", "places.json.gz"), "rt", encoding="utf-8") as f:
    _P = json.load(f)
COUNTRIES = _P["countries"]
PLACES = _P["places"]                       # [name, state, cc, lat, lon, tz, population, alt names]
NAMES = [[_norm(p[0])] + p[7] for p in PLACES]
# Country search (Arcchit, 15 Dec 2026: "Bahrain" found nothing): typing a country lists its largest towns.
_CC_ALIAS = {"usa": "US", "us": "US", "america": "US", "uk": "GB", "england": "GB", "britain": "GB", "great britain": "GB",
             "uae": "AE", "emirates": "AE", "dubai": None}
CC_BY_NAME = {_norm(n): cc for cc, n in COUNTRIES.items()}
CC_BY_NAME.update({k: v for k, v in _CC_ALIAS.items() if v})
_BIG = [i for i, p in enumerate(PLACES) if p[6] >= 100000]       # towns for the spelling fallback


def _countries_for(needle):
    if len(needle) < 3: return []
    return [cc for name, cc in CC_BY_NAME.items() if name == needle or (len(needle) >= 4 and name.startswith(needle))]


@app.get("/api/places")
def places(q: str = Query(..., min_length=2, max_length=60), limit: int = 10):
    """Towns whose name (or a known alternate spelling) starts with q; biggest first."""
    parts = [x.strip() for x in q.split(",")]
    needle, hint = _norm(parts[0]), _norm(" ".join(parts[1:]))
    # rank: main name exact, main name prefix, alternate exact, alternate prefix; biggest town first in each
    buckets = ([], [], [], [])
    for p, names in zip(PLACES, NAMES):
        main = names[0]
        if main == needle: k = 0
        elif main.startswith(needle): k = 1
        elif needle in names[1:]: k = 2
        elif any(n.startswith(needle) for n in names[1:]): k = 3
        else: continue
        if hint and hint not in _norm(f"{p[1]} {COUNTRIES.get(p[2], '')} {p[2]}"): continue
        if len(buckets[k]) < limit: buckets[k].append(p)       # PLACES is sorted by population
    res = [p for b in buckets for p in b][:limit]
    if not hint:
        ccs = _countries_for(needle)
        if ccs:
            # the exact name of a country comes before towns that merely start with it ("India" before "Indianapolis")
            first = buckets[0] if needle in CC_BY_NAME else res
            seen = {id(p) for p in first}
            towns = [p for p in PLACES if p[2] in ccs and id(p) not in seen][:limit]
            res = (first + towns + [p for p in res if id(p) not in seen and p not in towns])[:limit]
    if not res and not hint and len(needle) >= 4:
        # a misspelling ("baharain"): the nearest country name, else the nearest name of a town of 100,000 or more
        import difflib
        near = difflib.get_close_matches(needle, list(CC_BY_NAME), n=1, cutoff=0.8)
        if near:
            res = [p for p in PLACES if p[2] == CC_BY_NAME[near[0]]][:limit]
        else:
            big = {n: i for i in reversed(_BIG) for n in NAMES[i]}
            idx = [big[m] for m in difflib.get_close_matches(needle, list(big), n=limit * 2, cutoff=0.82)]
            res = [PLACES[i] for i in dict.fromkeys(idx)][:limit]
    return [{"name": p[0], "state": p[1], "country": COUNTRIES.get(p[2], p[2]), "cc": p[2],
             "lat": p[3], "lon": p[4], "timezone": p[5],
             "label": ", ".join(x for x in (p[0], p[1], COUNTRIES.get(p[2], p[2])) if x)} for p in res]


@app.get("/api/nearest")
def nearest(lat: float = Query(..., ge=-90, le=90), lon: float = Query(..., ge=-180, le=180)):
    """The town for a phone's location: the largest city of 500,000 or more within 15 km, else the nearest town of
    50,000 or more within 25 km (so a city's own name, not a neighbourhood), else the nearest town in the list. The app sends the location rounded to about 1 km."""
    import math
    cl = math.cos(math.radians(lat))
    def d2(p):
        return (p[3] - lat) ** 2 + ((p[4] - lon + 540) % 360 - 180) ** 2 * cl * cl
    best = min(PLACES, key=d2)
    # a big city close by wins over its own localities and nearby villages: the largest city of 500,000 or more
    # within 15 km, else the nearest town of 50,000 or more within 25 km
    near = [p for p in PLACES if p[6] >= 500000 and d2(p) <= (15 / 111.2) ** 2]
    if near:
        best = max(near, key=lambda p: p[6])
    else:
        near = [p for p in PLACES if p[6] >= 50000 and d2(p) <= (25 / 111.2) ** 2]
        if near:
            best = min(near, key=d2)
    return {"name": best[0], "state": best[1], "country": COUNTRIES.get(best[2], best[2]), "cc": best[2],
            "lat": best[3], "lon": best[4], "timezone": best[5],
            "label": ", ".join(x for x in (best[0], best[1], COUNTRIES.get(best[2], best[2])) if x)}


# ---------------------------------------------------------------- chart
class BirthIn(BaseModel):
    name: str = Field("", max_length=80)
    date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    time: str = Field(..., pattern=r"^\d{2}:\d{2}(:\d{2})?$")
    lat: float = Field(..., ge=-66.5, le=66.5)          # beyond the polar circles houses break down
    lon: float = Field(..., ge=-180, le=180)
    timezone: Optional[str] = None                          # IANA name, e.g. "Asia/Kolkata"
    utc_offset: Optional[float] = Field(None, ge=-14, le=14)  # hours; overrides timezone when given
    place: str = Field("", max_length=160)
    lang: str = Field("en", pattern=r"^(en|hi)$")             # language of the PDF report


@app.post("/api/chart")
def make_chart(b: BirthIn):
    try:
        local = datetime.strptime(f"{b.date} {b.time}", "%Y-%m-%d %H:%M:%S" if b.time.count(":") == 2 else "%Y-%m-%d %H:%M")
    except ValueError:
        raise HTTPException(422, "Please check the date and time.")
    if not 1800 <= local.year <= 2399:
        raise HTTPException(422, "Dates from 1800 to 2399 are supported.")
    if b.utc_offset is not None:
        tz, tz_note = b.utc_offset, "entered by hand"
    elif b.timezone:
        try:
            off = ZoneInfo(b.timezone).utcoffset(local)
        except Exception:
            raise HTTPException(422, "Unknown timezone.")
        tz, tz_note = off.total_seconds() / 3600, b.timezone
    else:
        raise HTTPException(422, "A timezone or UTC offset is needed.")
    # Varshaphala: only the years around today are sent; others come from /api/varsha on demand
    age = datetime.now(timezone.utc).year - local.year
    yrs = [y for y in range(age - 1, age + 3) if 1 <= y <= chart.VARSHA_YEARS]
    c = chart.compute(b.name.strip() or "Chart", b.date, b.time, tz, b.lat, b.lon, varsha_years=yrs)
    c["input"] = {"place": b.place, "timezone": tz_note, "utc_offset": tz,
                  "computed_at": datetime.now(timezone.utc).isoformat(timespec="seconds")}
    return c


# ---------------------------------------------------------------- Kundli Milan (15 Dec 2026)
class MilanIn(BaseModel):
    boy: BirthIn
    girl: BirthIn


@app.post("/api/milan")
def kundli_milan(m: MilanIn):
    """Ashtakoota with its Dosha column, Dashkoota and Mangal dosha, scored as Parashara's Light 9 does."""
    import milan
    charts = []
    for b in (m.boy, m.girl):
        b.lang = "en"
        tz = b.utc_offset
        if tz is None:
            try:
                local = datetime.strptime(f"{b.date} {b.time[:5]}", "%Y-%m-%d %H:%M")
                tz = ZoneInfo(b.timezone or "").utcoffset(local).total_seconds() / 3600
            except Exception:
                raise HTTPException(422, "Please check both dates, times and places.")
        if not 1800 <= int(b.date[:4]) <= 2399:
            raise HTTPException(422, "Dates from 1800 to 2399 are supported.")
        charts.append(chart.compute(b.name.strip() or "Chart", b.date, b.time, tz, b.lat, b.lon, varsha_years=[]))
    names = (m.boy.name.strip() or "the boy", m.girl.name.strip() or "the girl")
    out = milan.match(*charts)
    out["mangal"] = milan.mangal_match(*charts, names=names)
    out["dashkoota"] = milan.dashkoota(*charts)
    out["names"] = list(names)
    out["moon"] = [{"sign": p["sign"], "nakshatra": p["nakshatra"], "pada": p["pada"]}
                   for c in charts for p in c["positions"] if p["body"] == "Moon"]
    return out


# ---------------------------------------------------------------- branded PDF report
_LOGO = {"png": None, "tried": False}
LOGO_URL = ("https://static.wixstatic.com/media/7a5db7_c9dd8d5e8c5f4e5e94169cbacfc0779b~mv2.png/v1/crop/"
            "x_0,y_426,w_1400,h_548/7a5db7_c9dd8d5e8c5f4e5e94169cbacfc0779b~mv2.png")


def _logo():
    """The full-size Griha Lok logo from the Wix media library, fetched once; None falls back to the bundled copy."""
    if not _LOGO["tried"]:
        _LOGO["tried"] = True
        try:
            import urllib.request
            with urllib.request.urlopen(LOGO_URL, timeout=6) as r:
                data = r.read()
            if data[:8] == b"\x89PNG\r\n\x1a\n":
                _LOGO["png"] = data
        except Exception:
            pass
    return _LOGO["png"]


@app.post("/api/report")
def make_report(b: BirthIn):
    """The same chart as /api/chart, as a Griha Lok branded A4 PDF. Nothing is stored."""
    import report
    c = make_chart(b)
    if not b.name.strip():
        c["name"] = ""
    pdf = report.build_pdf(c, b.place, lang=b.lang)
    safe = "".join(ch for ch in (b.name.strip() or "Birth Chart") if ch.isalnum() or ch in " -_").strip() or "Birth Chart"
    return Response(pdf, media_type="application/pdf", headers={
        "Content-Disposition": f'attachment; filename="Griha Lok - {safe}.pdf"',
        "Cache-Control": "no-store"})


class VarshaIn(BaseModel):
    date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    time: str = Field(..., pattern=r"^\d{2}:\d{2}(:\d{2})?$")
    lat: float = Field(..., ge=-66.5, le=66.5)
    lon: float = Field(..., ge=-180, le=180)
    utc_offset: float = Field(..., ge=-14, le=14)
    year: int = Field(..., ge=1, le=100)


@app.post("/api/varsha")
def varsha_year(b: VarshaIn):
    """One Varshaphala year for a birth already cast (the page asks for years outside the first set)."""
    c = chart.compute("Chart", b.date, b.time, b.utc_offset, b.lat, b.lon, varsha_years=[b.year])
    return c["varshaphala"]["years"][0]


# ---------------------------------------------------------------- front end
STATIC = os.path.join(HERE, "static")
app.mount("/static", StaticFiles(directory=STATIC), name="static")


@app.middleware("http")
async def no_stale_pages(request, call_next):
    """Browsers must re-check the page and its files each time, so updates show without a hard refresh."""
    resp = await call_next(request)
    if not request.url.path.startswith("/api/"):
        resp.headers["Cache-Control"] = "no-cache"
    return resp


# The site's address is navgraha.grihalok.com (8 Dec 2026). Pages opened at the old address charts.grihalok.com move
# there; /api and /static keep answering at both, because the NavGraha apps already installed (1.0, 1.1) and their
# widgets call charts.grihalok.com/api.
NEW_HOST, OLD_HOSTS = "navgraha.grihalok.com", {"charts.grihalok.com"}


@app.middleware("http")
async def move_to_new_host(request, call_next):
    path = request.url.path
    if (request.method in ("GET", "HEAD") and request.headers.get("host", "").split(":")[0] in OLD_HOSTS
            and not path.startswith(("/api/", "/static/"))):
        q = request.url.query
        return Response(status_code=301, headers={"Location": f"https://{NEW_HOST}{path}{'?' + q if q else ''}"})
    return await call_next(request)


# ---------------------------------------------------------------- current transits
class TransitIn(BaseModel):
    lat: float = Field(..., ge=-66.5, le=66.5)
    lon: float = Field(..., ge=-180, le=180)
    utc_offset: Optional[float] = Field(None, ge=-14, le=14)
    timezone: Optional[str] = None
    at: Optional[str] = None                      # ISO time in UTC; now if missing
    natal_lagna: Optional[str] = None             # sign names, to count houses from them
    natal_moon: Optional[str] = None
    natal_cusps: Optional[list[float]] = Field(None, min_length=12, max_length=12)   # the chart's kp.aspects.cusps
    node: Optional[str] = None                    # "true" or "mean", as the natal chart


# ---------------------------------------------------------------- Your Day (the day read for the user's own chart)
class YourDayIn(BaseModel):
    date: str                                     # birth date YYYY-MM-DD
    time: str                                     # birth time HH:MM[:SS]
    utc_offset: Optional[float] = Field(None, ge=-14, le=14)  # at birth; or birth_timezone
    birth_timezone: Optional[str] = None
    lat: float = Field(..., ge=-66.5, le=66.5)    # birth place
    lon: float = Field(..., ge=-180, le=180)
    day: Optional[str] = None                     # the day to read, YYYY-MM-DD; today at the place if missing
    place_lat: float = Field(..., ge=-66.5, le=66.5)
    place_lon: float = Field(..., ge=-180, le=180)
    timezone: Optional[str] = None
    place_utc_offset: Optional[float] = Field(None, ge=-14, le=14)


@app.post("/api/yourday")
def your_day(b: YourDayIn):
    import daily, yourday
    if b.timezone:
        try:
            tzinfo = ZoneInfo(b.timezone)
        except Exception:
            raise HTTPException(422, "Unknown timezone.")
    elif b.place_utc_offset is not None:
        tzinfo = timezone(timedelta(hours=b.place_utc_offset))
    else:
        raise HTTPException(422, "A timezone or UTC offset is needed.")
    try:
        day = datetime.strptime(b.day, "%Y-%m-%d") if b.day else datetime.now(tzinfo).replace(tzinfo=None)
        datetime.strptime(b.date, "%Y-%m-%d")
        datetime.strptime(b.time[:5], "%H:%M")
    except ValueError:
        raise HTTPException(422, "Please check the dates and time.")
    if not 1800 <= day.year <= 2397 or not 1800 <= int(b.date[:4]) <= 2397:
        raise HTTPException(422, "Dates from 1800 to 2397 are supported.")
    tz = tzinfo.utcoffset(day.replace(hour=12)).total_seconds() / 3600
    ds = day.strftime("%Y-%m-%d")
    d = daily.daily(ds, b.place_lat, b.place_lon, tz)
    try:
        import highlight
        hl = highlight.highlight(ds, b.place_lat, b.place_lon, tz, d=d)
    except Exception:
        hl = None
    off = b.utc_offset
    if off is None:
        try:
            bt = datetime.strptime(f"{b.date} {b.time[:5]}", "%Y-%m-%d %H:%M")
            off = ZoneInfo(b.birth_timezone).utcoffset(bt).total_seconds() / 3600
        except Exception:
            raise HTTPException(422, "The birth time zone is needed.")
    birth = {"date": b.date, "time": b.time, "utc_offset": off, "lat": b.lat, "lon": b.lon}
    return yourday.your_day(birth, ds, b.place_lat, b.place_lon, tz, d=d, highlight=hl)


@app.post("/api/transit")
def transits(b: TransitIn):
    import transit
    try:
        when = datetime.fromisoformat(b.at.replace("Z", "+00:00")).astimezone(timezone.utc) if b.at else datetime.now(timezone.utc)
    except ValueError:
        raise HTTPException(422, "Please check the date and time.")
    if not 1800 <= when.year <= 2397:
        raise HTTPException(422, "Dates from 1800 to 2397 are supported.")
    tz = b.utc_offset if b.utc_offset is not None else 0.0
    if b.timezone:
        try:
            tz = ZoneInfo(b.timezone).utcoffset(when.replace(tzinfo=None)).total_seconds() / 3600
        except Exception:
            pass
    idx = lambda s: transit.SIGNS.index(s) if s in transit.SIGNS else None
    out = transit.transit(b.lat, b.lon, when, tz, idx(b.natal_lagna), idx(b.natal_moon))
    if b.natal_cusps:
        import aspects
        out["aspects_to_natal_cusps"] = aspects.transit_to_natal(aspects.jd_of(when), b.natal_cusps, "mean" if b.node == "mean" else "true")
    return out


# ---------------------------------------------------------------- daily panchang (the app's Panchang screen)
@app.get("/api/panchang")
def daily_panchang(lat: float = Query(..., ge=-66.5, le=66.5), lon: float = Query(..., ge=-180, le=180),
                   timezone_name: Optional[str] = Query(None, alias="timezone"), date: Optional[str] = None,
                   utc_offset: Optional[float] = Query(None, ge=-14, le=14)):
    import daily
    if timezone_name:
        try:
            tzinfo = ZoneInfo(timezone_name)
        except Exception:
            raise HTTPException(422, "Unknown timezone.")
    elif utc_offset is None:
        raise HTTPException(422, "A timezone or UTC offset is needed.")
    try:
        if date:
            day = datetime.strptime(date, "%Y-%m-%d")
        elif timezone_name:
            day = datetime.now(tzinfo).replace(tzinfo=None)
        else:
            day = (datetime.now(timezone.utc) + timedelta(hours=utc_offset)).replace(tzinfo=None)
    except ValueError:
        raise HTTPException(422, "Please check the date.")
    if not 1800 <= day.year <= 2397:
        raise HTTPException(422, "Dates from 1800 to 2397 are supported.")
    tz = tzinfo.utcoffset(day.replace(hour=12)).total_seconds() / 3600 if timezone_name else utc_offset
    out = daily.daily(day.strftime("%Y-%m-%d"), lat, lon, tz)
    try:                                   # Day's Highlight (12 Dec 2026): the day read as guidance, for the app
        import highlight
        out["highlight"] = highlight.highlight(out["date"], lat, lon, tz, d=out)
        import dayline                     # the Day's Line (16 Dec 2026, draft)
        out["highlight"].update(dayline.day_line(out, out["highlight"]))
    except Exception:
        out["highlight"] = None
    return out


# ---------------------------------------------------------------- Pancha Pakshi for any moment (the chart's Gochara table)
@app.get("/api/pakshi")
def pancha_pakshi(bird: str = Query(..., pattern=r"^(Vulture|Owl|Crow|Cock|Peacock)$"),
                  lat: float = Query(..., ge=-66.5, le=66.5), lon: float = Query(..., ge=-180, le=180),
                  timezone_name: Optional[str] = Query(None, alias="timezone"),
                  utc_offset: Optional[float] = Query(None, ge=-14, le=14), at: Optional[str] = None):
    """Day and night tables of the Vedic day holding `at` (local date-time, default now) for the bird,
    with the paksha at that moment, as Parashara's Light's Gochara Panch Pakshi."""
    import pakshi
    if timezone_name:
        try:
            tzinfo = ZoneInfo(timezone_name)
        except Exception:
            raise HTTPException(422, "Unknown timezone.")
    elif utc_offset is not None:
        tzinfo = timezone(timedelta(hours=utc_offset))
    else:
        raise HTTPException(422, "A timezone or UTC offset is needed.")
    try:
        local = datetime.fromisoformat(at) if at else datetime.now(tzinfo).replace(tzinfo=None)
    except ValueError:
        raise HTTPException(422, "Please check the date and time.")
    if not 1800 <= local.year <= 2396:
        raise HTTPException(422, "Dates from 1800 to 2396 are supported.")
    utc = local.replace(tzinfo=tzinfo).astimezone(timezone.utc)
    jd = chart.swe.julday(utc.year, utc.month, utc.day, utc.hour + utc.minute / 60 + utc.second / 3600)
    b = pakshi.BIRDS.index(bird)
    out = pakshi.tables(b, jd, lat, lon, tzinfo.utcoffset(local).total_seconds() / 3600)
    p = 0 if out["paksha"] == "Shukla" else 1
    return {**pakshi.bird_info(b, p), **out}


# ---------------------------------------------------------------- monthly ephemeris (the app's Ephemeris screen)
@app.get("/api/ephemeris")
def monthly_ephemeris(year: int = Query(..., ge=1800, le=2397), month: int = Query(..., ge=1, le=12),
                      at: str = Query("05:30", pattern=r"^(sunrise|([01]\d|2[0-3]):[0-5]\d)$"),
                      timezone_name: Optional[str] = Query(None, alias="timezone"),
                      utc_offset: Optional[float] = Query(None, ge=-14, le=14),
                      lat: Optional[float] = Query(None, ge=-66.5, le=66.5), lon: Optional[float] = Query(None, ge=-180, le=180),
                      outer: bool = False):
    import ephemeris
    if timezone_name:
        try:
            ZoneInfo(timezone_name)
        except Exception:
            raise HTTPException(422, "Unknown timezone.")
    elif utc_offset is None:
        raise HTTPException(422, "A timezone or UTC offset is needed.")
    if at == "sunrise" and (lat is None or lon is None):
        raise HTTPException(422, "Sunrise needs a place.")
    return ephemeris.month(year, month, at, timezone_name, utc_offset, lat, lon, outer)


# ---------------------------------------------------------------- home screen widgets (the phone app's widgets)
_WIDGET_KEYS = ("date", "utc_offset", "weekday", "sunrise", "sunset", "next_sunrise", "moonrise", "moonset",
                "tithi", "nakshatra", "yoga", "karana", "paksha", "month_amanta", "month_purnimanta", "moon_sign",
                "rahu_kaal", "yamaganda", "gulika", "abhijit", "horas", "choghadiya", "festivals")


def _major(f):
    """Countdown widget: yearly festivals and the named Ekadashis."""
    return f["kind"] == "festival" or f["name"].endswith("Ekadashi")


def _pakshi_days(bird, days, lat, lon, tzinfo):
    """The bird's yamas and sub-periods for each widget day, with the paksha at that day's sunrise."""
    import pakshi
    b = pakshi.BIRDS.index(bird)
    out = []
    for d in days:
        # midday between sunrise and sunset: always inside this Vedic day (the feed's sunrise is to the minute, so
        # "sunrise + 1 s" could fall just before the true sunrise and pick the previous day)
        sr = datetime.fromisoformat(d["sunrise"]).replace(tzinfo=tzinfo).astimezone(timezone.utc)
        ss = datetime.fromisoformat(d["sunset"]).replace(tzinfo=tzinfo).astimezone(timezone.utc)
        m = sr + (ss - sr) / 2
        jd = chart.swe.julday(m.year, m.month, m.day, m.hour + m.minute / 60 + m.second / 3600)
        true_sr = pakshi.day_tables(b, jd, lat, lon)[0]          # this Vedic day's sunrise, to the second
        t = pakshi.tables(b, jd, lat, lon, d["utc_offset"], pakshi.paksha_at(true_sr + 1 / 86400))
        out.append({"paksha": t["paksha"], "day": t["day"], "night": t["night"]})
    return out


@lru_cache(maxsize=512)
def _widget(day, lat, lon, tzname, lang="en", bird=None):
    import daily, festivals
    tzinfo = ZoneInfo(tzname)
    d0 = datetime.strptime(day, "%Y-%m-%d")
    days = []
    for k in (-1, 0, 1):                     # yesterday's Vedic day runs until this morning's sunrise
        d = d0 + timedelta(days=k)
        tz = tzinfo.utcoffset(d.replace(hour=12)).total_seconds() / 3600
        p = daily.daily(d.strftime("%Y-%m-%d"), lat, lon, tz)
        days.append({key: p.get(key) for key in _WIDGET_KEYS})
    upcoming = []
    for k in range(0, 46):
        d = d0 + timedelta(days=k)
        tz = tzinfo.utcoffset(d.replace(hour=12)).total_seconds() / 3600
        fs = [{"name": f["name"], "kind": f["kind"], "major": _major(f)} for f in festivals.festivals(d.strftime("%Y-%m-%d"), lat, lon, tz)]
        if fs:
            upcoming.append({"date": d.strftime("%Y-%m-%d"), "festivals": fs})
    # the Moon widget (1.3.2): each nakshatra's lord, deity and course group, each tithi's group, and the next
    # Purnima and Amavasya with their tithi and nakshatra (the widget's third page)
    nxt = []
    for kind in ("Purnima", "Amavasya"):
        u = next((u for u in upcoming if any(kind in f["name"] for f in u["festivals"])), None)
        if u:
            d = datetime.strptime(u["date"], "%Y-%m-%d")
            tz = tzinfo.utcoffset(d.replace(hour=12)).total_seconds() / 3600
            p = daily.daily(u["date"], lat, lon, tz)
            ts = p.get("tithi") or []
            focus = next((i for i, t in enumerate(ts) if kind in (t.get("name") or "")), 0)   # the Purnima/Amavasya span
            nxt.append({"kind": kind, "date": u["date"], "sunrise": p.get("sunrise"), "focus": focus,
                        "tithi": ts, "nakshatra": p.get("nakshatra")})
    nxt.sort(key=lambda x: x["date"])
    for d in days + nxt:
        _moon_notes(d)
    out = {"timezone": tzname, "days": days, "upcoming": upcoming, "lunar": nxt}
    if bird:
        out["pakshi"] = {"bird": bird, "days": _pakshi_days(bird, days, lat, lon, tzinfo)}
    if lang != "en":
        import i18n
        out = i18n.tr_obj(out, lang)          # names of tithis, nakshatras, yogas, horas, Choghadiya, festivals
        for d in out["days"] + out["lunar"]:
            _moon_notes_hi(d)
    return out


# ---------------------------------------------------------------- notes for the Moon widget (1.3.2)
_NAK_ORDER = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha",
              "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula",
              "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada",
              "Uttara Bhadrapada", "Revati"]
_DASHA_LORD = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"]
_GROUP_HI = {"Fixed": "स्थिर", "Movable": "चर", "Fierce": "उग्र", "Mixed": "मिश्र", "Swift": "क्षिप्र", "Soft": "मृदु", "Sharp": "तीक्ष्ण"}
_GOOD_HI = {"Fixed": "स्थायी कार्य", "Movable": "यात्रा और बढ़ने वाले कार्य", "Swift": "छोटी यात्राएँ और शीघ्र कार्य",
            "Soft": "कला और उत्सव", "Mixed": "पूजा और दैनिक खरीदारी", "Fierce": "विरोधियों का सामना और ध्वंस",
            "Sharp": "दृढ़, निर्णायक और निजी कार्य"}
_LORD_HI = {"Ketu": "केतु", "Venus": "शुक्र", "Sun": "सूर्य", "Moon": "चंद्र", "Mars": "मंगल", "Rahu": "राहु",
            "Jupiter": "गुरु", "Saturn": "शनि", "Mercury": "बुध"}
_DEITY_HI = {"Ashwini Kumaras": "अश्विनी कुमार", "Yama": "यम", "Agni": "अग्नि", "Brahma": "ब्रह्मा", "Chandra": "चंद्र",
             "Rudra": "रुद्र", "Aditi": "अदिति", "Brihaspati": "बृहस्पति", "Sarpa": "सर्प", "Pitri": "पितृ", "Bhaga": "भग",
             "Aryaman": "अर्यमा", "Surya": "सूर्य", "Tvashta": "त्वष्टा", "Vayu": "वायु", "Indragni": "इंद्राग्नि",
             "Mitra": "मित्र", "Indra": "इंद्र", "Nirriti": "निर्ऋति", "Apah": "आपः", "Vishvedeva": "विश्वेदेव",
             "Vishnu": "विष्णु", "Vasu": "वसु", "Varuna": "वरुण", "Ajaikapada": "अजैकपाद", "Ahirbudhnya": "अहिर्बुध्न्य",
             "Pushan": "पूषा"}
_TGROUP_HI = {"Nanda": "नंदा", "Bhadra": "भद्रा", "Jaya": "जया", "Rikta": "रिक्ता", "Purna": "पूर्णा"}


def _moon_notes(d):
    """Adds lord, deity, group and the course group's good-for and avoid lines to each nakshatra span, and the
    tithi group (Nanda, Bhadra, Jaya, Rikta, Purna) to each tithi span. English; _moon_notes_hi translates."""
    import highlight, grahainfo
    for s in d.get("nakshatra") or []:
        n = s.get("name")
        if n not in _NAK_ORDER:
            continue
        i, g = _NAK_ORDER.index(n), highlight.NAK_GROUP.get(n)
        s.update({"lord": _DASHA_LORD[i % 9], "deity": grahainfo.NAK_DEITY[i], "group": g,
                  "good": highlight.GROUP_GOOD.get(g), "avoid": highlight.GROUP_AVOID.get(g)})
    order = ["Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami", "Navami",
             "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi"]
    for s in d.get("tithi") or []:
        n = s.get("name") or ""
        k = 15 if ("Purnima" in n or "Amavasya" in n) else next((j + 1 for j, x in enumerate(order) if n.endswith(x)), None)
        if k:
            s["group"] = highlight.GROUP_OF.get(k)


def _moon_notes_hi(d):
    import highlight_hi
    for s in d.get("nakshatra") or []:
        g = s.get("group")
        if not g:
            continue
        s["good"], s["avoid"] = _GOOD_HI.get(g, s.get("good")), highlight_hi.WHAT.get(s.get("avoid"), s.get("avoid"))
        s["lord"], s["deity"], s["group"] = _LORD_HI.get(s["lord"], s["lord"]), _DEITY_HI.get(s["deity"], s["deity"]), _GROUP_HI.get(g, g)
    for s in d.get("tithi") or []:
        if s.get("group"):
            s["group"] = _TGROUP_HI.get(s["group"], s["group"])


@app.get("/api/widget")
def widget(lat: float = Query(..., ge=-66.5, le=66.5), lon: float = Query(..., ge=-180, le=180),
           timezone_name: str = Query(..., alias="timezone"), date: Optional[str] = Query(None, pattern=r"^\d{4}-\d{2}-\d{2}$"),
           lang: str = Query("en", pattern=r"^(en|hi)$"),
           bird: Optional[str] = Query(None, pattern=r"^(Vulture|Owl|Crow|Cock|Peacock)$"),
           me: Optional[str] = Query(None, max_length=80)):
    """Everything the home screen widgets show, for yesterday, today and tomorrow at one place, plus the festivals
    of the next 45 days. Rounded to about 100 m so nearby requests share the cache.
    me = "YYYY-MM-DD|HH:MM[:SS]|utc offset|lat|lon": the user's own chart (22 Dec 2026). Adds Your Day for today and
    tomorrow, and, when no bird is chosen, that chart's bird for the Pancha Pakshi widget."""
    try:
        tzinfo = ZoneInfo(timezone_name)
    except Exception:
        raise HTTPException(422, "Unknown timezone.")
    day = date or datetime.now(tzinfo).strftime("%Y-%m-%d")
    if not 1800 <= int(day[:4]) <= 2396:
        raise HTTPException(422, "Dates from 1800 to 2396 are supported.")
    birth = None
    if me:
        try:
            d_, t_, o_, la_, lo_ = me.split("|")
            datetime.strptime(d_, "%Y-%m-%d"); datetime.strptime(t_[:5], "%H:%M")
            try:
                off = float(o_)
            except ValueError:                       # a time zone name: the offset at the moment of birth
                off = ZoneInfo(o_).utcoffset(datetime.strptime(f"{d_} {t_[:5]}", "%Y-%m-%d %H:%M")).total_seconds() / 3600
            birth = {"date": d_, "time": t_, "utc_offset": off, "lat": float(la_), "lon": float(lo_)}
            if not (1800 <= int(d_[:4]) <= 2396 and -14 <= birth["utc_offset"] <= 14 and abs(birth["lat"]) <= 66.5 and abs(birth["lon"]) <= 180):
                raise ValueError
        except (ValueError, KeyError, ZoneInfoNotFoundError):
            raise HTTPException(422, "Please check the chart details.")
        if not bird:
            import yourday
            bird = yourday.natal_bird(birth)
    out = _widget(day, round(lat, 3), round(lon, 3), timezone_name, lang, bird)
    if birth:
        out = {**out, "yourday": _yourday_days(birth, out["days"], round(lat, 3), round(lon, 3))}
    return out


@lru_cache(maxsize=256)
def _yourday_one(bkey, ds, lat, lon, tz, next_sunrise):
    import yourday
    d_, t_, o_, la_, lo_ = bkey
    birth = {"date": d_, "time": t_, "utc_offset": o_, "lat": la_, "lon": lo_}
    return yourday.compact(yourday.your_day(birth, ds, lat, lon, tz), next_sunrise)


def _yourday_days(birth, days, lat, lon):
    """Your Day for each widget day from today (the feed's second day) on."""
    bkey = (birth["date"], birth["time"], birth["utc_offset"], birth["lat"], birth["lon"])
    return [_yourday_one(bkey, d["date"], lat, lon, d["utc_offset"], d["next_sunrise"]) for d in days[1:]]


# ---------------------------------------------------------------- usage counter
# A daily tally of charts cast and PDF reports downloaded. It counts requests only: no birth
# details, names, places or addresses are kept. The tally lives in memory, so it starts again
# when the server restarts or is updated; each counted request is also written to the log as a
# "GLSTAT" line, so the full history can be added up from Render's logs.
# Requests sent with the header "x-gl-test: 1" (the owner's own browser, see static/js/core.js) are not counted.
IST = ZoneInfo("Asia/Kolkata")
STATS = {"since": datetime.now(IST).strftime("%-d %b %Y, %-I:%M %p"), "days": {}, "apps": {}}
_COUNTED = {("POST", "/api/chart"): "charts", ("POST", "/api/report"): "pdfs", ("GET", "/api/panchang"): "panchang"}


@app.middleware("http")
async def count_usage(request, call_next):
    resp = await call_next(request)
    kind = _COUNTED.get((request.method, request.url.path))
    if kind and resp.status_code == 200 and request.headers.get("x-gl-test") != "1":
        day = datetime.now(IST).strftime("%Y-%m-%d")
        d = STATS["days"].setdefault(day, {"charts": 0, "pdfs": 0, "panchang": 0})
        d[kind] = d.get(kind, 0) + 1
        print(f"GLSTAT {day} {kind}", flush=True)
    return resp


# ---------------------------------------------------------------- the engine's interface version (Step 4, 24 Dec 2026)
# The apps on people's phones are not updated all at once, so the engine must keep answering the way each version
# still in use expects. The rules:
#   - A field the apps read is never renamed, removed or given a new meaning while an app version that reads it is still
#     in use. A new field is added beside it instead; the old one goes only when /api/stats shows that version has gone.
#   - ENGINE_API goes up by one whenever such an old field is finally removed or changed, so the change is on record.
#   - Every call from the apps says which version made it: ?app=1.4.2+ios (the app, from 1.4.2; app/build-www.mjs) or
#     ?app=1.4.2+android+widget (the home screen widgets). Calls from older apps carry nothing and are counted apart.
#   - The build server tests the versions in the stores (tests/store/store-versions.json) against this engine, screen by
#     screen (uat/test_store_apps.py), and the widgets' own data reader against /api/widget (tests/test_store_widgets.py).
ENGINE_API = 1
_APP_TAG = re.compile(r"^(\d{1,2}\.\d{1,2}(?:\.\d{1,3})?) (ios|android|web)( widget)?$")


def app_version(request):
    """Which app made this call: "1.4.2 ios", "1.4.2 android widget"; "older app" or "older widget" for versions
    before the tag; None for the website and everything else."""
    tag = (request.query_params.get("app") or request.headers.get("x-navgraha-app") or "").strip()
    if tag:
        return tag if _APP_TAG.match(tag) else "other"
    ua, origin = request.headers.get("user-agent", ""), request.headers.get("origin", "")
    if origin in ("capacitor://localhost", "https://localhost", "http://localhost"):
        return "older app"
    if request.url.path == "/api/widget" and not origin and ("Dalvik/" in ua or "CFNetwork" in ua):
        return "older widget"
    return None


STAGING = os.environ.get("GL_STAGING") == "1"      # the test copy of the server (navgraha-staging on Render, 24 Dec 2026)


@app.middleware("http")
async def engine_version(request, call_next):
    resp = await call_next(request)
    if STAGING:
        resp.headers["X-Robots-Tag"] = "noindex, nofollow"     # the test copy never shows up in search
    if request.url.path.startswith("/api/"):
        resp.headers["X-NavGraha-Engine"] = str(ENGINE_API)
        who = app_version(request)
        if who and resp.status_code == 200 and request.headers.get("x-gl-test") != "1":
            day = datetime.now(IST).strftime("%Y-%m-%d")
            apps = STATS["apps"].setdefault(day, {})
            if who not in apps:
                print(f"GLAPP {day} {who}", flush=True)       # first call of the day from this version, for Render's logs
            apps[who] = apps.get(who, 0) + 1
    return resp


# the version live in each store, for the app's update card (from 1.4.1): engine/app_release.json
APP_RELEASE = {k: v for k, v in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "engine", "app_release.json"),
                                               encoding="utf-8")).items() if not k.startswith("_")}


# One link for both stores (24 Dec 2026), printed on every shared picture and sent with it: iPhones and iPads go to the
# App Store, Android phones to Google Play, anything else to the NavGraha page on grihalok.com.
GET_LINKS = {"ios": "https://apps.apple.com/in/app/navgraha-panchang-kundli/id6843372918?pt=129934944&ct=share",
             "android": "https://play.google.com/store/apps/details?id=com.grihalok.app&referrer=utm_source%3Dnavgraha%26utm_medium%3Dshare",
             "other": "https://www.grihalok.com/navgraha"}


@app.get("/get")
def get_the_app(request: Request):
    ua = request.headers.get("user-agent", "")
    kind = "android" if "Android" in ua else "ios" if re.search(r"iPhone|iPad|iPod", ua) else "other"
    return RedirectResponse(GET_LINKS[kind], status_code=302)


@app.get("/api/version")
def version():
    return {"engine": ENGINE_API, "apps": APP_RELEASE}


@app.get("/api/stats")
def stats():
    days = dict(sorted(STATS["days"].items(), reverse=True))
    return {"counting_since": STATS["since"], "days": days,
            "total": {k: sum(d.get(k, 0) for d in days.values()) for k in ("charts", "pdfs", "panchang")},
            "apps": dict(sorted(STATS["apps"].items(), reverse=True))}


@app.get("/stats")
def stats_page():
    s = stats()
    rows = "".join(f"<tr><td>{datetime.strptime(k, '%Y-%m-%d').strftime('%a %-d %b %Y')}</td><td>{v['charts']}</td><td>{v['pdfs']}</td><td>{v.get('panchang', 0)}</td></tr>"
                   for k, v in s["days"].items()) or "<tr><td colspan=4>Nothing counted yet.</td></tr>"
    html = f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Usage · Griha Lok Birth Chart</title>
<style>body{{font:18px Georgia,serif;color:#2F2B26;background:#FFFEF9;max-width:640px;margin:40px auto;padding:0 20px}}
h1{{font-size:28px;margin:0 0 4px}}p{{color:#6b645a;margin:0 0 20px}}table{{width:100%;border-collapse:collapse}}
th{{background:#2E3A56;color:#fff;text-align:left;padding:10px;font-weight:normal}}td{{padding:10px;border-bottom:1px solid #e1d6bc}}
td+td,th+th{{text-align:right}}tr.t td{{font-weight:bold;border-top:2px solid #a97c2f}}</style></head><body>
<h1>Birth chart usage</h1><p>Counting since {s['counting_since']} (India time). Your own tests are not counted.</p>
<table><tr><th>Day</th><th>Charts cast</th><th>PDF reports</th><th>Panchang</th></tr>{rows}
<tr class="t"><td>Total</td><td>{s['total']['charts']}</td><td>{s['total']['pdfs']}</td><td>{s['total']['panchang']}</td></tr></table></body></html>"""
    return Response(html, media_type="text/html", headers={"Cache-Control": "no-store"})


@app.get("/")
def index():
    return FileResponse(os.path.join(STATIC, "index.html"))


@app.get("/panchang-card")
def panchang_card():
    """Today's Panchang card for the grihalok.com home page (embedded)."""
    return FileResponse(os.path.join(STATIC, "panchang-card.html"))


@app.get("/home-kundli")
def home_kundli():
    """The Vedic Horoscope Generator block for the grihalok.com home page (embedded)."""
    return FileResponse(os.path.join(STATIC, "home-kundli.html"))


@app.get("/courses-tribute")
def courses_tribute():
    """The tribute to Shri Rajeev Arora Ji for the grihalok.com Courses page (embedded)."""
    return FileResponse(os.path.join(STATIC, "courses-tribute.html"))


@app.get("/home-courses")
def home_courses():
    """The Study With Us courses block for the grihalok.com home page (embedded)."""
    return FileResponse(os.path.join(STATIC, "home-courses.html"))


@app.get("/panchang")
def panchang_page():
    """The website's Daily Panchang (embedded at grihalok.com/daily-panchang)."""
    return FileResponse(os.path.join(STATIC, "panchang.html"))
