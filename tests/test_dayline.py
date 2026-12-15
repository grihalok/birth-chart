"""The Day's message (Arcchit, 16 Dec 2026): opening line, the rest of the card's body, the gold punchline."""
import sys, os
sys.path[:0] = [os.path.join(os.path.dirname(__file__), "..", "engine")]
import daily, highlight, dayline

DEL = (28.6139, 77.2090, 5.5)


def msg(date, lat=DEL[0], lon=DEL[1], tz=DEL[2]):
    d = daily.daily(date, lat, lon, tz)
    return dayline.day_line(d, highlight.highlight(date, lat, lon, tz, d))


def test_pattern_and_punchline():
    m = msg("2026-12-18")
    assert m["line"].startswith("Today is Venus's day and Navami's courage: tackle what stands in your way and ")
    assert "Until 12:17 pm, hold off on new beginnings" in m["line"]
    assert m["punchline"] == "Time has a quality. Choose your moment."


def test_every_weekday_and_tithi_reads_cleanly():
    for n in range(1, 31):
        m = msg(f"2027-01-{n:02d}")["line"]
        assert m.startswith("Today is ") and "'s day and " in m and m.endswith(".")
        assert " ,"not in m and ", and" not in m and "—" not in m and "free" not in m.lower()
        head = m.split(". ")[0]
        own, rest = head.split(": ", 1)[1].split(" and ", 1)
        assert own.split()[0][:5].lower() not in rest.split(" for ")[-1].lower().split()[:1]   # no echo of the Tithi's action


def test_times_are_local():
    assert "12:19 pm" in msg("2026-12-18", 19.076, 72.8777)["line"]       # Mumbai


def test_unknown_tithi_falls_back():
    assert dayline._tithi("Something") == "Pratipada"


def test_api_carries_the_message():
    from fastapi.testclient import TestClient
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
    os.environ["GL_TEST"] = "1"
    import api
    h = TestClient(api.app).get("/api/panchang", params=dict(lat=28.6139, lon=77.209, timezone="Asia/Kolkata", date="2026-12-19")).json()["highlight"]
    assert h["line"].startswith("Today is Saturn's day and Dashami's duty") and h["punchline"]
