"""
Krishnamurti Paddhati (KP) for the chart, matched to Parashara's Light 9's two KP pages
("Krishnamurti Paddhati - Chart" and "- Significators"), checked on Arcchit's and Swati's charts (11 Dec 2026).

Settings
- KP ayanamsa = Lahiri true ayanamsa - 5'47.75" (Swiss Ephemeris Krishnamurti + 0.9"); fits PL's printed KP ayanamsa
  and every planet and cusp of both reference charts within 1".
- Planets: apparent positions (true equinox), true node for Rahu, Ketu opposite; Uranus, Neptune, Pluto listed too.
- Cusps: Placidus from the ARMC with the mean obliquity of the ecliptic (as the Lagna in chart.py).
- A planet occupies the bhava from its cusp up to the next cusp.
- Lords: sign (RL), star (NL), sub (SL) and sub-sub (SS), the subs dividing each nakshatra in Vimshottari proportions.
- Significators of a house, in PL's four columns: planets in the nakshatra of an occupant, the occupants, planets in the
  nakshatra of the cusp's sign lord, and the cusp's sign lord. The seven grahas and the nodes only.
- Houses signified by a planet, graded as PL: each house scores 2 when the planet's star lord occupies it, 2 when the
  planet occupies it, 1 when the star lord owns its cusp sign, 1 when the planet owns it; 4 and over very strong,
  3 strong, 2 normal, 1 weak.
- Ruling planets at birth: day lord (Vedic day, from sunrise), Lagna sign, star and sub lords, Moon sign, star and sub lords.
- Fortuna = Lagna + Moon - Sun.  Balance of dasha from the KP Moon (Vimshottari, year of 365.2425 days), as the
  calendar years, months and days from birth to the end of the first dasha.
"""
import swisseph as swe
from datetime import timedelta

SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius",
         "Capricorn", "Aquarius", "Pisces"]
SIGN_LORD = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter",
             "Saturn", "Saturn", "Jupiter"]
NAKSHATRAS = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha",
              "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha",
              "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha",
              "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"]
DASHA_ORDER = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"]
DASHA_YEARS = {"Ketu": 7, "Venus": 20, "Sun": 6, "Moon": 10, "Mars": 7, "Rahu": 18, "Jupiter": 16, "Saturn": 19, "Mercury": 17}
WEEK_LORDS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"]

KP_OFFSET = 347.75 / 3600       # degrees subtracted from the Lahiri true ayanamsa
GRAHAS = [("Sun", swe.SUN), ("Moon", swe.MOON), ("Mars", swe.MARS), ("Mercury", swe.MERCURY),
          ("Jupiter", swe.JUPITER), ("Venus", swe.VENUS), ("Saturn", swe.SATURN)]
OUTER = [("Uranus", swe.URANUS), ("Neptune", swe.NEPTUNE), ("Pluto", swe.PLUTO)]
NINE = [g for g, _ in GRAHAS] + ["Rahu", "Ketu"]
COMBUST = {"Moon": (12, 12), "Mars": (17, 17), "Mercury": (14, 12), "Jupiter": (11, 11), "Venus": (10, 8), "Saturn": (15, 15)}


def dms(x):
    """Degrees within the sign as DD:MM:SS (rounded to the second, as PL prints)."""
    t = int(round((x % 30) * 3600))
    if t >= 30 * 3600: t = 30 * 3600 - 1
    return f"{t // 3600:02d}:{t // 60 % 60:02d}:{t % 60:02d}"


def lords(lon):
    """Sign lord, star lord, sub lord, sub-sub lord."""
    span = 360 / 27
    i = int(lon // span)
    k, rem, width = i % 9, lon % span, span
    out = [SIGN_LORD[int(lon // 30)], DASHA_ORDER[k]]
    for _ in range(2):
        for j in range(9):
            lord = DASHA_ORDER[(k + j) % 9]
            w = width * DASHA_YEARS[lord] / 120
            if rem < w - 1e-12 or j == 8:
                out.append(lord); k = (k + j) % 9; width = w
                break
            rem -= w
    return out


def point(lon):
    sl, nl, sub, ss = lords(lon)
    n = int(lon // (360 / 27))
    return {"longitude": round(lon, 6), "sign": SIGNS[int(lon // 30)], "degree": dms(lon),
            "nakshatra": NAKSHATRAS[n], "pada": int((lon % (360 / 27)) // (10 / 3)) + 1,
            "sign_lord": sl, "star_lord": nl, "sub_lord": sub, "sub_sub_lord": ss}


def in_bhava(lon, cusps):
    """Bhava (1-12) of a longitude: from its cusp up to the next cusp."""
    for h in range(12):
        a, b = cusps[h], cusps[(h + 1) % 12]
        if (lon - a) % 360 < (b - a) % 360:
            return h + 1
    return 1


def balance(moon, birth, year_days=365.2425):
    """Vimshottari lord and balance at birth: the calendar years, months and days from birth to the end of the first
    dasha (as PL prints the KP balance; Swati 0y 6m 0d, Arcchit 4y 5m 27d)."""
    span = 360 / 27
    lord = DASHA_ORDER[int(moon // span) % 9]
    left = (1 - (moon % span) / span) * DASHA_YEARS[lord]
    end = birth + timedelta(days=left * year_days)
    y, m, d = end.year - birth.year, end.month - birth.month, end.day - birth.day
    if d < 0:
        m -= 1
        d += (end.replace(day=1) - timedelta(days=1)).day
    if m < 0: y, m = y - 1, m + 12
    return {"lord": lord, "years": y, "months": m, "days": d, "text": f"{lord} {y}y {m}m {d}d",
            "ends": end.strftime("%Y-%m-%d")}


def compute(jd, lat, lon, birth_local, vedic_weekday):
    """birth_local: datetime of birth on the local clock; vedic_weekday: 0 Sunday ... 6 Saturday, counted from sunrise."""
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    ayan = swe.get_ayanamsa_ex_ut(jd, swe.FLG_SWIEPH)[1] - KP_OFFSET
    nut = swe.calc_ut(jd, swe.ECL_NUT)[0]
    armc = swe.houses(jd, lat, lon, b"P")[1][2]
    cusps_t, _ = swe.houses_armc(armc, lat, nut[1], b"P")
    cusps = [(c - ayan) % 360 for c in cusps_t[:12]]

    pos, retro, speed = {}, {}, {}
    for name, pid in GRAHAS + OUTER:
        xx = swe.calc_ut(jd, pid, swe.FLG_SWIEPH | swe.FLG_SPEED)[0]
        pos[name], speed[name] = (xx[0] - ayan) % 360, xx[3]
        retro[name] = xx[3] < 0
    xx = swe.calc_ut(jd, swe.TRUE_NODE, swe.FLG_SWIEPH | swe.FLG_SPEED)[0]
    pos["Rahu"], pos["Ketu"] = (xx[0] - ayan) % 360, (xx[0] - ayan + 180) % 360
    retro["Rahu"] = retro["Ketu"] = False      # PL marks no R for the nodes
    asc = cusps[0]
    sun = pos["Sun"]

    def combust(name):
        if name not in COMBUST: return False
        d = abs((pos[name] - sun + 180) % 360 - 180)
        lim = COMBUST[name][1] if retro.get(name) else COMBUST[name][0]
        return d < lim

    order = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu", "Uranus", "Neptune", "Pluto"]
    planets = [{"body": "Lagna", **point(asc), "retrograde": False, "combust": False, "bhava": 1}]
    for p in order:
        planets.append({"body": p, **point(pos[p]), "retrograde": retro[p], "combust": combust(p),
                        "bhava": in_bhava(pos[p], cusps)})

    cusp_rows = [{"house": h + 1, **point(c)} for h, c in enumerate(cusps)]

    # significators of the houses (seven grahas and the nodes)
    star = {p: lords(pos[p])[1] for p in NINE}
    bhava = {p: in_bhava(pos[p], cusps) for p in NINE}
    sig_houses = []
    for h in range(1, 13):
        occ = [p for p in NINE if bhava[p] == h]
        in_occ = [p for p in NINE if star[p] in occ]
        lord = SIGN_LORD[int(cusps[h - 1] // 30)]
        in_lord = [p for p in NINE if star[p] == lord]
        sig_houses.append({"house": h, "in_star_of_occupants": in_occ, "occupants": occ,
                           "in_star_of_cusp_lord": in_lord, "cusp_sign_lord": lord})

    # houses signified by each planet, graded
    owns = {p: [h for h in range(1, 13) if SIGN_LORD[int(cusps[h - 1] // 30)] == p] for p in NINE}
    grades = {}
    for p in NINE:
        sl = star[p]
        score = {}
        for h in range(1, 13):
            s = (2 if bhava.get(sl) == h else 0) + (2 if bhava[p] == h else 0) + \
                (1 if h in owns.get(sl, []) else 0) + (1 if h in owns[p] else 0)
            if s: score[h] = s
        grades[p] = {"very_strong": [h for h, s in score.items() if s >= 4], "strong": [h for h, s in score.items() if s == 3],
                     "normal": [h for h, s in score.items() if s == 2], "weak": [h for h, s in score.items() if s == 1]}

    a_l, m_l = lords(asc), lords(pos["Moon"])
    ruling = [{"name": "Day lord", "planet": WEEK_LORDS[vedic_weekday]},
              {"name": "Lagna lord", "planet": a_l[0]}, {"name": "Lagna Nak lord", "planet": a_l[1]},
              {"name": "Lagna Sub lord", "planet": a_l[2]},
              {"name": "Moon Rashi lord", "planet": m_l[0]}, {"name": "Moon Nak lord", "planet": m_l[1]},
              {"name": "Moon Sub lord", "planet": m_l[2]}]
    fortuna = (asc + pos["Moon"] - sun) % 360
    t = int(round(ayan * 3600))
    return {
        "settings": {"ayanamsa": "KP (Krishnamurti), Lahiri - 5'47.75\"", "ayanamsa_value": f"{t // 3600}:{t // 60 % 60:02d}:{t % 60:02d}",
                     "houses": "Placidus", "node": "True"},
        "planets": planets, "cusps": cusp_rows,
        "significators": {"houses": sig_houses, "planets": grades},
        "ruling_planets": ruling,
        "fortuna": {"sign": SIGNS[int(fortuna // 30)], "degree": dms(fortuna), "longitude": round(fortuna, 6)},
        "dasha_balance": balance(pos["Moon"], birth_local),
    }
