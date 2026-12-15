"""Western aspects (KP pages): the rules matched to KP Star One. Invented sample births only."""
from datetime import datetime, timezone

import pytest
import swisseph as swe

import aspects as A
import chart

JD = swe.julday(2000, 1, 1, 6.5)          # 12:00 IST, 1 Jan 2000
LAT, LON = 28.61, 77.21                  # New Delhi


@pytest.mark.parametrize("sep,name", [
    (0, "Conjunction"), (11, "Conjunction"), (11.01, ""), (28, "Semi-sextile"), (32, "Semi-sextile"),
    (34.5, "Semi-quintile"), (38, "Semi-quintile"), (52, "Degrees 54"), (56, "Degrees 54"),
    (56.01, "Sextile"), (66, "Sextile"), (66.01, ""), (84, "Square"), (96, "Square"), (106, "Tredecile"),
    (110, "Tredecile"), (114, "Trine"), (126, "Trine"), (126.2, "Degrees 126"), (126.51, ""),
    (132, "Sesquiquadrate"), (138, "Sesquiquadrate"), (147, "Quincunx"), (153, "Quincunx"),
    (160, "Degree 162"), (164, "Degree 162"), (172, "Opposition"), (180, "Opposition"), (45, ""), (72, ""),
])
def test_aspect_names_and_orbs(sep, name):
    assert A.aspect(sep) == name


def test_cusp_only_aspects_are_not_read_between_planets():
    assert A.aspect(54) == "Degrees 54" and A.aspect(54, cusp=False) == "Sextile"
    assert A.aspect(126.2, cusp=False) == "" and A.aspect(126, cusp=False) == "Trine"
    assert A.aspect(53, cusp=False) == "" and A.aspect(126.4, cusp=False) == ""


def test_natal_tables():
    N = A.natal(JD, LAT, LON)
    assert N["node"] == "true" and len(N["cusps"]) == 12
    assert [r["planet"] for r in N["to_cusps"]] == A.ORDER
    assert [r["planet"] for r in N["to_planets"]] == A.PLANETS          # no nodes between planets
    pos = A.positions(JD)
    for r in N["to_cusps"]:
        assert len(r["cusps"]) == 12
        for c, cell in zip(N["cusps"], r["cusps"]):
            a = (c - pos[r["planet"]]) % 360
            assert cell["angle"] == round(a, 2) and cell["aspect"] == A.aspect(min(a, 360 - a))
    grid = {r["planet"]: r["planets"] for r in N["to_planets"]}
    for i, p in enumerate(A.PLANETS):
        assert grid[p][i] == {"angle": 0, "aspect": "Conjunction"}
        for j, q in enumerate(A.PLANETS):
            assert grid[p][j] == grid[q][i] and 0 <= grid[p][j]["angle"] <= 180
    rahu = next(r for r in N["to_cusps"] if r["planet"] == "Rahu")["cusps"]
    ketu = next(r for r in N["to_cusps"] if r["planet"] == "Ketu")["cusps"]
    assert all(abs((a["angle"] - b["angle"]) % 360 - 180) < 0.02 for a, b in zip(rahu, ketu))


def test_mean_node_only_moves_the_nodes():
    t, m = A.natal(JD, LAT, LON), A.natal(JD, LAT, LON, "mean")
    assert m["node"] == "mean" and m["cusps"] == t["cusps"] and m["to_planets"] == t["to_planets"]
    rows = lambda x: {r["planet"]: r["cusps"] for r in x["to_cusps"]}
    for p in A.ORDER:
        assert (rows(t)[p] == rows(m)[p]) == (p not in ("Rahu", "Ketu"))


def test_ayanamsa_is_mean_and_cancels_in_one_chart():
    nut = swe.calc_ut(JD, swe.ECL_NUT)[0][2]
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    true_kp = swe.get_ayanamsa_ex_ut(JD, swe.FLG_SWIEPH)[1] - A.KP_OFFSET
    assert abs(A.ayanamsa(JD) - (true_kp - nut)) < 1e-6


def test_transit_to_natal_cusps_moves_with_time():
    N = A.natal(JD, LAT, LON)
    same = A.transit_to_natal(JD, N["cusps"])
    assert same == N["to_cusps"]                      # the birth moment gives the natal table back
    later = A.transit_to_natal(A.jd_of(datetime(2026, 12, 15, 6, 0, tzinfo=timezone.utc)), N["cusps"])
    assert later != same and [r["planet"] for r in later] == A.ORDER


def test_jd_of():
    assert abs(A.jd_of(datetime(2000, 1, 1, 12, 0, 30, 500000, tzinfo=timezone.utc)) - (2451545.0 + 30.5 / 86400)) < 1e-8


def test_chart_carries_the_aspects_with_its_node():
    c = chart.compute("Sample", "2000-01-01", "12:00", 5.5, LAT, LON)
    assert c["kp"]["aspects"]["node"] == "true" and len(c["kp"]["aspects"]["to_cusps"]) == 12
    m = chart.compute("Sample", "2000-01-01", "12:00", 5.5, LAT, LON, true_node=False)
    assert m["kp"]["aspects"]["node"] == "mean"
