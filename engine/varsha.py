"""Tajaka Varshaphala (annual chart) for chart.py.

Varsha Pravesh: the moment the sidereal (Lahiri) Sun returns to its natal longitude; annual chart cast for the
birth place with the same settings as the natal chart (true node, mean-obliquity Lagna).
Muntha: natal Lagna sign + completed years (same degree as the natal Lagna).
Panchadhikaris: Muntha lord, Janma Lagna lord, Varsha Lagna lord, Tri-rashi pati of the Varsha Lagna
(day/night), Dina-ratri pati (Sun's sign lord by day, Moon's by night).
Year lord: the strongest office-bearer (Pancha-vargiya bala) that aspects the Varsha Lagna by Tajaka aspect
(1, 3, 4, 5, 7, 9, 10, 11 from it); if none aspects, the strongest office-bearer.
Patyayini dasha: Lagna and the seven grahas sorted by degree within sign; each runs for its difference from the
previous one, as a share of the year (to the next Varsha Pravesh).
"""
import swisseph as swe

SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra",
         "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"]
LORD = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"]
P7 = [("Sun", 0), ("Moon", 1), ("Mars", 4), ("Mercury", 2), ("Jupiter", 5), ("Venus", 3), ("Saturn", 6)]
# Tri-rashi pati (Tajaka Neelakanthi): sign -> (by day, by night)
TRIRASHI = [("Sun", "Jupiter"), ("Venus", "Moon"), ("Saturn", "Mercury"), ("Venus", "Mars"), ("Jupiter", "Sun"),
            ("Moon", "Venus"), ("Mercury", "Saturn"), ("Mars", "Venus"), ("Saturn", "Saturn"), ("Mars", "Moon"),
            ("Jupiter", "Mercury"), ("Moon", "Mars")]
# Hadda (Egyptian terms): per sign, (upper degree, lord)
HADDA = [[(6, "Jupiter"), (12, "Venus"), (20, "Mercury"), (25, "Mars"), (30, "Saturn")],
         [(8, "Venus"), (14, "Mercury"), (22, "Jupiter"), (27, "Saturn"), (30, "Mars")],
         [(6, "Mercury"), (12, "Venus"), (17, "Jupiter"), (24, "Mars"), (30, "Saturn")],   # Tajaka: Ve/Ju swapped vs Egyptian (fits PL)
         [(7, "Mars"), (13, "Venus"), (19, "Mercury"), (26, "Jupiter"), (30, "Saturn")],
         [(6, "Jupiter"), (11, "Venus"), (18, "Saturn"), (24, "Mercury"), (30, "Mars")],
         [(7, "Mercury"), (17, "Venus"), (21, "Jupiter"), (28, "Mars"), (30, "Saturn")],
         [(6, "Saturn"), (14, "Mercury"), (21, "Jupiter"), (28, "Venus"), (30, "Mars")],
         [(7, "Mars"), (11, "Venus"), (19, "Mercury"), (24, "Jupiter"), (30, "Saturn")],
         [(12, "Jupiter"), (17, "Venus"), (21, "Mercury"), (26, "Saturn"), (30, "Mars")],
         [(7, "Mercury"), (14, "Jupiter"), (22, "Venus"), (26, "Saturn"), (30, "Mars")],
         [(7, "Mercury"), (13, "Venus"), (20, "Jupiter"), (25, "Mars"), (30, "Saturn")],
         [(12, "Venus"), (16, "Jupiter"), (19, "Mercury"), (28, "Mars"), (30, "Saturn")]]
CHALDEAN = ["Mars", "Sun", "Venus", "Mercury", "Moon", "Saturn", "Jupiter"]   # drekkana lords from Aries 0
NAV_START = [0, 9, 6, 3]                                                       # Parashari navamsa
DEEP_EXALT = {"Sun": 10, "Moon": 33, "Mars": 298, "Mercury": 165, "Jupiter": 95, "Venus": 357, "Saturn": 200}
_UNUSED_FRIENDS = {  # natural table, not used (PL uses positional friendship) (Neelakanthi): friends / enemies, others neutral
    "Sun": ({"Moon", "Mars", "Jupiter"}, {"Venus", "Saturn"}),
    "Moon": ({"Sun", "Mars", "Jupiter"}, {"Venus", "Saturn"}),
    "Mars": ({"Sun", "Moon", "Jupiter"}, {"Venus", "Saturn"}),
    "Jupiter": ({"Sun", "Moon", "Mars"}, {"Venus", "Saturn"}),
    "Mercury": ({"Venus", "Saturn"}, set()),
    "Venus": ({"Mercury", "Saturn"}, {"Sun", "Moon", "Mars", "Jupiter"}),
    "Saturn": ({"Mercury", "Venus"}, {"Sun", "Moon", "Mars", "Jupiter"})}
ASPECT_HOUSES = {1, 3, 4, 5, 7, 9, 10, 11}


def _rel(p, lord, signs):
    """Tajaka friendship by position in the annual chart (as Parashara's Light):
    own 1; 3/5/9/11 apart friend 3/4; 2/6/8/12 neutral 1/2; 1/4/7/10 enemy 1/4."""
    if p == lord: return 1.0
    d = (signs[lord] - signs[p]) % 12 + 1
    return 0.75 if d in (3, 5, 9, 11) else 0.5 if d in (2, 6, 8, 12) else 0.25


def pancha_vargiya(p, lon, signs):
    s, d = int(lon // 30), lon % 30
    kshetra = 30 * _rel(p, LORD[s], signs)
    dist = abs((lon - DEEP_EXALT[p] + 180) % 360 - 180)        # 0 at deep exaltation, 180 at debilitation
    uchcha = (180 - dist) / 9
    hadda = 15 * _rel(p, next(l for up, l in HADDA[s] if d < up), signs)
    drek = 10 * _rel(p, CHALDEAN[(s * 3 + int(d // 10)) % 7], signs)
    nav = 5 * _rel(p, LORD[(NAV_START[s % 4] + int(d // (10 / 3))) % 12], signs)
    parts = {"kshetra": kshetra, "uchcha": uchcha, "hadda": hadda, "drekkana": drek, "navamsa": nav}
    return {**{k: round(v, 2) for k, v in parts.items()}, "total": round(sum(parts.values()) / 4, 2)}


HARSHA_HOUSE = {"Sun": 9, "Moon": 3, "Mars": 6, "Mercury": 1, "Jupiter": 11, "Venus": 5, "Saturn": 12}
EXALT_SIGN = {"Sun": 0, "Moon": 1, "Mars": 9, "Mercury": 5, "Jupiter": 3, "Venus": 11, "Saturn": 6}
OWN_SIGNS = {"Sun": [4], "Moon": [3], "Mars": [0, 7], "Mercury": [2, 5], "Jupiter": [8, 11], "Venus": [1, 6], "Saturn": [9, 10]}
MALE = {"Sun", "Mars", "Jupiter"}                  # Moon, Mercury, Venus, Saturn counted female (fits PL)


def harsha(p, sign, house, day):
    """Harsha bala, 4 x 5: special house, own/exaltation sign, gender half, gender of day/night."""
    a = 5 if house == HARSHA_HOUSE[p] else 0
    b = 5 if sign in OWN_SIGNS[p] or sign == EXALT_SIGN[p] else 0
    male = p in MALE
    c = 5 if (male and house in (4, 5, 6, 10, 11, 12)) or (not male and house in (1, 2, 3, 7, 8, 9)) else 0
    d = 5 if male == day else 0
    return {"first": a, "second": b, "third": c, "fourth": d, "total": a + b + c + d}


VIM = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"]
VIM_Y = {"Ketu": 7, "Venus": 20, "Sun": 6, "Moon": 10, "Mars": 7, "Rahu": 18, "Jupiter": 16, "Saturn": 19, "Mercury": 17}
MUDDA_YEAR = 360.0


def mudda(natal_moon, years, jd0, year_days=MUDDA_YEAR):
    """Mudda dasha: Vimshottari over the solar year (Varsha Pravesh to the next); first lord = natal nakshatra lord advanced by the completed
    years; balance from the Moon's position in its natal nakshatra (as Parashara's Light)."""
    span = 360 / 27
    k = (int(natal_moon // span) + years) % 9
    done = (natal_moon % span) / span
    t = jd0 - done * VIM_Y[VIM[k]] / 120 * year_days
    out = []
    for j in range(10):
        md = VIM[(k + j) % 9]; L = VIM_Y[md] / 120 * year_days
        ads, ta = [], t
        for m in range(9):
            ad = VIM[(k + j + m) % 9]; te = ta + L * VIM_Y[ad] / 120
            ads.append((ad, ta, te)); ta = te
        out.append((md, t, t + L, ads)); t += L
    return out


def solar_return(jd_birth, natal_sun, years):
    flags = swe.FLG_SWIEPH | swe.FLG_SIDEREAL
    jd = jd_birth + years * 365.2564
    for _ in range(30):
        x = swe.calc_ut(jd, swe.SUN, flags | swe.FLG_SPEED)[0]
        diff = (natal_sun - x[0] + 180) % 360 - 180
        if abs(diff) < 1e-9: break
        jd += diff / x[3]
    return jd


def annual(jd_birth, natal, lat, lon, years, sunrise_before, lagna_fn):
    """natal: dict with 'Sun' longitude and 'Ascendant' longitude. Returns one year's Varshaphala."""
    flags = swe.FLG_SWIEPH | swe.FLG_SIDEREAL | swe.FLG_SPEED
    jd = solar_return(jd_birth, natal["Sun"], years)
    jd_next = solar_return(jd_birth, natal["Sun"], years + 1)
    pos = {}
    for n, pid in P7:
        x = swe.calc_ut(jd, pid, flags)[0]; pos[n] = (x[0], x[3] < 0)
    x = swe.calc_ut(jd, swe.TRUE_NODE, flags)[0]
    pos["Rahu"] = (x[0], True); pos["Ketu"] = ((x[0] + 180) % 360, True)
    asc = lagna_fn(jd)
    ls = int(asc // 30)
    sr = sunrise_before(jd, lat, lon)
    ss = swe.rise_trans(sr, swe.SUN, swe.CALC_SET | swe.BIT_HINDU_RISING, (lon, lat, 0))[1][0]
    day = sr <= jd < ss
    muntha = (int(natal["Ascendant"] // 30) + years) % 12
    sun_s, moon_s = int(pos["Sun"][0] // 30), int(pos["Moon"][0] // 30)
    offices = [("Muntha lord", LORD[muntha]), ("Janma Lagna lord", LORD[int(natal["Ascendant"] // 30)]),
               ("Varsha Lagna lord", LORD[ls]), ("Tri-rashi pati", TRIRASHI[ls][0 if day else 1]),
               ("Dina-ratri pati", LORD[sun_s] if day else LORD[moon_s])]
    signs = {n: int(pos[n][0] // 30) for n, _ in P7}
    pvb = {n: pancha_vargiya(n, pos[n][0], signs) for n, _ in P7}
    hb = {n: harsha(n, signs[n], (signs[n] - ls) % 12 + 1, day) for n, _ in P7}
    cand = {}
    for office, p in offices:
        h = (int(pos[p][0] // 30) - ls) % 12 + 1
        c = cand.setdefault(p, {"offices": [], "house": h, "aspects_lagna": h in ASPECT_HOUSES,
                                "bala": pvb[p]})
        c["offices"].append(office)
    pool = [p for p, c in cand.items() if c["aspects_lagna"]] or list(cand)
    lord = max(pool, key=lambda p: (cand[p]["bala"]["total"], len(cand[p]["offices"])))

    pts = [("Lagna", asc % 30)] + [(n, pos[n][0] % 30) for n, _ in P7]
    pts.sort(key=lambda t: t[1])
    span = pts[-1][1]
    pty, t, prev = [], jd, 0.0
    for n, d in pts:
        dur = (d - prev) / span * (jd_next - jd)
        pty.append({"lord": n, "start": t, "end": t + dur}); t += dur; prev = d
    return {"jd": jd, "jd_next": jd_next, "years": years, "day_birth": day,
            "lagna": asc, "positions": pos, "muntha": muntha,
            "muntha_house": (muntha - ls) % 12 + 1, "panchadhikari": offices, "candidates": cand,
            "year_lord": lord, "patyayini": pty, "pancha_vargiya": pvb, "harsha": hb,
            "mudda": [x for x in mudda(natal["Moon"], years, jd, jd_next - jd) if x[2] > jd and x[1] < jd_next]}
