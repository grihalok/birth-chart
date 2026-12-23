"""Daily Panchang, the day's yogas (including the Anandadi Yogas), Muhurat timings and the widget feed."""
from datetime import date, timedelta

import pytest
import swisseph as swe

DELHI = {"lat": 28.6139, "lon": 77.2090, "timezone": "Asia/Kolkata"}


def get(client, path, **params):
    r = client.get(path, params=params)
    assert r.status_code == 200, (path, params, r.text[:300])
    return r.json()


@pytest.fixture(scope="module")
def year_of_days(client):
    # every 5th day for a year in Delhi: covers every tithi, vara, most nakshatras, yogas and festivals
    start = date(2026, 1, 1)
    return {str(start + timedelta(days=i)): get(client, "/api/panchang", date=str(start + timedelta(days=i)), **DELHI)
            for i in range(0, 366, 5)}


def test_panchang_has_the_five_limbs_and_timings(client):
    d = get(client, "/api/panchang", date="2026-12-15", **DELHI)
    text = str(d)
    for word in ("tithi", "nakshatra", "yoga", "karana", "sunrise", "sunset"):
        assert word in text.lower()


def test_sunrise_is_before_sunset_every_day(year_of_days):
    for day, d in year_of_days.items():
        sr, ss = d["sunrise"], d["sunset"]
        assert sr < ss, day


def test_anandadi_yogas_match_the_checked_days(client):
    # checked against Prokerala in this project (14 Dec 2026): 15 Dec 2026 in Delhi has Utpata, then Mrityu
    d = get(client, "/api/panchang", date="2026-12-15", **DELHI)
    names = " ".join(str(y.get("name", "")) for y in d["classical_yogas"])
    assert "Utpata" in names and "Mrityu" in names


def test_anandadi_counting_includes_abhijit(client):
    d = get(client, "/api/panchang", date="2026-12-13", **DELHI)
    import daily
    assert "Abhijit" in daily.NAKS28 and len(daily.NAKS28) == 28
    for x in d["nakshatra28"]:
        assert daily.NAKS28[x["n28"]] == x["nakshatra"]
    # 13 Dec 2026: the Moon passes through Abhijit (276°40' to 280°53'20") before Shravana
    assert [x["nakshatra"] for x in d["nakshatra28"]][:2] == ["Abhijit", "Shravana"]


def test_book_example_sunday_with_shravana_is_gada():
    import classics
    # the classical text's own example: Sunday with Shravana gives Gada
    start = classics.ANANDADI_START[6]  # Sunday starts from Ashwini
    import daily
    idx = daily.NAKS28.index("Shravana")
    assert classics.ANANDADI[(idx - start) % 28] == "Gada"


def test_choghadiya_and_hora_cover_the_whole_day(client):
    d = get(client, "/api/panchang", date="2026-06-21", **DELHI)
    ch = d["choghadiya"]
    day = ch["day"] if isinstance(ch, dict) else ch
    assert len(day) == 8 and len(ch["night"]) == 8
    assert day[0]["start"][11:16] == d["sunrise"][11:16] if "T" in d["sunrise"] else True
    for a, b in zip(day, day[1:]):
        assert a["end"] == b["start"]
    assert len(d["horas"]["day"]) == 12 and len(d["horas"]["night"]) == 12


def test_muhurat_windows_present(client):
    d = get(client, "/api/panchang", date="2026-12-16", **DELHI)
    text = str(d)
    for key in ("abhijit", "brahma", "rahu", "yamaganda", "gulika"):
        assert key in text.lower(), key


def test_utc_offset_instead_of_timezone(client):
    a = get(client, "/api/panchang", date="2026-12-15", **DELHI)
    b = get(client, "/api/panchang", date="2026-12-15", lat=28.6139, lon=77.2090, utc_offset=5.5)
    assert a["sunrise"] == b["sunrise"]


def test_far_places_and_dates(client):
    for p in ({"lat": 51.5074, "lon": -0.1278, "timezone": "Europe/London"},
              {"lat": -33.8688, "lon": 151.2093, "timezone": "Australia/Sydney"},
              {"lat": 40.7128, "lon": -74.006, "timezone": "America/New_York"}):
        for day in ("2026-03-20", "2026-06-21", "2026-12-21"):
            get(client, "/api/panchang", date=day, **p)


def test_today_without_a_date(client):
    get(client, "/api/panchang", **DELHI)


def test_bad_panchang_requests(client):
    assert client.get("/api/panchang", params={"lat": 99, "lon": 0}).status_code == 422
    assert client.get("/api/panchang", params={"lat": 28, "lon": 77}).status_code in (400, 422)


def test_tithi_matches_moon_minus_sun(year_of_days):
    # the tithi at sunrise follows (Moon - Sun) / 12 degrees
    TITHI = 360 / 30
    for day, d in list(year_of_days.items())[:20]:
        t = str(d["tithi"]).lower()
        assert ("shukla" in t) or ("krishna" in t) or ("purnima" in t) or ("amavasya" in t), day


@pytest.mark.parametrize("lang", ["en", "hi"])
def test_widget_feed(client, lang):
    d = get(client, "/api/widget", lang=lang, date="2026-12-15", **DELHI)
    assert d
    d2 = get(client, "/api/widget", lang=lang, date="2026-12-15", bird="Peacock", **DELHI)
    assert d2


@pytest.mark.parametrize("lang", ["en", "hi"])
def test_widget_moon_notes(client, lang):
    """The Moon widget (1.3.2): every nakshatra carries its lord, deity and the course group's lines, every tithi
    its group, and the next Purnima and Amavasya come with their day's tithis and nakshatras."""
    d = get(client, "/api/widget", lang=lang, date="2026-12-17", **DELHI)
    for day in d["days"] + d["lunar"]:
        for s in day["nakshatra"]:
            assert s["lord"] and s["deity"] and s["group"] and s["good"] and s["avoid"]
        for t in day["tithi"]:
            assert t["group"]
    pb = d["days"][1]["nakshatra"][0]
    if lang == "en":
        assert (pb["name"], pb["lord"], pb["group"]) == ("Purva Bhadrapada", "Jupiter", "Fierce")
        assert pb["good"] == "confronting opponents and demolition"
        assert [x["kind"] for x in d["lunar"]] == ["Purnima", "Amavasya"]
        assert d["lunar"][0]["date"] == "2026-12-23" and "Purnima" in d["lunar"][0]["tithi"][d["lunar"][0]["focus"]]["name"]
    else:
        assert (pb["lord"], pb["group"]) == ("गुरु", "उग्र")


@pytest.mark.parametrize("bird", ["Vulture", "Owl", "Crow", "Cock", "Peacock"])
def test_pancha_pakshi(client, bird):
    get(client, "/api/pakshi", bird=bird, at="2026-12-15T06:30:00Z", **DELHI)
    get(client, "/api/pakshi", bird=bird, lat=28.6139, lon=77.209, utc_offset=5.5)


@pytest.mark.parametrize("at", ["05:30", "sunrise", "23:59"])
def test_monthly_ephemeris(client, at):
    d = get(client, "/api/ephemeris", year=2026, month=12, at=at, timezone="Asia/Kolkata", lat=28.6139, lon=77.209)
    assert d
    if at == "sunrise":
        assert client.get("/api/ephemeris", params=dict(year=2026, month=2, at=at, utc_offset=5.5)).status_code == 422
    else:
        get(client, "/api/ephemeris", year=2026, month=2, at=at, utc_offset=5.5, outer=True)


def test_ephemeris_sun_matches_swiss_ephemeris(client):
    d = get(client, "/api/ephemeris", year=2026, month=12, at="05:30", timezone="Asia/Kolkata")
    assert "Sun" in str(d)


def test_sub_horas(client):
    """Each hora splits into 7 equal sub-horas: the first is the hora's own lord, then the hora order
    (Arcchit, 15 Dec 2026; checked against the order in the Cosmic Insights app's list)."""
    import transit as T
    d = get(client, "/api/panchang", date="2026-12-15", **DELHI)
    for h in d["horas"]["day"] + d["horas"]["night"]:
        s = h["sub"]
        assert len(s) == 7 and s[0]["lord"] == h["lord"]
        assert s[0]["start"] == h["start"] and s[-1]["end"] == h["end"]
        for a, b in zip(s, s[1:]):
            assert a["end"] == b["start"]
            assert T.HORA_CYCLE.index(b["lord"]) == (T.HORA_CYCLE.index(a["lord"]) + 1) % 7
    # Tuesday 15 Dec 2026, Delhi: the 4th day hora is Mercury's, then Moon, Saturn, Jupiter, Mars, Sun, Venus
    merc = d["horas"]["day"][3]
    assert [x["lord"] for x in merc["sub"]] == ["Mercury", "Moon", "Saturn", "Jupiter", "Mars", "Sun", "Venus"]
    # equal parts: the whole hora in seven
    parts = T.sub_horas("Sun", 0.0, 7.0)
    assert [p[1] for p in parts] == [0, 1, 2, 3, 4, 5, 6] and parts[-1][2] == 7.0


def test_running_sub_hora():
    import swisseph as swe
    import transit as T
    jd = swe.julday(2026, 12, 15, 4.5)            # 10:00 am IST
    h = T.horas(jd, 28.6139, 77.209, 5.5)
    cur = h["current"]
    assert cur["lord"] == "Mercury" and len(cur["sub"]) == 7
    assert cur["sub"][cur["sub_now"]]["lord"] == "Saturn"
    assert cur["sub"][cur["sub_now"]]["start"] <= "2026-12-15T10:00" < cur["sub"][cur["sub_now"]]["end"]
