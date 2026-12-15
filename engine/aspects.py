"""
Western aspects (hits) for the KP pages, matched to KP Star One's three Chart Details pages:
"Planetary Aspects to Planets", "Planetary Aspects to Cusps" and "Aspects - Transit Planets to Natal Cusps".
Checked on Arcchit's chart and two transit moments (15 Dec 2026): every figure and every aspect name of all
522 cells agree.

Settings (as KP Star One)
- Bodies: Sun to Saturn, Rahu and Ketu, Uranus, Neptune, Pluto (no nodes in the planet-to-planet table).
- Cusps: Placidus, from swe.houses (true obliquity).
- Rahu: the true node by default (the calculator's setting); node="mean" gives the mean node, which is what
  KP Star One uses for a chart saved with the Mean setting.
- Ayanamsa: Lahiri without nutation (mean), less the KP offset. It cancels inside one chart and only matters
  between the transit planets and the natal cusps.
- Planet to planet: the shorter arc, 0 to 180.  Planet to cusp: the cusp minus the planet, 0 to 360.
- An aspect is the first, in order of angle, whose orb takes in the separation (the shorter arc).
  Orbs: Conjunction 11, Semi-sextile 30 (2), Semi-quintile 36 (2), Degrees 54 (2, cusps only), Sextile 60 (6),
  Square 90 (6), Tredecile 108 (2), Trine 120 (6), Degrees 126 (0.5, cusps only), Sesquiquadrate 135 (3),
  Quincunx 150 (3), Degree 162 (2), Opposition 180 (8).
"""
import swisseph as swe

KP_OFFSET = 347.75 / 3600
BODIES = [("Sun", swe.SUN), ("Moon", swe.MOON), ("Mars", swe.MARS), ("Mercury", swe.MERCURY),
          ("Jupiter", swe.JUPITER), ("Venus", swe.VENUS), ("Saturn", swe.SATURN)]
OUTER = [("Uranus", swe.URANUS), ("Neptune", swe.NEPTUNE), ("Pluto", swe.PLUTO)]
ORDER = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu", "Uranus", "Neptune", "Pluto"]
PLANETS = [p for p in ORDER if p not in ("Rahu", "Ketu")]
ASPECTS = [("Conjunction", 0, 11), ("Semi-sextile", 30, 2), ("Semi-quintile", 36, 2), ("Degrees 54", 54, 2),
           ("Sextile", 60, 6), ("Square", 90, 6), ("Tredecile", 108, 2), ("Trine", 120, 6), ("Degrees 126", 126, 0.5),
           ("Sesquiquadrate", 135, 3), ("Quincunx", 150, 3), ("Degree 162", 162, 2), ("Opposition", 180, 8)]
CUSP_ONLY = {"Degrees 54", "Degrees 126"}


def jd_of(when):
    """Julian day (UT) of a UTC datetime."""
    return swe.julday(when.year, when.month, when.day, when.hour + when.minute / 60 + (when.second + when.microsecond / 1e6) / 3600)


def ayanamsa(jd):
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    return swe.get_ayanamsa_ex_ut(jd, swe.FLG_SWIEPH | swe.FLG_NONUT)[1] - KP_OFFSET


def positions(jd, node="true"):
    """Sidereal longitudes of the twelve bodies."""
    ay = ayanamsa(jd)
    pos = {n: (swe.calc_ut(jd, pid, swe.FLG_SWIEPH)[0][0] - ay) % 360 for n, pid in BODIES + OUTER}
    r = (swe.calc_ut(jd, swe.MEAN_NODE if node == "mean" else swe.TRUE_NODE, swe.FLG_SWIEPH)[0][0] - ay) % 360
    pos["Rahu"], pos["Ketu"] = r, (r + 180) % 360
    return pos


def cusps(jd, lat, lon):
    ay = ayanamsa(jd)
    return [(c - ay) % 360 for c in swe.houses(jd, lat, lon, b"P")[0][:12]]


def aspect(sep, cusp=True):
    """Name of the aspect for a separation of 0 to 180 degrees, or "" for none."""
    for name, angle, orb in ASPECTS:
        if not cusp and name in CUSP_ONLY:
            continue
        if abs(sep - angle) <= orb:
            return name
    return ""


def to_cusps(pos, cps):
    """Rows of twelve cells: the cusp minus the planet (0 to 360) and the aspect."""
    rows = []
    for p in ORDER:
        cells = []
        for c in cps:
            a = (c - pos[p]) % 360
            cells.append({"angle": round(a, 2), "aspect": aspect(min(a, 360 - a))})
        rows.append({"planet": p, "cusps": cells})
    return rows


def to_planets(pos):
    """The planet-to-planet grid: the shorter arc and the aspect, both ways."""
    rows = []
    for p in PLANETS:
        cells = []
        for q in PLANETS:
            d = abs(pos[p] - pos[q]) % 360
            d = min(d, 360 - d)
            cells.append({"angle": round(d, 2), "aspect": aspect(d, cusp=False)})
        rows.append({"planet": p, "planets": cells})
    return rows


def natal(jd, lat, lon, node="true"):
    pos, cps = positions(jd, node), cusps(jd, lat, lon)
    return {"node": node, "cusps": [round(c, 6) for c in cps],
            "to_planets": to_planets(pos), "to_cusps": to_cusps(pos, cps)}


def transit_to_natal(jd, natal_cusps, node="true"):
    """Transit planets at jd against the natal cusps (as natal() returns them)."""
    return to_cusps(positions(jd, node), natal_cusps)
