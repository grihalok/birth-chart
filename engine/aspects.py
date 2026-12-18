"""
Western aspects (hits) for the KP pages, matched to the desktop KP Star One (Arcchit's screenshots, 18 Dec 2026:
"Aspects From Natal Planets (down)" and the Set Orbs for Aspects / Set Orbs for Conjunction windows).
Earlier (15 Dec) this followed the three Chart Details pages of KP Star One; on 18 Dec Arcchit asked for the desktop version.
Settings (as the desktop KP Star One)
- Bodies: Sun to Saturn, Rahu and Ketu, Uranus, Neptune, Pluto, in every table, and the Lagna as an extra row of the
  planet-to-planet table.
- Planet to planet (and the Lagna row): the row body less the column body, 0 to 360 (so Sun to Mars and Mars to Sun
  add up to 360), and the aspect is read on that figure, one way round: Sun to Mars 141.63 is a Bi-quintile but Mars to
  Sun 218.37 is nothing. Only the Conjunction, Opposition, Trine (120 and 240) and Square (90 and 270) count both ways.
  Checked on every cell of Arcchit's desktop table (mean node), 18 Dec 2026.
- Planet to cusp (natal and transit): the cusp less the planet, 0 to 360, read on the shorter arc with the orbs of
  KP Star One's Chart Details pages (Conjunction 11, ...), as matched cell by cell on 15 Dec; unchanged.
- Cusps: Placidus, from swe.houses (true obliquity).
- Rahu: the true node by default (the calculator's setting); node="mean" gives the mean node, which is what
  KP Star One uses for a chart saved with the Mean setting.
- Ayanamsa: Lahiri without nutation (mean), less the KP offset. It cancels inside one chart and only matters
  between the transit planets and the natal cusps.
- Planet table: an aspect is the first, in the order of KP Star One's Set Orbs list, whose orb takes in the figure.
  Orbs: Vigintile 18 (2), Quin-decile 24 (2), Semi-sextile 30 (2), Semi-quintile 36 (2), Semi-square 45 (2),
  Degrees 54 (2), Sextile 60 (6), Quintile 72 (2), Square 90 (6), Tredecile 108 (2), Trine 120 (6), Degrees 126 (0.5),
  Sesquiquadrate 135 (3), Bi-quintile 144 (3), Quincunx 150 (3), Degree 162 (2), Opposition 180 (8).
- Conjunction: each body has its own orb, larger while separating than while applying: Sun 8 applying and 12
  separating, Moon 6 and 8, every other body 1 and 2. Between two planets the larger of their two orbs is used;
  against the Lagna, the planet's own. Applying: the gap is closing at that moment (from the daily speeds).
"""
import swisseph as swe

KP_OFFSET = 347.75 / 3600
BODIES = [("Sun", swe.SUN), ("Moon", swe.MOON), ("Mars", swe.MARS), ("Mercury", swe.MERCURY),
          ("Jupiter", swe.JUPITER), ("Venus", swe.VENUS), ("Saturn", swe.SATURN)]
OUTER = [("Uranus", swe.URANUS), ("Neptune", swe.NEPTUNE), ("Pluto", swe.PLUTO)]
ORDER = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu", "Uranus", "Neptune", "Pluto"]
# planet table (desktop KP Star One): read one way round on the 0-360 figure; only Trine and Square also at 240 and 270.
# When two fit, the one higher in KP Star One's Set Orbs list wins (Venus to Moon 54.41 is a Sextile, not Degrees 54).
DESK = [("Opposition", 180, 8), ("Trine", 120, 6), ("Trine", 240, 6), ("Degrees 126", 126, 0.5), ("Square", 90, 6),
        ("Square", 270, 6), ("Sextile", 60, 6), ("Bi-quintile", 144, 3), ("Quintile", 72, 2), ("Quincunx", 150, 3),
        ("Sesquiquadrate", 135, 3), ("Tredecile", 108, 2), ("Degrees 54", 54, 2), ("Semi-square", 45, 2),
        ("Semi-quintile", 36, 2), ("Semi-sextile", 30, 2), ("Quin-decile", 24, 2), ("Vigintile", 18, 2), ("Degree 162", 162, 2)]
# cusp tables (KP Star One's Chart Details pages, matched cell by cell on 15 Dec): the shorter arc, as before
ASPECTS = [("Conjunction", 0, 11), ("Semi-sextile", 30, 2), ("Semi-quintile", 36, 2), ("Degrees 54", 54, 2),
           ("Sextile", 60, 6), ("Square", 90, 6), ("Tredecile", 108, 2), ("Trine", 120, 6), ("Degrees 126", 126, 0.5),
           ("Sesquiquadrate", 135, 3), ("Quincunx", 150, 3), ("Degree 162", 162, 2), ("Opposition", 180, 8)]
CUSP_ONLY = {"Degrees 54", "Degrees 126"}
# conjunction orbs: (applying, separating)
CONJ = {"Sun": (8, 12), "Moon": (6, 8)}
CONJ_OTHER = (1, 2)


def jd_of(when):
    """Julian day (UT) of a UTC datetime."""
    return swe.julday(when.year, when.month, when.day, when.hour + when.minute / 60 + (when.second + when.microsecond / 1e6) / 3600)


def ayanamsa(jd):
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    return swe.get_ayanamsa_ex_ut(jd, swe.FLG_SWIEPH | swe.FLG_NONUT)[1] - KP_OFFSET


def positions(jd, node="true", speeds=None):
    """Sidereal longitudes of the twelve bodies; daily speeds go into `speeds` when a dict is given."""
    ay = ayanamsa(jd)
    pos = {}
    for n, pid in BODIES + OUTER:
        x = swe.calc_ut(jd, pid, swe.FLG_SWIEPH | swe.FLG_SPEED)[0]
        pos[n] = (x[0] - ay) % 360
        if speeds is not None:
            speeds[n] = x[3]
    x = swe.calc_ut(jd, swe.MEAN_NODE if node == "mean" else swe.TRUE_NODE, swe.FLG_SWIEPH | swe.FLG_SPEED)[0]
    pos["Rahu"], pos["Ketu"] = (x[0] - ay) % 360, (x[0] - ay + 180) % 360
    if speeds is not None:
        speeds["Rahu"] = speeds["Ketu"] = x[3]
    return pos


def cusps(jd, lat, lon):
    ay = ayanamsa(jd)
    return [(c - ay) % 360 for c in swe.houses(jd, lat, lon, b"P")[0][:12]]


def conj_orb(body, applying):
    a, sp = CONJ.get(body, CONJ_OTHER)
    return a if applying else sp


def aspect(sep, cusp=True):
    """Cusp tables: the aspect for a separation of 0 to 180 degrees (the shorter arc), or "" for none."""
    for name, angle, orb in ASPECTS:
        if not cusp and name in CUSP_ONLY:
            continue
        if abs(sep - angle) <= orb:
            return name
    return ""


def desk_aspect(d, conj):
    """Planet table: the aspect for a figure of 0 to 360 (row less column), or "" for none; conj is the conjunction orb."""
    if min(d, 360 - d) <= conj:
        return "Conjunction"
    for name, angle, orb in DESK:
        if abs(d - angle) <= orb:
            return name
    return ""


def _gap(a, b):
    """a less b, from -180 to 180."""
    return (a - b + 180) % 360 - 180


def cell(a, b, conj):
    d = (a - b) % 360
    return {"angle": round(d, 2), "aspect": desk_aspect(d, conj)}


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


def to_planets(pos, speeds=None):
    """The planet-to-planet grid: the row body less the column body (0 to 360) and the aspect."""
    speeds = speeds or {}
    rows = []
    for p in ORDER:
        cells = []
        for q in ORDER:
            applying = _gap(pos[p], pos[q]) * (speeds.get(p, 0) - speeds.get(q, 0)) < 0
            cells.append(cell(pos[p], pos[q], 0 if p == q else max(conj_orb(p, applying), conj_orb(q, applying))))
        rows.append({"planet": p, "planets": cells})
    return rows


def lagna_row(asc, pos, speeds=None):
    """The Lagna row of the planet table: the Lagna less each planet."""
    speeds = speeds or {}
    return [cell(asc, pos[q], conj_orb(q, _gap(pos[q], asc) * speeds.get(q, 0) < 0)) for q in ORDER]


def natal(jd, lat, lon, node="true"):
    sp = {}
    pos, cps = positions(jd, node, sp), cusps(jd, lat, lon)
    return {"node": node, "version": 2, "cusps": [round(c, 6) for c in cps],
            "lagna": lagna_row(cps[0], pos, sp), "to_planets": to_planets(pos, sp), "to_cusps": to_cusps(pos, cps)}


def transit_to_natal(jd, natal_cusps, node="true"):
    """Transit planets at jd against the natal cusps (as natal() returns them)."""
    return to_cusps(positions(jd, node), natal_cusps)
