"""The rest of the API: places, transits, Varshaphala, the PDF report, usage counts, pages and middleware."""
import pytest

from conftest import birth


def test_places_search(client):
    r = client.get("/api/places", params={"q": "delhi"})
    assert r.status_code == 200
    hits = r.json()
    hits = hits["places"] if isinstance(hits, dict) and "places" in hits else hits
    assert hits and "Delhi" in str(hits[0])
    assert client.get("/api/places", params={"q": "pani", "limit": 3}).status_code == 200
    assert client.get("/api/places", params={"q": "zzzzzzqqq"}).status_code == 200
    assert client.get("/api/places", params={"q": "a"}).status_code == 422


def test_nearest_town(client):
    r = client.get("/api/nearest", params={"lat": 28.61, "lon": 77.21})
    assert r.status_code == 200 and "Delhi" in r.text
    assert client.get("/api/nearest", params={"lat": 120, "lon": 0}).status_code == 422


@pytest.mark.parametrize("extra", [{}, {"natal_lagna": "Pisces", "natal_moon": "Scorpio"}, {"at": "2026-12-14T02:00:00Z"}])
def test_transits(client, extra):
    body = {"lat": 28.6139, "lon": 77.209, "timezone": "Asia/Kolkata", **extra}
    r = client.post("/api/transit", json=body)
    assert r.status_code == 200, r.text[:300]
    r2 = client.post("/api/transit", json={"lat": 28.6139, "lon": 77.209, "utc_offset": 5.5, **extra})
    assert r2.status_code == 200


@pytest.mark.parametrize("year", [1, 27, 60])
def test_varshaphala_year(client, year):
    r = client.post("/api/varsha", json={"date": "2000-01-01", "time": "12:00", "lat": 28.6139, "lon": 77.209,
                                         "utc_offset": 5.5, "year": year})
    assert r.status_code == 200, r.text[:300]
    assert r.json()


@pytest.mark.parametrize("lang,name", [("en", "Sample"), ("hi", "Sample"), ("en", "")])
def test_pdf_report(client, lang, name):
    r = client.post("/api/report", json=birth("delhi_2000", lang=lang, name=name))
    assert r.status_code == 200, r.text[:300]
    assert r.content[:5] == b"%PDF-"
    assert r.headers["content-type"] == "application/pdf"
    assert "Griha Lok - " in r.headers["content-disposition"]


def test_pdf_report_southern_and_western_charts(client):
    for n in ("sydney", "new_york"):
        r = client.post("/api/report", json=birth(n))
        assert r.status_code == 200 and r.content[:5] == b"%PDF-"


def test_usage_counter_counts_and_skips_tests(client):
    before = client.get("/api/stats").json()["total"]["charts"]
    client.post("/api/chart", json=birth("delhi_2000"))
    client.post("/api/chart", json=birth("delhi_2000"), headers={"x-gl-test": "1"})
    after = client.get("/api/stats").json()["total"]["charts"]
    assert after == before + 1
    page = client.get("/stats")
    assert page.status_code == 200 and "Birth chart usage" in page.text


@pytest.mark.parametrize("path", ["/", "/panchang", "/panchang-card", "/home-kundli", "/courses-tribute", "/home-courses"])
def test_pages_are_served(client, path):
    r = client.get(path)
    assert r.status_code == 200 and "<html" in r.text.lower()


def test_unknown_widget_timezone_and_dates(client):
    base = {"lat": 28.6, "lon": 77.2}
    assert client.get("/api/widget", params={**base, "timezone": "Nowhere/Land"}).status_code == 422
    assert client.get("/api/widget", params={**base, "timezone": "Asia/Kolkata", "date": "1700-01-01"}).status_code == 422


def test_cors_allows_the_website(client):
    r = client.options("/api/chart", headers={"Origin": "https://www.grihalok.com", "Access-Control-Request-Method": "POST"})
    assert r.headers.get("access-control-allow-origin") == "https://www.grihalok.com"


@pytest.mark.parametrize("node", ["true", "mean"])
def test_transit_aspects_to_natal_cusps(client, node):
    import aspects, swisseph as swe
    cusps = aspects.natal(swe.julday(2000, 1, 1, 6.5), 28.61, 77.21)["cusps"]
    body = {"lat": 28.6139, "lon": 77.209, "utc_offset": 5.5, "at": "2026-12-15T06:00:00Z", "natal_cusps": cusps, "node": node}
    r = client.post("/api/transit", json=body)
    assert r.status_code == 200, r.text[:300]
    rows = r.json()["aspects_to_natal_cusps"]
    assert [x["planet"] for x in rows] == aspects.ORDER and all(len(x["cusps"]) == 12 for x in rows)
    assert "aspects_to_natal_cusps" not in client.post("/api/transit", json={**body, "natal_cusps": None}).json()
    assert client.post("/api/transit", json={**body, "natal_cusps": cusps[:5]}).status_code == 422


def test_places_by_country_and_misspelling(client):
    """Typing a country lists its largest towns; a misspelt country or big town still finds it (15 Dec 2026)."""
    labels = lambda q, **k: [p["label"] for p in client.get("/api/places", params={"q": q, **k}).json()]
    for q in ("Bahrain", "baharain", "Bahrein"):
        got = labels(q, limit=5)
        assert got and all(l.endswith("Bahrain") for l in got) and any(l.startswith("Manama") for l in got)
    assert all(l.endswith("India") for l in labels("India", limit=5))          # before Indianapolis
    assert labels("Indi", limit=3)[0].startswith("Indi,")                      # a town of that name still comes first
    assert labels("Delhi", limit=1) == ["Delhi, NCT, India"]                    # towns are unchanged
    assert all(l.endswith("United Arab Emirates") for l in labels("UAE", limit=3))
    assert any(l.startswith("Bengaluru") for l in labels("bangalre"))
    assert labels("qwertyu") == []
    assert labels("Bahrain", **{}) and labels("manama, bahrain")[0].startswith("Manama")
