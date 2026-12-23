"""The API's guards against bad requests, and its fallbacks (Step 3, 24 Dec 2026): unknown time zones, dates out of
range, a missing time zone, unreadable dates and times, the move from the old host, the nearest town for a phone
far from any city, and a Day's Highlight that cannot be worked out."""
import pytest
import api
from conftest import birth

DELHI = dict(lat=28.6139, lon=77.209)


def says(r, code, text):
    assert r.status_code == code, (r.status_code, r.text[:200])
    assert text in r.text, r.text[:200]


def test_chart_refuses_bad_details(client):
    says(client.post("/api/chart", json=birth("delhi_2000", timezone="Mars/Olympus")), 422, "Unknown timezone")
    says(client.post("/api/chart", json=birth("delhi_2000", timezone=None)), 422, "timezone or UTC offset")
    says(client.post("/api/chart", json=birth("delhi_2000", date="1750-01-01")), 422, "1800 to 2399")
    says(client.post("/api/chart", json=birth("delhi_2000", date="2000-02-30")), 422, "check the date")


def test_panchang_refuses_bad_details_and_takes_today(client):
    q = "/api/panchang?lat=28.6139&lon=77.209"
    says(client.get(q + "&timezone=Mars/Olympus"), 422, "Unknown timezone")
    says(client.get(q), 422, "timezone or UTC offset")
    says(client.get(q + "&timezone=Asia/Kolkata&date=2026-13-40"), 422, "check the date")
    says(client.get(q + "&timezone=Asia/Kolkata&date=1700-01-01"), 422, "1800 to 2397")
    assert client.get(q + "&utc_offset=5.5").status_code == 200           # today, by a UTC offset alone
    assert client.get(q + "&timezone=Asia/Kolkata").status_code == 200    # today, in the place's time zone


def test_transit_refuses_bad_times(client):
    body = dict(DELHI, timezone="Asia/Kolkata")
    says(client.post("/api/transit", json=dict(body, at="not a time")), 422, "check the date and time")
    says(client.post("/api/transit", json=dict(body, at="1700-01-01T00:00:00Z")), 422, "1800 to 2397")
    r = client.post("/api/transit", json=dict(body, timezone="Mars/Olympus", at="2026-12-23T04:30:00Z"))
    assert r.status_code == 200                                         # an unknown zone falls back to UTC


def test_pakshi_and_ephemeris_refuse_bad_details(client):
    p = "/api/pakshi?bird=Peacock&lat=28.6139&lon=77.209"
    says(client.get(p + "&timezone=Mars/Olympus"), 422, "Unknown timezone")
    says(client.get(p), 422, "timezone or UTC offset")
    says(client.get(p + "&timezone=Asia/Kolkata&at=yesterday"), 422, "check the date and time")
    says(client.get(p + "&timezone=Asia/Kolkata&at=1700-01-01T06:00"), 422, "1800 to 2396")
    assert client.get(p + "&utc_offset=5.5&at=2026-12-23T10:00").status_code == 200
    e = "/api/ephemeris?year=2026&month=12"
    says(client.get(e + "&timezone=Mars/Olympus"), 422, "Unknown timezone")
    says(client.get(e), 422, "timezone or UTC offset")


def test_your_day_refuses_an_unknown_zone(client):
    r = client.post("/api/yourday", json={"date": "2000-01-01", "time": "12:00", "lat": 28.6139, "lon": 77.209, "timezone": "Mars/Olympus",
                                          "place_lat": 28.6139, "place_lon": 77.209})
    assert r.status_code == 422


def test_old_host_moves_to_the_new_one(client):
    r = client.get("/panchang?date=2027-01-15", headers={"host": "charts.grihalok.com"}, follow_redirects=False)
    assert r.status_code == 301 and r.headers["location"] == "https://navgraha.grihalok.com/panchang?date=2027-01-15"
    r = client.get("/", headers={"host": "charts.grihalok.com"}, follow_redirects=False)
    assert r.headers["location"] == "https://navgraha.grihalok.com/"
    assert client.get("/api/places?q=delhi", headers={"host": "charts.grihalok.com"}).status_code == 200    # the API stays


def test_nearest_town_far_from_a_big_city(client):
    # the Thar desert, far from any city of 500,000: the nearest town of 50,000 or more within 25 km, else the nearest
    for lat, lon in ((26.9157, 70.9083), (25.0, 70.0)):
        r = client.get(f"/api/nearest?lat={lat}&lon={lon}")
        assert r.status_code == 200 and r.json()["name"]


def test_day_highlight_that_cannot_be_worked_out_is_left_out(client, monkeypatch):
    import highlight
    def broken(*a, **k):
        raise RuntimeError("no highlight today")
    monkeypatch.setattr(highlight, "highlight", broken)
    r = client.get("/api/panchang?lat=28.6139&lon=77.209&timezone=Asia/Kolkata&date=2026-12-26")
    assert r.status_code == 200 and r.json()["highlight"] is None
    r = client.post("/api/yourday", json={"date": "2000-01-01", "time": "12:00", "lat": 28.6139, "lon": 77.209, "timezone": "Asia/Kolkata",
                                          "place_lat": 28.6139, "place_lon": 77.209, "day": "2026-12-26"})
    assert r.status_code in (200, 422)


def test_logo_fetched_once_and_bundled_copy_otherwise(monkeypatch):
    import urllib.request
    class Fake:
        def __init__(self, data): self.data = data
        def __enter__(self): return self
        def __exit__(self, *a): return False
        def read(self): return self.data
    monkeypatch.setitem(api._LOGO, "tried", False); monkeypatch.setitem(api._LOGO, "png", None)
    monkeypatch.setattr(urllib.request, "urlopen", lambda *a, **k: Fake(b"\x89PNG\r\n\x1a\n" + b"0" * 10))
    assert api._logo().startswith(b"\x89PNG")
    monkeypatch.setitem(api._LOGO, "tried", False); monkeypatch.setitem(api._LOGO, "png", None)
    def down(*a, **k):
        raise OSError("no network")
    monkeypatch.setattr(urllib.request, "urlopen", down)
    assert api._logo() is None                                           # the bundled copy is used instead
