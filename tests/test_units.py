"""Unit checks for single modules: the command-line calculator, Nadiamsa (D150) and Nadi progression."""
import json, os, subprocess, sys
from datetime import datetime

import pytest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def test_chart_command_line_saves_json_and_prints_summary(tmp_path):
    # the working rule: positions come from running chart.py, never from memory
    script = os.path.join(ROOT, "engine", "chart.py")
    for extra in ([], ["--jhora", "--mean-node", "--true-obliquity"]):
        r = subprocess.run([sys.executable, script, "Sample Chart", "2000-01-01", "12:00", "5.5", "28.6139", "77.2090", *extra],
                           cwd=tmp_path, capture_output=True, text=True, timeout=120)
        assert r.returncode == 0, r.stderr[-800:]
        assert "Ayanamsa Lahiri" in r.stdout and "Saved" in r.stdout
    saved = sorted(os.listdir(tmp_path / "charts"))
    assert saved == ["Sample_Chart_chart.json", "Sample_Chart_jhora_chart.json"]
    c = json.load(open(tmp_path / "charts" / "Sample_Chart_chart.json"))
    assert c["settings"]["node"] == "True"


def test_summary_lists_every_body():
    import chart
    c = chart.compute("Sample", "2000-01-01", "12:00", 5.5, 28.6139, 77.209)
    s = chart.summary(c)
    for body in ("Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"):
        assert body in s


# Deva Keralam's own worked examples (Santhanam's notes), the reference for Nadiamsa
NADIAMSA_EXAMPLES = [
    (0 * 30 + 2.8 + .01, 15), (1 * 30 + 27.0 + .01, 15), (2 * 30 + 17.8 + .01, 15),
    (0 * 30 + 10 + 52 / 60, 55), (1 * 30 + 10 + 52 / 60, 96), (2 * 30 + 10 + 52 / 60, 130),
    (3 * 30 + 26.4 + .01, 133), (11 * 30 + 11.4 + .01, 133), (1 * 30 + 29.8 + .01, 1),
    (2 * 30 + 0.01, 76), (1 * 30 + 0.01, 150),
]


# Nadiamsa (D150) lives in Arcchit's private research (grihalok/griha-lok-research, downloaded into research/)
nadiamsa_ready = pytest.mark.skipif(not os.path.exists(os.path.join(ROOT, "research", "nadiamsa.py")), reason="private research not downloaded")


@nadiamsa_ready
@pytest.mark.parametrize("lon,want", NADIAMSA_EXAMPLES)
def test_nadiamsa_deva_keralam_examples(lon, want):
    import nadiamsa
    assert nadiamsa.nadiamsa(lon)["number"] == want


@nadiamsa_ready
def test_nadiamsa_halves_kalas_and_spans():
    import nadiamsa
    assert nadiamsa.nadiamsa(7 * 30 + 14.2 + .01)["half"] == 1
    assert nadiamsa.nadiamsa(2 * 30 + 16.4 + .01)["kala"] == "Vipra"
    assert nadiamsa.span_of(1, "movable").startswith("0")
    assert nadiamsa.span_of(1, "fixed") != nadiamsa.span_of(1, "movable")
    assert nadiamsa.span_of(10, "dual") and nadiamsa.span_of(100, "dual")


@nadiamsa_ready
def test_nadiamsa_module_self_check_runs():
    r = subprocess.run([sys.executable, os.path.join(ROOT, "research", "nadiamsa.py")], capture_output=True, text=True, timeout=60)
    assert r.returncode == 0 and "all Deva Keralam examples pass" in r.stdout


def test_nadi_progression_position_at():
    import chart, nadi
    c = chart.compute("Sample", "2000-01-01", "12:00", 5.5, 28.6139, 77.209)
    for name, g in c["nadi_progression"]["grahas"].items():
        p = nadi.position_at(g, datetime(2026, 12, 14, 12, 0))
        assert 0 <= p["major"][1] <= 30 and 0 <= p["sub"][1] <= 30, name


def test_report_logo_is_a_png():
    import base64, report_logo
    assert base64.b64decode(report_logo.LOGO_PNG_B64)[:8] == b"\x89PNG\r\n\x1a\n"


def test_report_rashi_chart_shows_karakas_and_all_arudha_padas(charts):
    """PDF Rashi chart: each chara karaka beside its graha and all twelve Arudha padas (AL, UL, A2 to A11)."""
    import re
    import report
    for name in ("delhi_2000", "mumbai_night", "sydney"):
        svg = report.rashi_svg(charts[name])
        words = re.findall(r">([A-Za-z0-9]+)</t", svg)
        for k in ("AK", "AmK", "BK", "MK", "PK", "GK", "DK", "AL", "UL"):
            assert words.count(k) == 1, (name, k)
        for n in range(2, 12):
            assert words.count(f"A{n}") == 1, (name, n)
    kar, pads = report.jai_marks(charts["delhi_2000"])
    assert sorted(kar.values()) == sorted(["AK", "AmK", "BK", "MK", "PK", "GK", "DK"])
    assert sum(len(v) for v in pads.values()) == 12
    for s, t in pads.items():                               # AL and UL come after the grey padas in a house
        keys = [p["key"] for p in t]
        assert keys == sorted(keys)
    assert report.pad_box([], 2, (1, 2, 3, 4)) == (1, 2, 3, 4) and report.pad_tags([], 2) == ""


def test_arudha_padas_follow_the_course_rule_with_no_exceptions():
    """Paramahamsa Yogananda's twelve padas as worked in The Jaimini Code (Leo lagna).
    P8 (lord in own house) stays Pisces and P10 (lord 7th) stays Taurus: no exceptions."""
    import sys, os
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "engine"))
    from chart import arudha, SIGNS
    S = {n: i for i, n in enumerate(SIGNS)}
    cases = [("Leo", "Sagittarius", "Aries"), ("Virgo", "Sagittarius", "Pisces"), ("Libra", "Scorpio", "Sagittarius"),
             ("Scorpio", "Pisces", "Cancer"), ("Sagittarius", "Pisces", "Gemini"), ("Capricorn", "Virgo", "Taurus"),
             ("Aquarius", "Virgo", "Aries"), ("Pisces", "Pisces", "Pisces"), ("Aries", "Pisces", "Aquarius"),
             ("Taurus", "Scorpio", "Taurus"), ("Gemini", "Sagittarius", "Gemini"), ("Cancer", "Leo", "Virgo")]
    for house, lord, want in cases:
        assert SIGNS[arudha(S[house], S[lord])] == want, house
