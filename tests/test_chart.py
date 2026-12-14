"""Birth chart: positions, houses, vargas and dashas, checked against the Swiss Ephemeris directly
and against the project's fixed conventions (Lahiri, whole-sign houses, true node, Vimshottari year 365.2425 days)."""
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import pytest
import swisseph as swe

from conftest import SAMPLES, birth

SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"]
NAKS = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha",
        "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula",
        "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"]
VIM_LORDS = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"]
VIM_YEARS = {"Ketu": 7, "Venus": 20, "Sun": 6, "Moon": 10, "Mars": 7, "Rahu": 18, "Jupiter": 16, "Saturn": 19, "Mercury": 17}
BODY = {"Sun": swe.SUN, "Moon": swe.MOON, "Mars": swe.MARS, "Mercury": swe.MERCURY, "Jupiter": swe.JUPITER,
        "Venus": swe.VENUS, "Saturn": swe.SATURN, "Rahu": swe.TRUE_NODE}


def jd_ut(name):
    d, t, lat, lon, tz = SAMPLES[name]
    local = datetime.fromisoformat(f"{d}T{t}").replace(tzinfo=ZoneInfo(tz))
    u = local.astimezone(timezone.utc)
    return swe.julday(u.year, u.month, u.day, u.hour + u.minute / 60 + u.second / 3600)


def pos(c, body):
    return next(p for p in c["positions"] if p["body"] == body)


def angdiff(a, b):
    return abs((a - b + 180) % 360 - 180)


@pytest.mark.parametrize("name", list(SAMPLES))
def test_settings_are_the_fixed_conventions(charts, name):
    s = charts[name]["settings"]
    assert s["ayanamsa"] == "Lahiri (Chitrapaksha)"
    assert s["houses"] == "Whole sign"
    assert s["node"] == "True"


@pytest.mark.parametrize("name", list(SAMPLES))
def test_graha_longitudes_match_swiss_ephemeris(charts, name):
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    jd = jd_ut(name)
    for body, code in BODY.items():
        expect = swe.calc_ut(jd, code, swe.FLG_SIDEREAL | swe.FLG_SWIEPH)[0][0]
        got = pos(charts[name], body)["longitude"]
        assert angdiff(got, expect) < 0.01, (name, body, got, expect)
    ketu = pos(charts[name], "Ketu")["longitude"]
    assert angdiff(ketu, (pos(charts[name], "Rahu")["longitude"] + 180) % 360) < 0.001


@pytest.mark.parametrize("name", list(SAMPLES))
def test_sign_nakshatra_and_pada_follow_longitude(charts, name):
    for p in charts[name]["positions"]:
        lon = p["longitude"]
        assert p["sign"] == SIGNS[int(lon // 30)]
        assert p["nakshatra"] == NAKS[int(lon // (360 / 27))]
        assert p["pada"] == int((lon % (360 / 27)) // (360 / 108)) + 1


@pytest.mark.parametrize("name", list(SAMPLES))
def test_ascendant_matches_swiss_ephemeris(charts, name):
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    _, _, lat, lon, _ = SAMPLES[name]
    asc = swe.houses_ex(jd_ut(name), lat, lon, b"W", swe.FLG_SIDEREAL)[1][0]
    assert angdiff(pos(charts[name], "Ascendant")["longitude"], asc) < 0.02


@pytest.mark.parametrize("name", list(SAMPLES))
def test_whole_sign_houses(charts, name):
    c = charts[name]
    lagna = SIGNS.index(pos(c, "Ascendant")["sign"])
    assert [h["sign"] for h in c["houses"]] == [SIGNS[(lagna + i) % 12] for i in range(12)]
    for p in c["positions"]:
        if p["body"] != "Ascendant" and p.get("house"):
            assert p["house"] == (SIGNS.index(p["sign"]) - lagna) % 12 + 1


@pytest.mark.parametrize("name", list(SAMPLES))
def test_navamsa_is_parashari(charts, name):
    # D9: each sign split in nine; movable signs start from themselves, fixed from the 9th, dual from the 5th
    for p in charts[name]["positions"]:
        lon = p["longitude"]
        s = int(lon // 30)
        part = int((lon % 30) // (30 / 9))
        start = s if s % 3 == 0 else (s + 8) % 12 if s % 3 == 1 else (s + 4) % 12
        assert p["vargas"]["D9"] == SIGNS[(start + part) % 12], (p["body"], lon)


@pytest.mark.parametrize("name", list(SAMPLES))
def test_vimshottari_starts_from_moon_and_uses_365_2425_day_years(charts, name):
    c = charts[name]
    moon = pos(c, "Moon")["longitude"]
    span = 360 / 27
    nak = int(moon // span)
    first = VIM_LORDS[nak % 9]
    md = c["vimshottari"]
    assert md[0]["mahadasha"] == first
    # the order then runs through the Vimshottari sequence
    for a, b in zip(md, md[1:]):
        assert VIM_LORDS.index(b["mahadasha"]) == (VIM_LORDS.index(a["mahadasha"]) + 1) % 9
        assert a["end"] == b["start"]
    # full periods after the first: years x 365.2425 days (to the day)
    for m in md[1:-1]:
        days = (datetime.fromisoformat(m["end"]) - datetime.fromisoformat(m["start"])).days
        assert abs(days - VIM_YEARS[m["mahadasha"]] * 365.2425) <= 1.5, m
    # balance at birth: the part of the nakshatra still to run
    left = 1 - (moon % span) / span
    d0 = datetime.fromisoformat(SAMPLES[name][0])
    end0 = datetime.fromisoformat(md[0]["end"])
    assert abs((end0 - d0).days - left * VIM_YEARS[first] * 365.2425) <= 2


@pytest.mark.parametrize("name", ["delhi_2000", "london"])
def test_antardashas_fill_the_mahadasha(charts, name):
    for m in charts[name]["vimshottari"]:
        ads = m["antardashas"]
        assert ads[-1]["end"] == m["end"]
        if m is not charts[name]["vimshottari"][0]:
            assert ads[0]["start"] == m["start"] and ads[0]["antardasha"] == m["mahadasha"]
        for a, b in zip(ads, ads[1:]):
            assert a["end"] == b["start"]


def test_chart_sections_are_all_present(charts):
    c = charts["delhi_2000"]
    for key in ("chara_karakas", "varga_charts", "special_points", "graha_info", "birth_particulars", "ashtakavarga",
                "chandra_lagna", "bhava_sripati", "strengths", "yogini_dasha", "nadi_progression", "varshaphala",
                "pancha_pakshi", "nava_tara", "chara_dasha", "kp"):
        assert c[key], key
    assert len(c["chara_karakas"]) == 7  # the 7-karaka scheme


def test_sarvashtakavarga_total_is_337(charts):
    # a classical invariant: the eight-fold points add up to 337 in every chart, and each Bhinna total matches its bindus
    BAV = {"Sun": 48, "Moon": 49, "Mars": 39, "Mercury": 54, "Jupiter": 56, "Venus": 52, "Saturn": 39}
    for c in charts.values():
        sav = c["ashtakavarga"]["sarvashtakavarga"]
        assert sav["total"] == 337 == sum(sav["bindus"].values())
        for planet, b in c["ashtakavarga"]["bhinnashtakavarga"].items():
            assert b["total"] == sum(b["bindus"].values())
            if planet in BAV:
                assert b["total"] == BAV[planet], planet


def test_utc_offset_overrides_timezone(client):
    a = client.post("/api/chart", json=birth("delhi_2000")).json()
    b = client.post("/api/chart", json=birth("delhi_2000", timezone=None, utc_offset=5.5)).json()
    assert pos(a, "Moon")["longitude"] == pos(b, "Moon")["longitude"]


def test_seconds_in_time_are_accepted(client):
    r = client.post("/api/chart", json=birth("delhi_2000", time="12:00:30"))
    assert r.status_code == 200


@pytest.mark.parametrize("bad", [
    {"date": "2000-13-45"}, {"time": "25:00"}, {"lat": 80}, {"lon": 200}, {"timezone": "Mars/Base"}, {"utc_offset": 20},
])
def test_bad_birth_details_are_refused(client, bad):
    r = client.post("/api/chart", json=birth("delhi_2000", **bad))
    assert r.status_code in (400, 422)
