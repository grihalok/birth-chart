"""Your Day (22 Dec 2026): the day read for the user's own chart. Sample charts only."""
from datetime import datetime

import pytest

import yourday

SAMPLE = {"date": "2000-01-01", "time": "12:00", "utc_offset": 5.5, "lat": 28.6139, "lon": 77.209}
AARAV = {"date": "1994-08-14", "time": "06:45", "utc_offset": 5.5, "lat": 28.6139, "lon": 77.209}
DIYA = {"date": "1996-08-19", "time": "19:10", "utc_offset": 5.5, "lat": 26.9124, "lon": 75.7873}
DELHI = (28.6139, 77.209, 5.5)


@pytest.fixture(scope="module")
def sample_day():
    return yourday.your_day(SAMPLE, "2026-12-22", *DELHI)


def test_sample_natal(sample_day):
    n = sample_day["natal"]
    assert (n["moon_sign"], n["nakshatra"], n["lagna"], n["bird"]) == ("Libra", "Swati", "Pisces", "Crow")


def test_chandrashtama_overrides(sample_day):
    """Moon in Taurus, 8th from a Libra Moon: the headline is 'go gently' (Arcchit, 22 Dec)."""
    assert sample_day["verdict"] == "gently"
    assert sample_day["headline"] == "A day to go gently" and sample_day["headline_hi"] == "आज संभलकर चलें"
    assert sample_day["chandra"][0]["house"] == 8
    assert sample_day["chandrashtama"] == {"start": "2026-12-21T18:36", "end": "2026-12-23T18:26"}
    assert "6:26 pm tomorrow" in sample_day["why"] and "कल 6:26 अपराह्न" in sample_day["why_hi"]


def test_taras_classical(sample_day):
    t = sample_day["tara"]
    assert [(x["nakshatra"], x["tara"], x["nature"]) for x in t] == [
        ("Krittika", "Naidhana", "unfavourable"), ("Rohini", "Mitra", "favourable")]
    assert t[1]["start"] == "2026-12-22T10:45"


def test_dasha(sample_day):
    d = sample_day["dasha"]
    assert (d["mahadasha"], d["antardasha"], d["pratyantar"]) == ("Saturn", "Ketu", "Saturn")
    assert d["antar_end"] == "2027-04-01" and d["pratyantar_end"] == "2027-02-03"
    whats = [c["what"] for c in sample_day["coming"]]
    assert whats == ["Chandrashtama ends", "Pratyantar: Mercury begins", "Antardasha: Venus begins"]


def test_bird_yamas(sample_day):
    acts = [y["activity"] for y in sample_day["bird"]["yamas"]]
    assert acts == ["Ruling", "Sleeping", "Dying", "Eating", "Walking"]
    assert sample_day["bird"]["yamas"][0]["start"] == sample_day["sunrise"]


def test_best_hour(sample_day):
    """Mitra Tara, Crow eating, clear of Gulika (to 1:35) and the tithi's opening ghatis (from 2:24)."""
    b = sample_day["best"]
    assert (b["start"], b["end"], b["minutes"]) == ("2026-12-22T13:35", "2026-12-22T14:24", 49)
    assert b["why"][:2] == ["Mitra Tara", "your bird eating"]
    assert "the day at its strongest" in b["why"]


def test_best_hour_rules(sample_day):
    """Every minute of the best hour keeps all three rules."""
    b = sample_day["best"]
    a, z = b["start"], b["end"]
    for y in sample_day["bird"]["yamas"]:
        if y["start"] < z and a < y["end"]:
            assert y["activity"] not in ("Dying", "Sleeping")
    for t in sample_day["tara"]:
        if t["start"] < z and a < t["end"]:
            assert t["nature"] == "favourable"
    for k in sample_day["keep_clear"]:
        assert not (k["start"] < z and a < k["end"])


@pytest.mark.parametrize("birth,day", [(AARAV, "2026-12-22"), (DIYA, "2026-12-22"), (SAMPLE, "2026-12-25"),
                                       (SAMPLE, "2027-01-15"), (AARAV, "2027-03-03")])
def test_other_days(birth, day):
    r = yourday.your_day(birth, day, *DELHI)
    assert r["verdict"] in yourday.HEAD
    assert r["headline"] == yourday.HEAD[r["verdict"]][0]
    assert r["why"] and r["why_hi"]
    if r["chandrashtama"] is None:
        assert all(m["house"] != 8 for m in r["chandra"])
        assert "Tara" in r["why"]
    if r["best"]:
        assert r["best"]["minutes"] >= yourday.MIN_BEST


def test_verdict_table():
    v = yourday.verdict
    assert v(True, "favourable", "favourable") == "gently"
    assert v(False, "favourable", "favourable") == "good"
    assert v(False, "favourable", "mixed") == "good"
    assert v(False, "mixed", "favourable") == "good"
    assert v(False, "favourable", "unfavourable") == "mixed"
    assert v(False, "unfavourable", "favourable") == "mixed"
    assert v(False, "unfavourable", "mixed") == "quiet"
    assert v(False, "mixed", "unfavourable") == "quiet"
    assert v(False, "unfavourable", "unfavourable") == "quiet"
    assert v(False, "mixed", "mixed") == "ordinary"


def test_chandra_houses():
    """Arcchit, 22 Dec 2026: 2, 5, 9, 11 good; 1, 3, 4, 10, 12 mixed; 6, 7 and 8 bad."""
    assert [yourday.chandra_nature(h) for h in range(1, 13)] == [
        "mixed", "favourable", "mixed", "mixed", "favourable", "unfavourable",
        "unfavourable", "unfavourable", "favourable", "mixed", "favourable", "mixed"]
    assert yourday.house(6, 1) == 8 and yourday.house(0, 0) == 1 and yourday.house(11, 0) == 2


def test_tara_counting():
    t = yourday.tara_of(14, "Swati")                          # own nakshatra: Janma
    assert (t["tara"], t["nature"], t["count"]) == ("Janma", "mixed", 1)
    assert yourday.tara_of(14, "Shatabhisha")["count"] == 10
    assert yourday.tara_of(14, "Chitra")["tara"] == "Parama Mitra"


def test_moon_segments_change():
    """Over the 23 Dec ingress the Moon's segments split at 6:26 pm."""
    s = yourday.moon_segments(datetime(2026, 12, 23, 12), datetime(2026, 12, 23, 22), 5.5)
    assert [x[0] for x in s] == [1, 2] and s[0][2] == datetime(2026, 12, 23, 18, 26)


def test_no_best_hour():
    """A day where the bird and Tara never meet: no best hour."""
    taras = [{"start": "2026-12-22T07:00", "end": "2026-12-22T18:00", "nature": "unfavourable", "tara": "Vipat"}]
    yamas = [{"start": "2026-12-22T07:00", "end": "2026-12-22T18:00", "activity": "Ruling"}]
    sr, ss = datetime(2026, 12, 22, 7), datetime(2026, 12, 22, 18)
    assert yourday.best_hour(sr, ss, taras, yamas, [], [], None) is None


def test_best_hour_ranking():
    """A window and the bird ruling win over a longer plain stretch; short runs are dropped."""
    sr, ss = datetime(2026, 12, 22, 7), datetime(2026, 12, 22, 17)
    taras = [{"start": "2026-12-22T07:00", "end": "2026-12-22T17:00", "nature": "favourable", "tara": "Sampat"}]
    yamas = [{"start": "2026-12-22T07:00", "end": "2026-12-22T09:00", "activity": "Walking"},
             {"start": "2026-12-22T09:00", "end": "2026-12-22T10:00", "activity": "Ruling"},
             {"start": "2026-12-22T10:00", "end": "2026-12-22T17:00", "activity": "Sleeping"}]
    kc = [{"start": "2026-12-22T08:50", "end": "2026-12-22T09:00"}]
    wins = [{"start": "2026-12-22T09:15", "end": "2026-12-22T09:45", "why": "Amrit Choghadiya", "why_hi": "अमृत चौघड़िया"}]
    b = yourday.best_hour(sr, ss, taras, yamas, kc, wins, None)
    assert (b["start"], b["end"]) == ("2026-12-22T09:00", "2026-12-22T10:00")
    assert "Amrit Choghadiya" in b["why"] and "अमृत चौघड़िया" in b["why_hi"]


def test_ordinals():
    assert [yourday._ord(n) for n in (1, 2, 3, 4, 11, 12, 13, 21)] == ["st", "nd", "rd", "th", "th", "th", "th", "st"]


def test_when_words():
    from datetime import date
    d = date(2026, 12, 22)
    assert yourday._when(datetime(2026, 12, 22, 9, 5), d)[0] == "9:05 am"
    assert yourday._when(datetime(2026, 12, 23, 18, 26), d)[0] == "6:26 pm tomorrow"
    assert yourday._when(datetime(2026, 12, 21, 18, 36), d)[0] == "6:36 pm yesterday"
    assert yourday._when(datetime(2026, 12, 25, 0, 30), d)[0] == "12:30 am on 25 Dec"


def test_api_yourday(client):
    body = {**SAMPLE, "day": "2026-12-22", "place_lat": 28.6139, "place_lon": 77.209, "timezone": "Asia/Kolkata"}
    r = client.post("/api/yourday", json=body)
    assert r.status_code == 200, r.text[:300]
    assert r.json()["verdict"] == "gently"
    b2 = {**body, "timezone": None, "place_utc_offset": 5.5}
    assert client.post("/api/yourday", json=b2).status_code == 200
    assert client.post("/api/yourday", json={**body, "day": None}).status_code == 200
    b3 = {**body, "utc_offset": None, "birth_timezone": "Asia/Kolkata"}
    assert client.post("/api/yourday", json=b3).json()["verdict"] == "gently"
    assert client.post("/api/yourday", json={**b3, "birth_timezone": "Bad/Zone"}).status_code == 422


@pytest.mark.parametrize("bad", [{"timezone": "Nowhere/City"}, {"timezone": None}, {"day": "2026-13-40"},
                                 {"date": "1700-01-01"}, {"time": "25:99"}, {"lat": 95}])
def test_api_yourday_errors(client, bad):
    body = {**SAMPLE, "day": "2026-12-22", "place_lat": 28.6139, "place_lon": 77.209, "timezone": "Asia/Kolkata", **bad}
    assert client.post("/api/yourday", json=body).status_code == 422


def test_compact_and_widget_feed(client):
    r = yourday.your_day(SAMPLE, "2026-12-22", *DELHI)
    c = yourday.compact(r, "2026-12-23T07:14")
    assert c["brief"] == "Chandrashtama to 6:26 pm tomorrow" and c["brief_hi"] == "चंद्राष्टम कल 6:26 अपराह्न तक"
    assert c["best"] == {"start": "2026-12-22T13:35", "end": "2026-12-22T14:24"} and c["bird"] == "Crow"
    assert [(x["tara"], x["nature"]) for x in c["taras"]] == [("Naidhana", "unfavourable"), ("Mitra", "favourable")]
    assert c["taras"][1]["tara_hi"] == "मित्र" and c["moons"][0]["house"] == 8 and c["dasha"] == {"maha": "Saturn", "antar": "Ketu"}
    c2 = yourday.compact(yourday.your_day(SAMPLE, "2026-12-25", *DELHI))
    assert c2["brief"] == "9th Moon · Sampat Tara" and c2["brief_hi"] == "9वाँ चंद्र · सम्पत तारा"
    me = "2000-01-01|12:00|5.5|28.6139|77.209"
    q = {"lat": 28.6139, "lon": 77.209, "timezone": "Asia/Kolkata", "date": "2026-12-22"}
    w = client.get("/api/widget", params={**q, "me": me}).json()
    assert [y["date"] for y in w["yourday"]] == ["2026-12-22", "2026-12-23"]
    assert w["yourday"][0]["verdict"] == "gently" and w["pakshi"]["bird"] == "Crow"
    w2 = client.get("/api/widget", params={**q, "me": me, "bird": "Owl", "lang": "hi"}).json()
    assert w2["pakshi"]["bird"] == "उल्लू" or w2["pakshi"]["bird"] == "Owl"
    assert "yourday" not in client.get("/api/widget", params=q).json()
    w3 = client.get("/api/widget", params={**q, "me": "2000-01-01|12:00|Asia/Kolkata|28.6139|77.209"}).json()
    assert w3["yourday"][0]["verdict"] == "gently"
    for bad in ("2000-01-01|12:00|5.5|28.6", "2000-13-01|12:00|5.5|28.6|77.2", "1700-01-01|12:00|5.5|28.6|77.2",
                "2000-01-01|12:00|20|28.6|77.2", "2000-01-01|25:00|5.5|28.6|77.2", "2000-01-01|12:00|Nowhere/Zone|28.6|77.2"):
        assert client.get("/api/widget", params={**q, "me": bad}).status_code == 422
