"""Daily Panchang for one civil date and place, for the app's Panchang screen.

Same settings as chart.py and panchang.py: Swiss Ephemeris, Lahiri (Chitrapaksha) ayanamsa,
Hindu sunrise (centre of the disc, no refraction). The Vedic day runs from sunrise to the next
sunrise; every tithi, nakshatra, yoga and karana that runs during it is listed with its end time.
"""
import os
from datetime import datetime, timedelta, timezone
import swisseph as swe

import panchang as P
import transit as T

HERE = os.path.dirname(os.path.abspath(__file__))
EPHE_DIR = os.path.join(HERE, "ephe")
NAK_W = 360 / 27
# day split into eight parts from sunrise to sunset; the part (1-8) for each weekday, Monday first
RAHU = [2, 7, 5, 6, 4, 3, 8]
YAMAGANDA = [4, 3, 2, 1, 7, 6, 5]
GULIKA = [6, 5, 4, 3, 2, 1, 7]


def _setup():
    if os.path.isdir(EPHE_DIR):
        swe.set_ephe_path(EPHE_DIR)
    swe.set_sid_mode(swe.SIDM_LAHIRI)


def _limbs(f, width, name, start, stop):
    """Every limb (tithi, nakshatra ...) running between start and stop, with the jd at which each ends."""
    out, jd = [], start
    while jd < stop:
        idx = int(f(jd + 1e-7) // width)
        end = P.boundary(f, width, jd + 1e-7)
        out.append((name(idx), end))
        jd = end
    return out


def _moon_event(jd, lat, lon, kind):
    fl = swe.CALC_RISE if kind == "rise" else swe.CALC_SET
    try:
        return swe.rise_trans(jd, swe.MOON, fl, (lon, lat, 0))[1][0]
    except Exception:
        return None


def daily(date, lat, lon, tz, now_utc=None):
    """date: 'YYYY-MM-DD' (civil date at the place); tz: UTC offset in hours on that date."""
    _setup()
    y, m, d = (int(x) for x in date.split("-"))
    local_midnight = swe.julday(y, m, d, 0) - tz / 24
    sr = P.rise_set(local_midnight, lat, lon, "rise")
    ss = P.rise_set(sr, lat, lon, "set")
    nsr = P.rise_set(sr + 0.5, lat, lon, "rise")
    loc = lambda j: datetime(1970, 1, 1) + timedelta(days=j - 2440587.5, hours=tz)
    iso = lambda j: loc(j).strftime("%Y-%m-%dT%H:%M")

    def rows(lst):
        return [{"name": n, "end": iso(e), "beyond": e >= nsr} for n, e in lst]

    tithis = _limbs(P.a_tithi, 12, lambda i: P.tithi_name(i + 1), sr, nsr)
    naks = _limbs(P.a_nak, NAK_W, lambda i: P.NAKS[i], sr, nsr)
    yogas = _limbs(P.a_yoga, NAK_W, lambda i: P.YOGAS[i], sr, nsr)
    karanas = _limbs(P.a_tithi, 6, P.karana_name, sr, nsr)

    # calendar facts from the birth-particulars routine, taken at sunrise
    local_sr = loc(sr)
    cal = P.panchang(sr, local_sr, tz, lat, lon, P.sid(sr, swe.MOON), 0, 0)
    wd = local_sr.weekday()
    part = (ss - sr) / 8
    seg = lambda k: {"start": iso(sr + (k - 1) * part), "end": iso(sr + k * part)}
    muh = (ss - sr) / 15
    moon_sign = P.SIGNS[int(P.sid(sr, swe.MOON) // 30)]
    sun_sign = P.SIGNS[int(P.sid(sr, swe.SUN) // 30)]
    mr = _moon_event(local_midnight, lat, lon, "rise")
    ms = _moon_event(local_midnight, lat, lon, "set")
    in_day = lambda j: j is not None and local_midnight <= j < local_midnight + 1

    out = {
        "date": date, "utc_offset": tz,
        "vara": T.VARA[wd], "vara_lord": T.WEEKDAY_LORD[wd], "weekday": P.WEEKDAYS[wd],
        "sunrise": iso(sr), "sunset": iso(ss), "next_sunrise": iso(nsr),
        "moonrise": iso(mr) if in_day(mr) else None, "moonset": iso(ms) if in_day(ms) else None,
        "tithi": rows(tithis), "nakshatra": rows(naks), "yoga": rows(yogas), "karana": rows(karanas),
        "paksha": cal["hindu_calendar"]["paksha"],
        "month_amanta": cal["hindu_calendar"]["lunar_month_amanta"],
        "month_purnimanta": cal["hindu_calendar"]["lunar_month_purnimanta"],
        "vikram_samvat": cal["hindu_calendar"]["vikram_samvat_chaitradi"],
        "saka_samvat": cal["hindu_calendar"]["saka_samvat"],
        "ayana": cal["hindu_calendar"]["ayana"], "ritu": cal["hindu_calendar"]["season"],
        "sun_sign": sun_sign, "moon_sign": moon_sign,
        "rahu_kaal": seg(RAHU[wd]), "yamaganda": seg(YAMAGANDA[wd]), "gulika": seg(GULIKA[wd]),
        "abhijit": {"start": iso(sr + 7 * muh), "end": iso(sr + 8 * muh)},
    }
    # the running hora, when the date asked for is today at the place
    now = now_utc or datetime.now(timezone.utc)
    jd_now = T._jd(now)
    if sr <= jd_now < nsr:
        try:
            out["hora"] = T.horas(jd_now, lat, lon, tz)
        except Exception:
            out["hora"] = None
    return out
