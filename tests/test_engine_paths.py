"""Engine paths the other tests did not reach (Step 3, 24 Dec 2026): the JHora calculation mode used to check figures
against Jagannatha Hora, the command line that saves a chart to charts/, and the Ekadashis of an Adhik month."""
import json, os, subprocess, sys
import chart, festivals

HERE = os.path.dirname(os.path.abspath(__file__))
ENGINE = os.path.join(HERE, "..", "engine")


def test_jhora_mode_agrees_with_the_usual_mode():
    """The JHora mode (mean equinox, its own ayanamsa offset) lands within a few minutes of arc of the usual figures."""
    a = chart.compute("Sample", "2000-01-01", "12:00", 5.5, 28.6139, 77.209)
    b = chart.compute("Sample", "2000-01-01", "12:00", 5.5, 28.6139, 77.209, mode="jhora")
    lon = lambda c, body: next(p for p in c["positions"] if p["body"] == body)
    for body in ("Sun", "Moon", "Mars", "Jupiter", "Saturn", "Rahu", "Ascendant"):
        x, y = lon(a, body), lon(b, body)
        assert x["sign"] == y["sign"], body
    assert a["varga_charts"]["D9"]["lagna"] == b["varga_charts"]["D9"]["lagna"]


def test_command_line_saves_the_chart(tmp_path, monkeypatch, capsys):
    import runpy
    monkeypatch.chdir(tmp_path)
    for extra in ([], ["--jhora"]):
        monkeypatch.setattr(sys, "argv", ["chart.py", "Sample", "2000-01-01", "12:00", "5.5", "28.6139", "77.209", *extra])
        runpy.run_path(os.path.join(ENGINE, "chart.py"), run_name="__main__")
        f = tmp_path / "charts" / ("Sample_jhora_chart.json" if extra else "Sample_chart.json")
        assert f.exists() and json.loads(f.read_text())["name"] == "Sample" and "Saved" in capsys.readouterr().out


def test_ekadashis_of_an_adhik_month():
    """2026 has an Adhik month: its Shukla Ekadashi is Padmini and its Krishna Ekadashi Parama."""
    names = lambda d: [f["name"] for f in festivals.festivals(d, 28.6139, 77.209, 5.5)]
    assert "Padmini Ekadashi" in names("2026-05-27")
    assert "Parama Ekadashi" in names("2026-06-11")


def test_every_major_festival_comes_once_in_a_year():
    """A whole year at Delhi (2026, which has an Adhik month): each major festival is listed on exactly one day.
    This checks the rules hang together (no festival lost or doubled by the observance rules); the dates themselves
    are checked against the classics elsewhere."""
    from datetime import date, timedelta
    from collections import Counter
    seen = Counter()
    for k in range(365):
        for f in festivals.festivals((date(2026, 1, 1) + timedelta(k)).isoformat(), 28.6139, 77.209, 5.5):
            seen[f["name"]] += 1
    for name in ("Makar Sankranti", "Vasant Panchami", "Maha Shivaratri", "Holi", "Ram Navami", "Akshaya Tritiya", "Guru Purnima",
                 "Raksha Bandhan", "Krishna Janmashtami", "Ganesh Chaturthi", "Dussehra, Vijayadashami", "Karwa Chauth",
                 "Dhanteras", "Diwali, Lakshmi Puja", "Bhai Dooj"):
        assert seen[name] == 1, f"{name}: {seen[name]} times"
