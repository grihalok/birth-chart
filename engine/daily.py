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
# Choghadiya (Drik Panchang tables). Day: start with the weekday's first, then step through DAY_SEQ;
# night: start with the weekday's night first, then step back two places each time.
CHOG = ["Udveg", "Char", "Labh", "Amrit", "Kaal", "Shubh", "Rog"]
CHOG_GOOD = {"Amrit": "best", "Shubh": "good", "Labh": "good", "Char": "neutral", "Udveg": "bad", "Rog": "bad", "Kaal": "bad"}
CHOG_LORD = {"Udveg": "Sun", "Char": "Venus", "Labh": "Mercury", "Amrit": "Moon", "Kaal": "Saturn", "Shubh": "Jupiter", "Rog": "Mars"}
# first day and night choghadiya, Monday first (Python weekday order)
CHOG_DAY0 = ["Amrit", "Rog", "Labh", "Shubh", "Char", "Kaal", "Udveg"]
CHOG_NIGHT0 = ["Char", "Kaal", "Udveg", "Amrit", "Rog", "Labh", "Shubh"]
# Varjyam (Nakshatra Tyajyam, Drik Panchang table) and Amrit Kalam (Amrita ghatis, Prashnamarga):
# the window opens this many ghatis (out of 60 for the whole nakshatra) after the nakshatra begins and lasts 4.
VARJYAM = [50, 24, 30, 40, 14, 21, 30, 20, 32, 30, 20, 18, 21, 20, 14, 14, 10, 14, 56, 24, 20, 10, 10, 18, 16, 24, 30]
AMRIT = [42, 48, 54, 52, 38, 35, 54, 44, 56, 54, 44, 42, 45, 44, 38, 38, 28, 38, 44, 48, 44, 34, 34, 42, 40, 48, 54]
# Dur Muhurta: muhurtas (1-15 of the day, sunrise to sunset; "n" = of the night) for each weekday, Monday
# first, as Drik Panchang gives them
DUR_MUHURTA = [[9, 12], [4, "n7"], [8], [6, 12], [4, 9], [1, 2], [14]]
# Disha Shool: direction to avoid setting out in, Monday first
DISHA_SHOOL = ["East", "North", "North", "South", "West", "East", "West"]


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


def _nak_windows(sr, nsr, iso):
    """Varjyam and Amrit Kalam windows that touch the Vedic day (sunrise to next sunrise)."""
    out = {"varjyam": [], "amrit_kalam": []}
    start = P.boundary(P.a_nak, NAK_W, sr - 1.4)
    while start < nsr:
        idx = int(P.a_nak(start + 1e-5) // NAK_W)
        end = P.boundary(P.a_nak, NAK_W, start + 1e-5)
        dur = end - start
        for key, tab in (("varjyam", VARJYAM), ("amrit_kalam", AMRIT)):
            a = start + tab[idx] / 60 * dur
            b = a + 4 / 60 * dur
            if b > sr and a < nsr:
                out[key].append({"start": iso(a), "end": iso(b), "nakshatra": P.NAKS[idx]})
        start = end
    return out


def _hora_table(sr, ss, nsr, wd, iso):
    """All 24 horas of the Vedic day: 12 from sunrise to sunset, 12 from sunset to the next sunrise.
    The first belongs to the weekday lord; each passes to the next graha in T.HORA_CYCLE."""
    k0 = T.HORA_CYCLE.index(T.WEEKDAY_LORD[wd])
    out = {}
    for part, a, b, off in (("day", sr, ss, 0), ("night", ss, nsr, 12)):
        step = (b - a) / 12
        out[part] = [{"lord": T.HORA_CYCLE[(k0 + off + i) % 7], "number": i + 1,
                      "start": iso(a + i * step), "end": iso(a + (i + 1) * step)} for i in range(12)]
    return out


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

    pss = P.rise_set(sr - 1, lat, lon, "set")          # previous sunset
    nmuh_prev = (sr - pss) / 15                        # night muhurta of the night before
    nmuh = (nsr - ss) / 15
    cpart, npart = (ss - sr) / 8, (nsr - ss) / 8

    def chog(first, base, step, part):
        i0 = CHOG.index(first)
        return [{"name": CHOG[(i0 + step * k) % 7], "quality": CHOG_GOOD[CHOG[(i0 + step * k) % 7]],
                 "lord": CHOG_LORD[CHOG[(i0 + step * k) % 7]],
                 "start": iso(base + k * part), "end": iso(base + (k + 1) * part)} for k in range(8)]
    choghadiya = {"day": chog(CHOG_DAY0[wd], sr, 1, cpart), "night": chog(CHOG_NIGHT0[wd], ss, -2, npart)}
    win = lambda a, b: {"start": iso(a), "end": iso(b)}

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
        "brahma_muhurta": win(sr - 2 * nmuh_prev, sr - nmuh_prev),
        "vijaya_muhurta": win(sr + 10 * muh, sr + 11 * muh),
        "nishita_muhurta": win(ss + 7 * nmuh, ss + 8 * nmuh),
        "choghadiya": choghadiya,
        "horas": _hora_table(sr, ss, nsr, wd, iso),
        "disha_shool": DISHA_SHOOL[wd],
        "dur_muhurta": [win(ss + (int(k[1:]) - 1) * nmuh, ss + int(k[1:]) * nmuh) if isinstance(k, str)
                        else win(sr + (k - 1) * muh, sr + k * muh) for k in DUR_MUHURTA[wd]],
        **_nak_windows(sr, nsr, iso),
    }
    # the running hora, when the date asked for is today at the place
    now = now_utc or datetime.now(timezone.utc)
    jd_now = T._jd(now)
    # shown whenever the date asked for is today at the place, before sunrise too (then it is the
    # night hora of the Vedic day that began at yesterday's sunrise)
    if sr <= jd_now < nsr or local_midnight <= jd_now < local_midnight + 1:
        try:
            out["hora"] = T.horas(jd_now, lat, lon, tz)
        except Exception:
            out["hora"] = None
    return out
