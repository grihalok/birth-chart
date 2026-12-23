"""Western aspects (KP pages): the rules matched to KP Star One (planet table: the desktop version, 18 Dec 2026).
Invented sample births only; the figures in the desktop cases are separations, not anyone's chart."""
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
    assert N["node"] == "true" and N["version"] == 2 and len(N["cusps"]) == 12
    assert [r["planet"] for r in N["to_cusps"]] == A.ORDER
    assert [r["planet"] for r in N["to_planets"]] == A.ORDER            # Rahu and Ketu in the planet table too
    assert len(N["lagna"]) == 12
    sp = {}
    pos = A.positions(JD, "true", sp)
    for r in N["to_cusps"]:
        assert len(r["cusps"]) == 12
        for c, cell in zip(N["cusps"], r["cusps"]):
            a = (c - pos[r["planet"]]) % 360
            assert cell["angle"] == round(a, 2) and cell["aspect"] == A.aspect(min(a, 360 - a))
    grid = {r["planet"]: r["planets"] for r in N["to_planets"]}
    for i, p in enumerate(A.ORDER):
        assert grid[p][i] == {"angle": 0, "aspect": "Conjunction"}
        for j, q in enumerate(A.ORDER):
            if i != j:   # one way round: the two figures add up to 360
                assert abs((grid[p][j]["angle"] + grid[q][i]["angle"]) % 360) < 0.02 or abs(grid[p][j]["angle"] + grid[q][i]["angle"] - 360) < 0.02
    assert grid["Rahu"][A.ORDER.index("Ketu")]["aspect"] == "Opposition"
    asc = N["cusps"][0]
    for q, c in zip(A.ORDER, N["lagna"]):
        assert c["angle"] == round((asc - pos[q]) % 360, 2)


@pytest.mark.parametrize("d,name", [
    # read one way round on the 0-360 figure
    (141.63, "Bi-quintile"), (218.37, ""), (57.68, "Sextile"), (302.32, ""), (152.97, "Quincunx"), (207.03, ""),
    (135.77, "Sesquiquadrate"), (224.23, ""), (36.51, "Semi-quintile"), (323.49, ""), (17.9, "Vigintile"),
    (342.1, ""), (106.95, "Tredecile"), (253.05, ""), (161.36, "Degree 162"), (198.64, ""), (45.67, "Semi-square"),
    (314.33, ""), (70.48, "Quintile"), (287.34, ""), (30.82, "Semi-sextile"), (24, "Quin-decile"), (53.04, "Degrees 54"),
    (306.96, ""), (126.3, "Degrees 126"),
    # these count both ways
    (120.55, "Trine"), (239.45, "Trine"), (94.54, "Square"), (265.46, "Square"), (174.04, "Opposition"), (185.96, "Opposition"),
    # the higher in the Set Orbs list wins
    (54.41, "Sextile"), (125.9, "Trine"), (147, "Bi-quintile"),
    (3.09, ""), (1.9, "Conjunction"), (358.1, "Conjunction"),
])
def test_desktop_planet_table_reading(d, name):
    assert A.desk_aspect(d, 2) == name


def test_conjunction_orbs_by_body_and_motion():
    assert A.conj_orb("Sun", True) == 8 and A.conj_orb("Sun", False) == 12
    assert A.conj_orb("Moon", True) == 6 and A.conj_orb("Moon", False) == 8
    assert all(A.conj_orb(p, True) == 1 and A.conj_orb(p, False) == 2 for p in A.ORDER if p not in ("Sun", "Moon"))
    # Sun 10 degrees behind a slower Mars: closing, so the Sun's applying orb of 8 decides: no conjunction
    pos, sp = {p: 0.0 for p in A.ORDER}, {p: 0.0 for p in A.ORDER}
    pos["Sun"], pos["Mars"], sp["Sun"], sp["Mars"] = 100.0, 110.0, 1.0, 0.5
    g = {r["planet"]: r["planets"] for r in A.to_planets(pos, sp)}
    assert g["Sun"][A.ORDER.index("Mars")]["aspect"] == ""
    pos["Sun"] = 120.0                                    # now 10 past Mars and pulling away: separating orb of 12
    g = {r["planet"]: r["planets"] for r in A.to_planets(pos, sp)}
    assert g["Sun"][A.ORDER.index("Mars")]["aspect"] == "Conjunction" == g["Mars"][A.ORDER.index("Sun")]["aspect"]
    mars = A.ORDER.index("Mars")                          # Lagna 1.5 ahead of Mars, Mars moving towards it: orb 1
    assert A.lagna_row(111.5, pos, sp)[mars]["aspect"] == "" and A.lagna_row(108.5, pos, sp)[mars]["aspect"] == "Conjunction"


def test_mean_node_only_moves_the_nodes():
    t, m = A.natal(JD, LAT, LON), A.natal(JD, LAT, LON, "mean")
    assert m["node"] == "mean" and m["cusps"] == t["cusps"]
    grid = lambda x: {r["planet"]: r["planets"] for r in x["to_planets"]}
    others = [i for i, q in enumerate(A.ORDER) if q not in ("Rahu", "Ketu")]
    for p in A.ORDER:
        if p not in ("Rahu", "Ketu"):
            assert [grid(t)[p][i] for i in others] == [grid(m)[p][i] for i in others]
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
