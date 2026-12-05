"""Monthly ephemeris: the sidereal longitude and daily motion of every graha, one row per day.

Same settings as chart.py and transit.py: Swiss Ephemeris, Lahiri (Chitrapaksha) ayanamsa, true node.
Each row is for the same local clock time (for example 05:30, as Lahiri's Indian Ephemeris prints),
or for the Hindu sunrise (centre of the disc, no refraction) at the chosen place.
The day before the 1st is included as row 0, so the front end can mark sign changes and stations on the 1st.
"""
import calendar
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import swisseph as swe

import transit as T

BODIES = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"]
OUTER = [("Uranus", swe.URANUS), ("Neptune", swe.NEPTUNE), ("Pluto", swe.PLUTO)]


def _lon_speed(jd, body):
    for name, pid in OUTER:
        if body == name:
            x = swe.calc_ut(jd, pid, T.FLAGS)[0]
            return x[0], x[3]
    return T._lon_speed(jd, body)


def _offset(tzname, utc_offset, local_dt):
    """Hours east of UTC at this local time (follows daylight saving when a timezone name is given)."""
    if tzname:
        return ZoneInfo(tzname).utcoffset(local_dt).total_seconds() / 3600
    return utc_offset


def month(year, mon, at="05:30", tzname=None, utc_offset=5.5, lat=None, lon=None, outer=False):
    """at: "HH:MM" local clock time, or "sunrise" (needs lat and lon)."""
    T._setup()
    bodies = BODIES + ([n for n, _ in OUTER] if outer else [])
    ndays = calendar.monthrange(year, mon)[1]
    first = datetime(year, mon, 1)
    rows = []
    for k in range(0, ndays + 1):                       # k = 0 is the last day of the previous month
        day = first + timedelta(days=k - 1)
        if at == "sunrise":
            tz = _offset(tzname, utc_offset, day.replace(hour=6))
            jd0 = T._jd((day - timedelta(hours=tz)).replace(tzinfo=timezone.utc))
            jd = T._sun_event(jd0 - 0.1, lat, lon, "rise")
            if jd - jd0 > 0.9:                          # polar edge: no sunrise near local midnight to noon
                jd = jd0 + 0.25
        else:
            h, m = (int(x) for x in at.split(":"))
            local = day.replace(hour=h, minute=m)
            tz = _offset(tzname, utc_offset, local)
            jd = T._jd((local - timedelta(hours=tz)).replace(tzinfo=timezone.utc))
        local_time = (T._utc(jd) + timedelta(hours=tz)).strftime("%H:%M:%S")
        cells = []
        for b in bodies:
            lv, sp = _lon_speed(jd, b)
            cells.append([round(lv, 6), round(sp, 5)])
        rows.append({"date": day.strftime("%Y-%m-%d"), "time": local_time, "p": cells})

    # sign changes and stations during the month, with local times
    start = T._jd((first - timedelta(hours=_offset(tzname, utc_offset, first))).replace(tzinfo=timezone.utc))
    tz1 = _offset(tzname, utc_offset, first.replace(day=15))
    ev = []
    for e in T.events(start, ndays):
        j = e.pop("jd")
        tz_e = _offset(tzname, utc_offset, (T._utc(j) + timedelta(hours=tz1)).replace(tzinfo=None))
        e["local"] = (T._utc(j) + timedelta(hours=tz_e)).strftime("%Y-%m-%dT%H:%M")
        ev.append(e)
    jd_mid = T._jd(datetime(year, mon, 15, tzinfo=timezone.utc))
    return {"year": year, "month": mon, "at": at, "utc_offset": tz1, "timezone": tzname,
            "bodies": bodies, "rows": rows, "events": ev,
            "ayanamsa": T._dms(swe.get_ayanamsa_ex_ut(jd_mid, swe.FLG_SWIEPH)[1]),
            "settings": "Swiss Ephemeris, Lahiri (Chitrapaksha) ayanamsa, true node, sidereal longitudes"}
