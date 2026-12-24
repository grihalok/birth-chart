"""Current transits (gochar) and the sign changes and stations ahead.

Same settings as chart.py: Swiss Ephemeris, Lahiri (Chitrapaksha) ayanamsa, true node,
Lagna from the mean obliquity minus the true ayanamsa (as Parashara's Light).
"""
import os
from datetime import datetime, timedelta, timezone
import math
import swisseph as swe

HERE = os.path.dirname(os.path.abspath(__file__))
EPHE_DIR = os.path.join(HERE, "ephe")
SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra",
         "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"]
NAKS = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha",
        "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha",
        "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha",
        "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"]
PLANETS = [("Sun", swe.SUN), ("Moon", swe.MOON), ("Mars", swe.MARS), ("Mercury", swe.MERCURY),
           ("Jupiter", swe.JUPITER), ("Venus", swe.VENUS), ("Saturn", swe.SATURN)]
FLAGS = swe.FLG_SWIEPH | swe.FLG_SIDEREAL | swe.FLG_SPEED
EVENT_BODIES = ["Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Rahu", "Ketu"]   # the Moon moves too fast to list
STATION_BODIES = ["Mercury", "Venus", "Mars", "Jupiter", "Saturn"]


def _setup():
    if os.path.isdir(EPHE_DIR):
        swe.set_ephe_path(EPHE_DIR)
    swe.set_sid_mode(swe.SIDM_LAHIRI)


def _jd(dt_utc):
    return swe.julday(dt_utc.year, dt_utc.month, dt_utc.day,
                      dt_utc.hour + dt_utc.minute / 60 + dt_utc.second / 3600)


def _utc(jd):
    y, m, d, h = swe.revjul(jd)
    return datetime(y, m, d, tzinfo=timezone.utc) + timedelta(hours=h)


def _lon_speed(jd, body):
    if body in ("Rahu", "Ketu"):
        x = swe.calc_ut(jd, swe.TRUE_NODE, FLAGS)[0]
        return ((x[0] + (180 if body == "Ketu" else 0)) % 360, x[3])
    pid = dict(PLANETS)[body]
    x = swe.calc_ut(jd, pid, FLAGS)[0]
    return x[0], x[3]


def _dms(x):
    d = int(x); m = int((x - d) * 60); s = int(round(((x - d) * 60 - m) * 60))
    if s == 60: s, m = 0, m + 1
    if m == 60: m, d = 0, d + 1
    return f"{d:02d}°{m:02d}'{s:02d}\""


def lagna(jd, lat, lon):
    nut = swe.calc_ut(jd, swe.ECL_NUT)[0]
    armc = swe.houses(jd, lat, lon, b"W")[1][2]
    ayan = swe.get_ayanamsa_ex_ut(jd, swe.FLG_SWIEPH)[1]
    return (swe.houses_armc(armc, lat, nut[1], b"W")[1][0] - ayan) % 360


def _row(body, lonv, speed, lag_sign, natal_lagna, natal_moon):
    sign = int(lonv // 30)
    i = int(lonv // (360 / 27))
    row = {"body": body, "longitude": round(lonv, 4), "sign": SIGNS[sign], "degree": _dms(lonv % 30),
           "nakshatra": NAKS[i], "pada": int((lonv % (360 / 27)) // (360 / 108)) + 1,
           "retrograde": speed < 0 and body not in ("Rahu", "Ketu", "Ascendant"),
           "house": (sign - lag_sign) % 12 + 1}
    if natal_lagna is not None:
        row["house_from_natal_lagna"] = (sign - natal_lagna) % 12 + 1
    if natal_moon is not None:
        row["house_from_natal_moon"] = (sign - natal_moon) % 12 + 1
    return row


def _bisect(f, a, b, steps=30):
    """f(a) and f(b) differ; return the jd where it changes (to well under a minute)."""
    fa = f(a)
    for _ in range(steps):
        m = (a + b) / 2
        if f(m) == fa: a = m
        else: b = m
    return b


def events(jd0, days, natal_lagna=None, natal_moon=None):
    """Sign ingresses of the eight slower grahas, and retrograde/direct stations, in the next `days` days."""
    out = []
    step = 0.25
    # Speed (24 Dec 2026): each position is worked out once and kept for this call, so the sign and the motion at a
    # moment share one ephemeris call, and Ketu reuses Rahu's (the same node, 180 degrees on). The results are unchanged.
    memo = {}
    def ls(j, b):
        key = (j, "node" if b in ("Rahu", "Ketu") else b)
        if key not in memo:
            memo[key] = _lon_speed(j, "Rahu" if b in ("Rahu", "Ketu") else b)
        lonv, sp = memo[key]
        return ((lonv + 180) % 360, sp) if b == "Ketu" else (lonv, sp)
    for body in EVENT_BODIES:
        sign_at = lambda j, b=body: int(ls(j, b)[0] // 30)
        retro_at = lambda j, b=body: ls(j, b)[1] < 0
        j, s, r = jd0, sign_at(jd0), retro_at(jd0)
        end = jd0 + days
        while j < end:
            k = min(j + step, end)
            s2 = sign_at(k)
            if s2 != s:
                t = _bisect(sign_at, j, k)
                lonv, sp = _lon_speed(t + 1e-4, body)
                e = {"jd": t, "body": body, "type": "ingress", "sign": SIGNS[int(lonv // 30)], "from_sign": SIGNS[s],
                     "retrograde": sp < 0 and body not in ("Rahu", "Ketu")}
                if natal_lagna is not None: e["house_from_natal_lagna"] = (int(lonv // 30) - natal_lagna) % 12 + 1
                if natal_moon is not None: e["house_from_natal_moon"] = (int(lonv // 30) - natal_moon) % 12 + 1
                out.append(e)
                s = s2
            if body in STATION_BODIES:
                r2 = retro_at(k)
                if r2 != r:
                    t = _bisect(retro_at, j, k)
                    lonv, _ = _lon_speed(t, body)
                    e = {"jd": t, "body": body, "type": "retrograde" if r2 else "direct",
                         "sign": SIGNS[int(lonv // 30)], "degree": _dms(lonv % 30)}
                    if natal_lagna is not None: e["house_from_natal_lagna"] = (int(lonv // 30) - natal_lagna) % 12 + 1
                    if natal_moon is not None: e["house_from_natal_moon"] = (int(lonv // 30) - natal_moon) % 12 + 1
                    out.append(e)
                    r = r2
            j = k
    out.sort(key=lambda e: e["jd"])
    return out


from functools import lru_cache


@lru_cache(maxsize=512)
def _events_from_day(day0, days, natal_lagna, natal_moon):
    return tuple(events(day0, days, natal_lagna, natal_moon))


def events_today(jd0, days, natal_lagna=None, natal_moon=None):
    """events(), worked out once a day (24 Dec 2026, speed): the search starts at 0h UTC of jd0's day and runs a day
    longer, and is kept for the day; only the events from jd0 to jd0 + days are returned. The scan grid then starts at
    midnight rather than at jd0, which moves an event's time by far less than a second (times are shown to the minute)."""
    day0 = math.floor(jd0 + 0.5) - 0.5
    keep = [dict(e) for e in _events_from_day(day0, days + 1, natal_lagna, natal_moon) if jd0 <= e["jd"] <= jd0 + days]
    return keep


HORA_CYCLE = ["Sun", "Venus", "Mercury", "Moon", "Saturn", "Jupiter", "Mars"]   # each hora hands over to the next in this order
WEEKDAY_LORD = ["Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Sun"]   # Python weekday(): Monday = 0
VARA = ["Somavara", "Mangalavara", "Budhavara", "Guruvara", "Shukravara", "Shanivara", "Ravivara"]


def sub_horas(lord, a, b):
    """The 7 equal sub-horas of a hora from a to b (any time scale): the first belongs to the hora's own
    lord, then each passes to the next graha in HORA_CYCLE (Arcchit, 15 Dec 2026)."""
    k0, step = HORA_CYCLE.index(lord), (b - a) / 7
    return [(HORA_CYCLE[(k0 + i) % 7], a + i * step, a + (i + 1) * step) for i in range(7)]


def _sun_event(jd, lat, lon, kind):
    """First Hindu sunrise or sunset (centre of the disc, no refraction, as panchang.py) after jd."""
    fl = (swe.CALC_RISE if kind == "rise" else swe.CALC_SET) | swe.BIT_HINDU_RISING
    return swe.rise_trans(jd, swe.SUN, fl, (lon, lat, 0))[1][0]


def horas(jd, lat, lon, tz_hours):
    """Previous, current and next hora at jd. Day (sunrise to sunset) and night (sunset to next sunrise)
    are each split into 12 equal horas. The first hora of the Vedic day (from sunrise) belongs to the
    weekday lord, and each hora passes to the next graha in the order Sun, Venus, Mercury, Moon, Saturn,
    Jupiter, Mars."""
    r0 = _sun_event(jd - 1.2, lat, lon, "rise")             # the sunrise that starts the current Vedic day
    while True:
        nxt = _sun_event(r0 + 0.01, lat, lon, "rise")
        if nxt > jd: break
        r0 = nxt
    r_prev = _sun_event(r0 - 1.2, lat, lon, "rise")
    while True:
        n2 = _sun_event(r_prev + 0.01, lat, lon, "rise")
        if n2 >= r0 - 0.001: break
        r_prev = n2
    s_prev = _sun_event(r_prev, lat, lon, "set")
    s0 = _sun_event(r0, lat, lon, "set")
    r1 = _sun_event(s0, lat, lon, "rise")
    s1 = _sun_event(r1, lat, lon, "set")
    local = lambda j: _utc(j) + timedelta(hours=tz_hours)
    wd = local(r0).weekday()
    start = HORA_CYCLE.index(WEEKDAY_LORD[wd])
    seq = []                                                 # 48 horas: previous night, day, night, next day
    for k, (a, b, part, off) in enumerate([(s_prev, r0, "night", -12), (r0, s0, "day", 0), (s0, r1, "night", 12), (r1, s1, "day", 24)]):
        step = (b - a) / 12
        for i in range(12):
            seq.append({"lord": HORA_CYCLE[(start + off + i) % 7], "part": part, "number": i + 1,
                        "start_jd": a + i * step, "end_jd": a + (i + 1) * step})
    i = next(k for k, h in enumerate(seq) if h["start_jd"] <= jd < h["end_jd"])
    fmt = lambda j: local(j).strftime("%Y-%m-%dT%H:%M")
    out = []
    for h in seq[i - 1:i + 2]:
        out.append({"lord": h["lord"], "part": h["part"], "number": h["number"],
                    "start": fmt(h["start_jd"]), "end": fmt(h["end_jd"]),
                    "minutes": round((h["end_jd"] - h["start_jd"]) * 1440),
                    "sub": [{"lord": l, "start": fmt(a), "end": fmt(b)}
                            for l, a, b in sub_horas(h["lord"], h["start_jd"], h["end_jd"])]})
    cur = seq[i]
    out[1]["elapsed"] = round((jd - cur["start_jd"]) / (cur["end_jd"] - cur["start_jd"]), 4)
    out[1]["sub_now"] = min(6, int((jd - cur["start_jd"]) / (cur["end_jd"] - cur["start_jd"]) * 7))
    return {"vara": VARA[wd], "vara_lord": WEEKDAY_LORD[wd], "sunrise": fmt(r0), "sunset": fmt(s0),
            "previous": out[0], "current": out[1], "next": out[2]}


def transit(lat, lon, when_utc=None, tz_hours=0.0, natal_lagna=None, natal_moon=None, days=730):
    """Positions and Lagna at `when_utc` for the place (lat, lon), plus the events in the next `days` days.
    natal_lagna / natal_moon: sign index 0-11 of the natal Lagna and Moon, to count houses from them."""
    _setup()
    when_utc = when_utc or datetime.now(timezone.utc)
    jd = _jd(when_utc)
    asc = lagna(jd, lat, lon)
    lag_sign = int(asc // 30)
    rows = [_row("Ascendant", asc, 0, lag_sign, natal_lagna, natal_moon)]
    for body in [p for p, _ in PLANETS] + ["Rahu", "Ketu"]:
        lonv, sp = _lon_speed(jd, body)
        rows.append(_row(body, lonv, sp, lag_sign, natal_lagna, natal_moon))
    local = lambda j: (_utc(j) + timedelta(hours=tz_hours)).strftime("%Y-%m-%dT%H:%M")
    ev = events_today(jd, days, natal_lagna, natal_moon)
    try:
        hora = horas(jd, lat, lon, tz_hours)
    except Exception:
        hora = None
    for e in ev:
        e["local"] = local(e.pop("jd"))
    return {"at_local": (when_utc + timedelta(hours=tz_hours)).strftime("%Y-%m-%dT%H:%M"),
            "at_utc": when_utc.strftime("%Y-%m-%dT%H:%M:%SZ"), "utc_offset": tz_hours,
            "ayanamsa": _dms(swe.get_ayanamsa_ex_ut(jd, swe.FLG_SWIEPH)[1]),
            "lagna": SIGNS[lag_sign], "positions": rows, "events": ev, "days": days, "hora": hora}
