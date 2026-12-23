"""Griha Lok chart calculator (Vedic, sidereal).

Swiss Ephemeris, Lahiri (Chitrapaksha) ayanamsa, whole-sign houses.
Usage:  python chart.py "Name" YYYY-MM-DD HH:MM tz_hours lat lon [--mean-node]  (true node is the default)
        e.g. python chart.py "Sample" 2000-01-01 12:00 5.5 28.6139 77.2090
Writes charts/<Name>_chart.json and prints a readable summary.
"""
import sys, os, json
from datetime import datetime, timedelta
import swisseph as swe

# Swiss Ephemeris data files (sepl_18.se1, semo_18.se1, seas_18.se1; 1800-2400 CE) in an "ephe" folder beside
# chart.py. Without them pyswisseph silently falls back to the Moshier approximation (Rahu ~15" off PL).
EPHE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ephe")
if os.path.isdir(EPHE_DIR): swe.set_ephe_path(EPHE_DIR)
EPHEMERIS = "Swiss Ephemeris files" if os.path.isdir(EPHE_DIR) else "Moshier (built-in fallback)"
from panchang import panchang
import shadbala
import grahainfo
import nadi
import kp
import aspects as western
import varsha
import jaimini
import pakshi

SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra",
         "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"]
SIGN_ABBR = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"]
SIGN_LORD = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus",
             "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"]
NAKS = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra",
        "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni",
        "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha",
        "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana",
        "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada",
        "Revati"]
DASHA_ORDER = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter",
               "Saturn", "Mercury"]
DASHA_YEARS = {"Ketu": 7, "Venus": 20, "Sun": 6, "Moon": 10, "Mars": 7,
               "Rahu": 18, "Jupiter": 16, "Saturn": 19, "Mercury": 17}
YEAR_DAYS = 365.2425
JHORA_AYAN_OFFSET = 56.1   # arcseconds below Swiss Lahiri (mean); JHora check mode only
EXALT = {"Sun": 0, "Moon": 1, "Mars": 9, "Mercury": 5, "Jupiter": 3,
         "Venus": 11, "Saturn": 6}
OWN = {"Sun": [4], "Moon": [3], "Mars": [0, 7], "Mercury": [2, 5],
       "Jupiter": [8, 11], "Venus": [1, 6], "Saturn": [9, 10]}
MOOLA = {"Sun": (4, 0, 20), "Moon": (1, 3, 30), "Mars": (0, 0, 12),
         "Mercury": (5, 15, 20), "Jupiter": (8, 0, 10), "Venus": (6, 0, 15),
         "Saturn": (10, 0, 20)}
PLANETS = [("Sun", swe.SUN), ("Moon", swe.MOON), ("Mars", swe.MARS),
           ("Mercury", swe.MERCURY), ("Jupiter", swe.JUPITER),
           ("Venus", swe.VENUS), ("Saturn", swe.SATURN)]


def dms(x):
    d = int(x); m = int((x - d) * 60); s = round(((x - d) * 60 - m) * 60)
    if s == 60: m, s = m + 1, 0
    if m == 60: d, m = d + 1, 0
    return f"{d:02d}°{m:02d}'{s:02d}\""


def dignity(name, lon):
    if name not in EXALT: return ""
    sign, deg = int(lon // 30), lon % 30
    if sign == EXALT[name]: return "Exalted"
    if sign == (EXALT[name] + 6) % 12: return "Debilitated"
    ms, a, b = MOOLA[name]
    if sign == ms and a <= deg < b: return "Moolatrikona"
    if sign in OWN[name]: return "Own sign"
    return ""


# ---------------------------------------------------------------- vargas
# sign index: 0 = Aries ... 11 = Pisces.  odd sign = index even (Ar, Ge, Le...)
# modality: index % 3 -> 0 movable, 1 fixed, 2 dual
# element:  index % 4 -> 0 fire, 1 earth, 2 air, 3 water

# D30 trimsamsa: (upper degree, sign) — BPHS, unequal parts
D30_ODD = [(5, 0), (10, 10), (18, 8), (25, 2), (30, 6)]    # Ar Aq Sg Ge Li
D30_EVEN = [(5, 1), (12, 5), (20, 11), (25, 9), (30, 7)]   # Ta Vi Pi Cp Sc
D5_ODD = [0, 10, 8, 2, 6]      # Ar Aq Sg Ge Li  (6° each)
D5_EVEN = [1, 5, 11, 9, 7]     # Ta Vi Pi Cp Sc


def _odd(s): return s % 2 == 0


def _start(n, s):
    """Sign from which the parts of sign s are counted (zodiacally)."""
    mod, elem = s % 3, s % 4
    if n == 1:  return s
    if n == 3:  return s                                   # 1st, 5th, 9th: handled in varga()
    if n == 4:  return s                                   # 1st, 4th, 7th, 10th
    if n == 6:  return 0 if _odd(s) else 6                 # Ar / Li
    if n == 7:  return s if _odd(s) else (s + 6) % 12      # self / 7th
    if n == 8:  return [0, 8, 4][mod]                      # Ar / Sg / Le
    if n == 9:  return [0, 9, 6, 3][elem]                  # Ar / Cp / Li / Cn
    if n == 10: return s if _odd(s) else (s + 8) % 12      # self / 9th
    if n == 11: return (12 - s) % 12                       # Aries->sign, same count back from Aries
    if n == 12: return s
    if n == 16: return [0, 4, 8][mod]                      # Ar / Le / Sg
    if n == 20: return [0, 8, 4][mod]                      # Ar / Sg / Le
    if n == 24: return 4 if _odd(s) else 3                 # Le / Cn
    if n == 27: return [0, 3, 6, 9][elem]                  # Ar / Cn / Li / Cp
    if n == 40: return 0 if _odd(s) else 6                 # Ar / Li
    if n == 45: return [0, 4, 8][mod]                      # Ar / Le / Sg
    if n == 60: return s
    # D81, D108, D144, D150: continuous (parivritti) count around the zodiac
    return (s * n) % 12


def varga(lon, n):
    """Divisional sign index of a sidereal longitude in the D-n chart."""
    s, deg = int(lon // 30), lon % 30
    part = min(int(deg // (30 / n)), n - 1)
    if n == 2:                                             # Parashara hora: Leo / Cancer
        first = 4 if _odd(s) else 3
        return first if part == 0 else 7 - first
    if n == 3:  return (s + 4 * part) % 12
    if n == 4:  return (s + 3 * part) % 12
    if n == 5:  return (D5_ODD if _odd(s) else D5_EVEN)[part]
    if n == 30:
        for upper, sign in (D30_ODD if _odd(s) else D30_EVEN):
            if deg < upper: return sign
        return (D30_ODD if _odd(s) else D30_EVEN)[-1][1]
    return (_start(n, s) + part) % 12


def varga_degree(lon, n):
    """Degree inside the varga sign (equal-part vargas only; None for D30)."""
    if n == 30: return None
    return (lon % 30) * n % 30


# (n, name, area, source)
VARGAS = [
    (1, "Rasi", "body, overall life", "BPHS"),
    (2, "Hora", "wealth", "BPHS"),
    (3, "Drekkana", "siblings, courage", "BPHS"),
    (4, "Chaturthamsa", "fortune, property", "BPHS"),
    (5, "Panchamsa", "fame, power", "JHora"),
    (6, "Shashthamsa", "health, disease", "JHora"),
    (7, "Saptamsa", "children", "BPHS"),
    (8, "Ashtamsa", "sudden events, longevity", "JHora"),
    (9, "Navamsa", "spouse, dharma", "BPHS"),
    (10, "Dasamsa", "career", "BPHS"),
    (11, "Rudramsa", "destruction, death", "JHora"),
    (12, "Dwadasamsa", "parents", "BPHS"),
    (16, "Shodasamsa", "vehicles, comforts", "BPHS"),
    (20, "Vimsamsa", "spiritual progress", "BPHS"),
    (24, "Chaturvimsamsa", "learning, education", "BPHS"),
    (27, "Bhamsa (Nakshatramsa)", "strengths, weaknesses", "BPHS"),
    (30, "Trimsamsa", "misfortunes, evils", "BPHS"),
    (40, "Khavedamsa", "maternal legacy", "BPHS"),
    (45, "Akshavedamsa", "paternal legacy, character", "BPHS"),
    (60, "Shashtyamsa", "past karma, everything", "BPHS"),
    (81, "Navanavamsa", "fine detail of D9", "cyclic"),
    (108, "Ashtottaramsa", "fine detail", "cyclic"),
    (144, "Dwadas-dwadasamsa", "fine detail of D12", "cyclic"),
    (150, "Nadiamsa", "finest timing", "cyclic (equal parts)"),
]
VARGA_NUMS = [v[0] for v in VARGAS]



# ---------------------------------------------------------------- relationships, KP lords
NATURAL = {  # BPHS naisargika: friends, enemies (others neutral)
    "Sun": ({"Moon", "Mars", "Jupiter"}, {"Venus", "Saturn"}),
    "Moon": ({"Sun", "Mercury"}, set()),
    "Mars": ({"Sun", "Moon", "Jupiter"}, {"Mercury"}),
    "Mercury": ({"Sun", "Venus"}, {"Moon"}),
    "Jupiter": ({"Sun", "Moon", "Mars"}, {"Mercury", "Venus"}),
    "Venus": ({"Mercury", "Saturn"}, {"Sun", "Moon"}),
    "Saturn": ({"Mercury", "Venus"}, {"Sun", "Moon", "Mars"})}
COMPOUND = {(1, 1): "Great friend", (1, -1): "Neutral", (0, 1): "Friend",
            (0, -1): "Enemy", (-1, 1): "Neutral", (-1, -1): "Great enemy"}


def relation(a, b, sign_of):
    """Panchadha (compound) relationship of planet a towards planet b."""
    fr, en = NATURAL[a]
    nat = 1 if b in fr else -1 if b in en else 0
    d = (sign_of[b] - sign_of[a]) % 12 + 1
    tmp = 1 if d in (2, 3, 4, 10, 11, 12) else -1
    return COMPOUND[(nat, tmp)]


def status(name, lon, sign_of):
    """Dignity if any, else compound relationship with the sign lord (Parashara's Light style)."""
    if name in ("Rahu", "Ketu"): return "Neutral"
    if name not in NATURAL: return ""
    d = dignity(name, lon)
    if d: return {"Own sign": "Own"}.get(d, d)
    return relation(name, SIGN_LORD[int(lon // 30)], sign_of)


def kp_lords(lon):
    """Sign lord, nakshatra lord, sub lord, sub-sub lord (KP / Vimshottari proportions)."""
    span = 360 / 27
    i = int(lon // span)
    k = i % 9
    rem = lon % span
    out = [SIGN_LORD[int(lon // 30)], DASHA_ORDER[k]]
    width = span
    for _ in range(2):
        for j in range(9):
            lord = DASHA_ORDER[(k + j) % 9]
            w = width * DASHA_YEARS[lord] / 120
            if rem < w:
                out.append(lord); k = (k + j) % 9; width = w
                break
            rem -= w
    return out


# ---------------------------------------------------------------- Jaimini / special points
WEEK_LORDS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"]


def gulika_mandi(sr, jd, lat, lon, tz, lagna_at):
    """Gulika = Lagna at the start of Saturn's portion of the day or night, Mandi = at its middle (JHora)."""
    fl = swe.BIT_HINDU_RISING
    ss = swe.rise_trans(sr, swe.SUN, swe.CALC_SET | fl, (lon, lat, 0))[1][0]
    nsr = swe.rise_trans(ss, swe.SUN, swe.CALC_RISE | fl, (lon, lat, 0))[1][0]
    wd = int(sr + tz / 24 + 1.5) % 7             # 0 = Sunday, local date of sunrise
    if jd < ss: start, end, first = sr, ss, wd
    else: start, end, first = ss, nsr, (wd + 4) % 7
    part = (end - start) / 8
    k = next(i for i in range(7) if WEEK_LORDS[(first + i) % 7] == "Saturn")
    return lagna_at(start + k * part), lagna_at(start + (k + 0.5) * part)


def arudha(sign, lord_sign):
    """Arudha pada: count from the house to its lord, then the same count again from the lord.
    No exceptions (K.N. Rao and The Jaimini Code, Dec 2026): a lord in its own house or 7th from it
    gives the house itself as the pada, and a lord 4th or 10th from it gives the 7th."""
    d = (lord_sign - sign) % 12
    return (lord_sign + d) % 12


def rashi_drishti(a, b):
    """Jaimini sign aspect between two different signs."""
    if a == b: return False
    ma, mb = a % 3, b % 3
    if ma == 2 and mb == 2: return True
    if {ma, mb} == {0, 1}:
        mov, fix = (a, b) if ma == 0 else (b, a)
        return fix != (mov + 1) % 12
    return False


TITHIS = ["Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi",
          "Saptami", "Ashtami", "Navami", "Dashami", "Ekadashi", "Dwadashi",
          "Trayodashi", "Chaturdashi"]
# dagdha (burnt) signs by tithi number within the paksha, 1-14; 15 (Purnima/Amavasya) none.
# Ashtami and Dwadashi rows still to be confirmed; Trayodashi (Ta, Le) confirmed by Deva Guru, Dec 2026.
DAGDHA = {1: [6, 9], 2: [8, 11], 3: [4, 9], 4: [1, 10], 5: [2, 5], 6: [0, 4],
          7: [3, 8], 8: [2, 5], 9: [4, 7], 10: [4, 7], 11: [8, 11], 12: [6, 9],
          13: [1, 4], 14: [2, 5, 8, 11], 15: []}


def sunrise_before(jd, lat, lon):
    """Hindu sunrise (disc centre, no refraction) on or before jd. Matches Parashara's Light."""
    fl = swe.CALC_RISE | swe.BIT_HINDU_RISING
    _, t = swe.rise_trans(jd - 1, swe.SUN, fl, (lon, lat, 0))
    sr = t[0]
    _, t2 = swe.rise_trans(sr + 0.01, swe.SUN, fl, (lon, lat, 0))
    return t2[0] if t2[0] <= jd else sr


def sign_count(sign):
    """Varnada counting: odd sign forward from Aries, even sign backward from Pisces (1-12)."""
    return sign + 1 if sign % 2 == 0 else 12 - sign


def varnada(lag, hl):
    a, b = sign_count(lag), sign_count(hl)
    if (lag % 2) == (hl % 2): n = (a + b - 1) % 12 + 1
    else: n = (b - a - 1) % 12 + 1          # Parashara's Light: HL count minus Lagna count
    return (n - 1) % 12 if n % 2 == 1 else (12 - n) % 12


def sripati(asc, mc):
    """Bhava madhya and sandhi (start) for the 12 Sripati bhavas."""
    q = [asc, (mc + 180) % 360, (asc + 180) % 360, mc]   # madhyas of 1, 4, 7, 10
    mad = []
    for i in range(4):
        a, b = q[i], q[(i + 1) % 4]
        arc = (b - a) % 360
        mad += [a, (a + arc / 3) % 360, (a + 2 * arc / 3) % 360]
    start = [(mad[i - 1] + ((mad[i] - mad[i - 1]) % 360) / 2) % 360 for i in range(12)]
    return mad, start


def in_arc(x, a, b):
    return (x - a) % 360 < (b - a) % 360


def sign_dms(x):
    return f"{SIGNS[int(x // 30)]} {dms(x % 30)}"


# ---------------------------------------------------------------- ashtakavarga
# BAV benefic places (houses counted from each contributor), BPHS; Lagna BAV as in Parashara's Light
AV_ORDER = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Lagna"]
AV = {
    "Sun": {"Sun": [1, 2, 4, 7, 8, 9, 10, 11], "Moon": [3, 6, 10, 11], "Mars": [1, 2, 4, 7, 8, 9, 10, 11],
            "Mercury": [3, 5, 6, 9, 10, 11, 12], "Jupiter": [5, 6, 9, 11], "Venus": [6, 7, 12],
            "Saturn": [1, 2, 4, 7, 8, 9, 10, 11], "Lagna": [3, 4, 6, 10, 11, 12]},
    "Moon": {"Sun": [3, 6, 7, 8, 10, 11], "Moon": [1, 3, 6, 7, 10, 11], "Mars": [2, 3, 5, 6, 9, 10, 11],
             "Mercury": [1, 3, 4, 5, 7, 8, 10, 11], "Jupiter": [1, 4, 7, 8, 10, 11, 12],
             "Venus": [3, 4, 5, 7, 9, 10, 11], "Saturn": [3, 5, 6, 11], "Lagna": [3, 6, 10, 11]},
    "Mars": {"Sun": [3, 5, 6, 10, 11], "Moon": [3, 6, 11], "Mars": [1, 2, 4, 7, 8, 10, 11],
             "Mercury": [3, 5, 6, 11], "Jupiter": [6, 10, 11, 12], "Venus": [6, 8, 11, 12],
             "Saturn": [1, 4, 7, 8, 9, 10, 11], "Lagna": [1, 3, 6, 10, 11]},
    "Mercury": {"Sun": [5, 6, 9, 11, 12], "Moon": [2, 4, 6, 8, 10, 11], "Mars": [1, 2, 4, 7, 8, 9, 10, 11],
                "Mercury": [1, 3, 5, 6, 9, 10, 11, 12], "Jupiter": [6, 8, 11, 12],
                "Venus": [1, 2, 3, 4, 5, 8, 9, 11], "Saturn": [1, 2, 4, 7, 8, 9, 10, 11],
                "Lagna": [1, 2, 4, 6, 8, 10, 11]},
    "Jupiter": {"Sun": [1, 2, 3, 4, 7, 8, 9, 10, 11], "Moon": [2, 5, 7, 9, 11], "Mars": [1, 2, 4, 7, 8, 10, 11],
                "Mercury": [1, 2, 4, 5, 6, 9, 10, 11], "Jupiter": [1, 2, 3, 4, 7, 8, 10, 11],
                "Venus": [2, 5, 6, 9, 10, 11], "Saturn": [3, 5, 6, 12], "Lagna": [1, 2, 4, 5, 6, 7, 9, 10, 11]},
    "Venus": {"Sun": [8, 11, 12], "Moon": [1, 2, 3, 4, 5, 8, 9, 11, 12], "Mars": [3, 5, 6, 9, 11, 12],
              "Mercury": [3, 5, 6, 9, 11], "Jupiter": [5, 8, 9, 10, 11], "Venus": [1, 2, 3, 4, 5, 8, 9, 10, 11],
              "Saturn": [3, 4, 5, 8, 9, 10, 11], "Lagna": [1, 2, 3, 4, 5, 8, 9, 11]},
    "Saturn": {"Sun": [1, 2, 4, 7, 8, 10, 11], "Moon": [3, 6, 11], "Mars": [3, 5, 6, 10, 11, 12],
               "Mercury": [6, 8, 9, 10, 11, 12], "Jupiter": [5, 6, 11, 12], "Venus": [6, 11, 12],
               "Saturn": [3, 5, 6, 11], "Lagna": [1, 3, 4, 6, 10, 11]},
    "Lagna": {"Sun": [3, 4, 6, 10, 11, 12], "Moon": [3, 6, 10, 11, 12], "Mars": [1, 3, 6, 10, 11],
              "Mercury": [1, 2, 4, 6, 8, 10, 11], "Jupiter": [1, 2, 4, 5, 6, 7, 9, 10, 11],
              "Venus": [1, 2, 3, 4, 5, 8, 9], "Saturn": [1, 3, 4, 6, 10, 11], "Lagna": [3, 6, 10, 11]},
}


def ashtakavarga(sign_of):
    """sign_of: sign index for Sun..Saturn and 'Lagna'. Returns BAV tables and SAV, keyed by sign name."""
    bav = {}
    for owner in AV_ORDER:
        rows = {}
        for contrib in AV_ORDER:
            pts = [0] * 12
            for h in AV[owner][contrib]:
                pts[(sign_of[contrib] + h - 1) % 12] = 1
            rows[contrib] = dict(zip(SIGNS, pts))
        totals = {sg: sum(rows[c][sg] for c in AV_ORDER) for sg in SIGNS}
        bav[owner] = {"contributions": rows, "bindus": totals, "total": sum(totals.values())}
    sav = {sg: sum(bav[p]["bindus"][sg] for p in AV_ORDER[:7]) for sg in SIGNS}
    return {"bhinnashtakavarga": bav, "sarvashtakavarga": {"bindus": sav, "total": sum(sav.values())}}

# ---------------------------------------------------------------- other

TARAS = [("Janma", "Birth", "mixed"), ("Sampat", "Wealth", "favourable"), ("Vipat", "Danger", "unfavourable"),
         ("Kshema", "Well-being", "favourable"), ("Pratyak", "Obstacles", "unfavourable"),
         ("Sadhana", "Achievement", "favourable"), ("Naidhana", "Destruction", "unfavourable"),
         ("Mitra", "Friend", "favourable"), ("Parama Mitra", "Great Friend", "favourable")]


def nava_tara(rows, bases=("Moon", "Ascendant")):
    """Nava Tara: the 27 nakshatras counted from the nakshatra of a base point (Moon, Lagna);
    tara = (count - 1) mod 9. Gives every nakshatra's tara and every graha's tara from each base."""
    nk_of = {r["body"]: NAKS.index(r["nakshatra"]) for r in rows}
    out = {}
    for b in bases:
        b0 = nk_of[b]
        taras = []
        for t, (name, meaning, nature) in enumerate(TARAS):
            naks = []
            for c in range(3):
                k = (b0 + t + 9 * c) % 27
                naks.append({"count": t + 1 + 9 * c, "nakshatra": NAKS[k], "nakshatra_no": k + 1,
                             "grahas": [g for g, v in nk_of.items() if v == k]})
            taras.append({"tara_no": t + 1, "tara": name, "meaning": meaning, "nature": nature, "nakshatras": naks})
        grahas = {}
        for g, k in nk_of.items():
            n = (k - b0) % 27 + 1
            grahas[g] = {"nakshatra": NAKS[k], "count": n, "tara": TARAS[(n - 1) % 9][0],
                         "nature": TARAS[(n - 1) % 9][2]}
        out["from_" + ("lagna" if b == "Ascendant" else b.lower())] = {
            "base": "Lagna" if b == "Ascendant" else b, "base_nakshatra": NAKS[b0],
            "taras": taras, "grahas": grahas}
    return out

def nak(lon):
    i = int(lon // (360 / 27))
    pada = int((lon % (360 / 27)) // (360 / 108)) + 1
    return NAKS[i], pada, DASHA_ORDER[i % 9]


def vimshottari(moon_lon, birth):
    span = 360 / 27
    i = int(moon_lon // span)
    lord = DASHA_ORDER[i % 9]
    elapsed_frac = (moon_lon % span) / span
    start = birth - timedelta(days=elapsed_frac * DASHA_YEARS[lord] * YEAR_DAYS)
    out, k, t = [], DASHA_ORDER.index(lord), start
    for j in range(9):
        md = DASHA_ORDER[(k + j) % 9]
        md_len = DASHA_YEARS[md]
        md_end = t + timedelta(days=md_len * YEAR_DAYS)
        subs, ts = [], t
        for m in range(9):
            ad = DASHA_ORDER[(k + j + m) % 9]
            ad_days = md_len * DASHA_YEARS[ad] / 120 * YEAR_DAYS
            ad_end = ts + timedelta(days=ad_days)
            pds, tp = [], ts
            for q in range(9):
                pd = DASHA_ORDER[(DASHA_ORDER.index(ad) + q) % 9]
                pd_end = tp + timedelta(days=ad_days * DASHA_YEARS[pd] / 120)
                pds.append({"pratyantar": pd, "start": tp.strftime("%Y-%m-%d"),
                            "end": pd_end.strftime("%Y-%m-%d")})
                tp = pd_end
            subs.append({"antardasha": ad, "start": ts.strftime("%Y-%m-%d"),
                         "end": ad_end.strftime("%Y-%m-%d"), "pratyantars": pds})
            ts = ad_end
        out.append({"mahadasha": md, "start": t.strftime("%Y-%m-%d"),
                    "end": md_end.strftime("%Y-%m-%d"), "antardashas": subs})
        t = md_end
    return out


def varga_charts(points):
    """points: list of (body, longitude), Ascendant first."""
    charts = {}
    for n, vname, area, src in VARGAS:
        lag = varga(points[0][1], n)
        pos = {}
        for body, lon in points:
            s = varga(lon, n)
            vd = varga_degree(lon, n)
            pos[body] = {"sign": SIGNS[s], "house": (s - lag) % 12 + 1,
                         "degree": dms(vd) if vd is not None else None,
                         "dignity": dignity(body, s * 30 + (vd or 0))}
        houses = []
        for h in range(12):
            s = (lag + h) % 12
            houses.append({"house": h + 1, "sign": SIGNS[s], "lord": SIGN_LORD[s],
                           "occupants": [b for b, _ in points[1:] if pos[b]["house"] == h + 1]})
        charts[f"D{n}"] = {"name": vname, "signifies": area, "rule": src,
                           "lagna": SIGNS[lag], "positions": pos, "houses": houses}
    return charts


# ---------------------------------------------------------------- Jaimini Chara dasha (PL "Chara Dasha #1")
CHARA_YEAR = 365.2422          # tropical year; matches every PL date on 3 charts (Vimshottari keeps 365.2425)
CHARA_LORDS = {7: ["Mars", "Ketu"], 10: ["Saturn", "Rahu"]}
SAVYA = {0, 1, 2, 6, 7, 8}     # Ar Ta Ge Li Sc Sg: counted forward; the other six backward
EXALT9 = {**EXALT, "Rahu": 1, "Ketu": 7}


def chara_lord(sign, sign_of, deg):
    """Lord used for a sign; Scorpio and Aquarius pick the stronger of their two lords."""
    if sign not in CHARA_LORDS: return SIGN_LORD[sign]
    a, b = CHARA_LORDS[sign]
    if sign_of[a] == sign and sign_of[b] != sign: return b
    if sign_of[b] == sign and sign_of[a] != sign: return a
    n = lambda p: sum(1 for q, s in sign_of.items() if s == sign_of[p])
    if n(a) != n(b): return a if n(a) > n(b) else b                      # more planets with it
    ea, eb = sign_of[a] == EXALT9[a], sign_of[b] == EXALT9[b]
    if ea != eb: return a if ea else b                                    # exalted
    return a if deg[a] >= deg[b] else b                                   # higher degree


def chara_dasha(sign_of, deg, lagna, birth):
    """Two cycles of Chara dasha with antardashas.
    Order: forward if the 9th from Lagna is Ar/Ta/Ge/Li/Sc/Sg, else backward.
    Years: count from the sign to its lord (forward for Ar Ta Ge Li Sc Sg, backward for the rest) minus 1;
    lord in its own sign = 12; no exaltation/debilitation adjustment. Second cycle = 12 minus first.
    Antardashas: 12 equal parts, starting from the next sign, direction by the 9th-from-sign rule,
    ending with the mahadasha sign itself."""
    fwd = ((lagna + 8) % 12) in SAVYA
    out, t = [], birth
    first = {}
    for cycle in (1, 2):
        for k in range(12):
            s = (lagna + k) % 12 if fwd else (lagna - k) % 12
            lord = chara_lord(s, sign_of, deg)
            ls = sign_of[lord]
            cnt = ((ls - s) % 12 if s in SAVYA else (s - ls) % 12) + 1
            y = (12 if cnt == 1 else cnt - 1) if cycle == 1 else 12 - first[s]
            if cycle == 1: first[s] = y
            if y == 0: continue
            end = t + timedelta(days=y * CHARA_YEAR)
            adf = ((s + 8) % 12) in SAVYA
            ads, ta = [], t
            for j in range(1, 13):
                a = (s + j) % 12 if adf else (s - j) % 12
                te = ta + timedelta(days=y * CHARA_YEAR / 12)
                ads.append({"sign": SIGNS[a], "start": ta.strftime("%Y-%m-%d"), "end": te.strftime("%Y-%m-%d")})
                ta = te
            out.append({"cycle": cycle, "sign": SIGNS[s], "lord": lord, "years": y,
                        "start": t.strftime("%Y-%m-%d"), "end": end.strftime("%Y-%m-%d"), "antardashas": ads})
            t = end
    return {"direction": "forward" if fwd else "backward", "year_days": CHARA_YEAR, "mahadashas": out}


# ---------------------------------------------------------------- Yogini dasha
YOGINIS = [("Mangala", "Moon", 1), ("Pingala", "Sun", 2), ("Dhanya", "Jupiter", 3), ("Bhramari", "Mars", 4),
           ("Bhadrika", "Mercury", 5), ("Ulka", "Saturn", 6), ("Siddha", "Venus", 7), ("Sankata", "Rahu", 8)]


def yogini(moon_lon, birth, cycles=4):
    """Yogini dasha from the Moon: first yogini = (nakshatra number + 3) mod 8 (Ashwini = 1, 0 -> Sankata);
    balance by the part of the nakshatra still to run; antardashas from the mahadasha yogini, each
    MD years x AD years / 36. Year = YEAR_DAYS (365.2425, as Vimshottari)."""
    span = 360 / 27
    n = int(moon_lon // span) + 1
    k = (n + 3) % 8 - 1                       # index into YOGINIS; -1 -> 7 (Sankata)
    k %= 8
    done = (moon_lon % span) / span
    t = birth - timedelta(days=done * YOGINIS[k][2] * YEAR_DAYS)
    out = []
    for j in range(8 * cycles):
        name, lord, yrs = YOGINIS[(k + j) % 8]
        end = t + timedelta(days=yrs * YEAR_DAYS)
        ads, ta = [], t
        for m in range(8):
            an, al, ay = YOGINIS[(k + j + m) % 8]
            te = ta + timedelta(days=yrs * ay / 36 * YEAR_DAYS)
            ads.append({"yogini": an, "lord": al, "start": ta.strftime("%Y-%m-%d"), "end": te.strftime("%Y-%m-%d")})
            ta = te
        out.append({"yogini": name, "lord": lord, "years": yrs, "start": t.strftime("%Y-%m-%d"),
                    "end": end.strftime("%Y-%m-%d"), "antardashas": ads})
        t = end
    return {"balance_years": round((1 - done) * YOGINIS[k][2], 4), "mahadashas": out}


# ---------------------------------------------------------------- Tajaka Varshaphala
VARSHA_YEARS = 100


def varshaphala(jd, bodies, asc, lat, lon, tz, lagna_at, years=None):
    """Annual charts for years 1..VARSHA_YEARS, or only the given years (see varsha.py for the rules)."""
    loc = lambda j: (datetime(1970, 1, 1) + timedelta(days=j - 2440587.5, hours=tz)).strftime("%Y-%m-%dT%H:%M:%S")
    sun = swe.calc_ut(jd, swe.SUN, swe.FLG_SWIEPH | swe.FLG_SIDEREAL)[0][0]
    moon = bodies["Moon"][0]
    out = []
    for y in (years if years is not None else range(1, VARSHA_YEARS + 1)):
        v = varsha.annual(jd, {"Sun": sun, "Ascendant": asc, "Moon": moon}, lat, lon, y, sunrise_before, lagna_at)
        ls = int(v["lagna"] // 30)
        out.append({
            "year": y, "varsha_pravesh": loc(v["jd"]), "next_pravesh": loc(v["jd_next"]),
            "day_birth": v["day_birth"],
            "lagna": {"sign": SIGNS[ls], "degree": dms(v["lagna"] % 30), "longitude": round(v["lagna"], 4)},
            "positions": {p: {"sign": SIGNS[int(l // 30)], "degree": dms(l % 30), "longitude": round(l, 4),
                              "house": (int(l // 30) - ls) % 12 + 1,
                              "retrograde": r and p not in ("Rahu", "Ketu")} for p, (l, r) in v["positions"].items()},
            "muntha": {"sign": SIGNS[v["muntha"]], "house": v["muntha_house"], "lord": varsha.LORD[v["muntha"]]},
            "panchadhikari": [{"office": o, "graha": p} for o, p in v["panchadhikari"]],
            "candidates": v["candidates"], "year_lord": v["year_lord"],
            "pancha_vargiya": v["pancha_vargiya"], "harsha_bala": v["harsha"],
            "patyayini": [{"lord": x["lord"], "start": loc(x["start"]), "end": loc(x["end"])} for x in v["patyayini"]],
            "mudda": [{"lord": md, "start": loc(max(a, v["jd"])), "end": loc(min(b, v["jd_next"])),
                       "antardashas": [{"lord": ad, "start": loc(max(x, v["jd"])), "end": loc(min(y, v["jd_next"]))}
                                       for ad, x, y in ads if y > v["jd"] and x < v["jd_next"]]}
                      for md, a, b, ads in v["mudda"]]})
    return {"method": "Tajaka (Neelakanthi): solar return to the natal sidereal Sun, cast for the birth place; "
                      "year lord = strongest Panchadhikari (Pancha-vargiya bala) aspecting the Varsha Lagna; "
                      "Pancha-vargiya with positional Tajaka friendship and Harsha bala as Parashara's Light; "
                      "Patyayini and Mudda over the year to the next Varsha Pravesh", "available_years": [1, VARSHA_YEARS],
            "years": out}


def dasha_at_birth(moon_lon, birth):
    v = vimshottari(moon_lon, birth)
    d = birth.strftime("%Y-%m-%d")
    md = next(x for x in v if x["start"] <= d < x["end"])
    ad = next(x for x in md["antardashas"] if x["start"] <= d < x["end"])
    pd = next(x for x in ad["pratyantars"] if x["start"] <= d < x["end"])
    span = 360 / 27
    left = (1 - (moon_lon % span) / span) * DASHA_YEARS[md["mahadasha"]]
    y = int(left); m = int((left - y) * 12); dd = int(round(((left - y) * 12 - m) * 30))
    if dd == 30: m, dd = m + 1, 0
    return {"periods": f'{md["mahadasha"]}-{ad["antardasha"]}-{pd["pratyantar"]}',
            "balance": f'{md["mahadasha"]} {y}y {m}m {dd}d'}


def compute(name, date, time, tz, lat, lon, true_node=True, mean_obliquity=True, mode="pl", varsha_years=None):
    """mode 'pl' (master, matches Parashara's Light) or 'jhora' (reproduces Jagannatha Hora's numbers)."""
    local = datetime.strptime(f"{date} {time}", "%Y-%m-%d %H:%M:%S" if time.count(":") == 2 else "%Y-%m-%d %H:%M")
    utc = local - timedelta(hours=tz)
    jd = swe.julday(utc.year, utc.month, utc.day,
                    utc.hour + utc.minute / 60 + utc.second / 3600)
    if os.path.isdir(EPHE_DIR): swe.set_ephe_path(EPHE_DIR)   # per call: Swiss Ephemeris settings are per thread
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    flags = swe.FLG_SWIEPH | swe.FLG_SIDEREAL | swe.FLG_SPEED
    ayan = swe.get_ayanamsa_ex_ut(jd, swe.FLG_SWIEPH)[1]   # true ayanamsa (with nutation)
    if mode == "jhora":
        # JHora: geometric positions on the mean equinox, ayanamsa = Lahiri (mean) - 56.1"
        # (calibrated on a reference chart, 19 Nov 2026), Lagna with the true obliquity
        ayan = swe.get_ayanamsa_ut(jd) - JHORA_AYAN_OFFSET / 3600
        mean_obliquity = False

    # Lagna and MC: tropical ARMC, mean obliquity (as Parashara's Light), minus true ayanamsa
    nut = swe.calc_ut(jd, swe.ECL_NUT)[0]
    armc = swe.houses(jd, lat, lon, b"W")[1][2]
    eps = nut[1] if mean_obliquity else nut[0]
    _, ascmc = swe.houses_armc(armc, lat, eps, b"W")
    asc, mc = (ascmc[0] - ayan) % 360, (ascmc[1] - ayan) % 360
    asc_sign = int(asc // 30)

    bodies, speeds = {}, {}
    for pname, pid in PLANETS:
        if mode == "jhora":
            xx = list(swe.calc_ut(jd, pid, swe.FLG_SWIEPH | swe.FLG_SPEED | swe.FLG_TRUEPOS | swe.FLG_NONUT)[0])
            xx[0] = (xx[0] - ayan) % 360
        else:
            xx, _ = swe.calc_ut(jd, pid, flags)
        bodies[pname] = (xx[0], xx[3] < 0)
        speeds[pname] = xx[3]
    node_id = swe.TRUE_NODE if true_node else swe.MEAN_NODE
    if mode == "jhora":
        xx = list(swe.calc_ut(jd, node_id, swe.FLG_SWIEPH | swe.FLG_SPEED)[0])
        xx[0] = (xx[0] - ayan) % 360
    else:
        xx, _ = swe.calc_ut(jd, node_id, flags)
    bodies["Rahu"] = (xx[0], True)
    bodies["Ketu"] = ((xx[0] + 180) % 360, True)
    speeds["Rahu"] = speeds["Ketu"] = xx[3]
    sign_of = {p: int(v[0] // 30) for p, v in bodies.items()}

    points = [("Ascendant", asc)] + [(p, v[0]) for p, v in bodies.items()]
    rows = []
    for pname, (plon, retro) in [("Ascendant", (asc, False))] + list(bodies.items()):
        sign = int(plon // 30)
        nk, pada, nlord = nak(plon)
        vs = {f"D{n}": SIGNS[varga(plon, n)] for n in VARGA_NUMS}
        rows.append({
            "body": pname, "longitude": round(plon, 4), "sign": SIGNS[sign],
            "degree": dms(plon % 30), "house": (sign - asc_sign) % 12 + 1,
            "nakshatra": nk, "pada": pada, "nakshatra_lord": nlord,
            "retrograde": retro and pname not in ("Rahu", "Ketu"),
            "dignity": dignity(pname, plon),
            "status": status(pname, plon, sign_of),
            "speed": (("-" if speeds[pname] < 0 else "") + dms(abs(speeds[pname]))) if pname in speeds else None,
            "vargottama": vs["D1"] == vs["D9"],
            "D9": vs["D9"], "D10": vs["D10"],      # kept for older readers
            "vargas": vs})

    # Jaimini chara karakas, 7-karaka scheme (Sun..Saturn), by degree in sign
    names7 = [p for p, _ in PLANETS]
    order = sorted(names7, key=lambda p: bodies[p][0] % 30, reverse=True)
    labels = ["Atmakaraka", "Amatyakaraka", "Bhratrikaraka", "Matrikaraka",
              "Putrakaraka", "Gnatikaraka", "Darakaraka"]
    karakas = dict(zip(labels, order))

    houses = []
    for h in range(12):
        s = (asc_sign + h) % 12
        houses.append({"house": h + 1, "sign": SIGNS[s], "lord": SIGN_LORD[s],
                       "occupants": [r["body"] for r in rows[1:]
                                     if r["house"] == h + 1]})

    # ---- special points
    sun, moon = bodies["Sun"][0], bodies["Moon"][0]
    rahu = bodies["Rahu"][0]
    bp = (rahu + ((moon - rahu) % 360) / 2) % 360
    sr = sunrise_before(jd, lat, lon)
    if mode == "jhora":
        sun_sr = (swe.calc_ut(sr, swe.SUN, swe.FLG_SWIEPH | swe.FLG_TRUEPOS | swe.FLG_NONUT)[0][0] - ayan) % 360
    else:
        sun_sr = swe.calc_ut(sr, swe.SUN, flags)[0][0]
    hours = (jd - sr) * 24
    hora_lagna = (sun_sr + hours * 30) % 360
    sun_mod = [0, 240, 120][sign_of["Sun"] % 3]
    pranapada = (sun + sun_mod + hours * 300) % 360
    t_ang = (moon - sun) % 360
    t_no = int(t_ang // 12) + 1
    t_in = (t_no - 1) % 15 + 1
    yogi_pt = (sun + moon + 93 + 1 / 3) % 360
    avayogi_pt = (yogi_pt + 186 + 2 / 3) % 360

    bhava_lagna = (sun_sr + hours * 15) % 360
    ghati_lagna = (sun_sr + hours * 75) % 360
    frac = (moon % (360 / 27)) / (360 / 27)
    sree_lagna = (asc + frac * 360) % 360

    def lagna_at(j):
        nut_ = swe.calc_ut(j, swe.ECL_NUT)[0]
        armc_ = swe.houses(j, lat, lon, b"W")[1][2]
        ay = (swe.get_ayanamsa_ut(j) - JHORA_AYAN_OFFSET / 3600) if mode == "jhora" \
            else swe.get_ayanamsa_ex_ut(j, swe.FLG_SWIEPH)[1]
        return (swe.houses_armc(armc_, lat, nut_[0] if mode == "jhora" else nut_[1], b"W")[1][0] - ay) % 360
    gulika, mandi = gulika_mandi(sr, jd, lat, lon, tz, lagna_at)

    padas = {}
    for h in range(12):
        s_ = (asc_sign + h) % 12
        padas[f"A{h + 1}"] = SIGNS[arudha(s_, sign_of[SIGN_LORD[s_]])]
    ak = karakas["Atmakaraka"]
    karakamsha = varga(bodies[ak][0], 9)
    ak_sign = sign_of[ak]
    maheshwara = SIGN_LORD[(ak_sign + 7) % 12]
    aspects = []
    names9 = list(bodies)
    for i, a_ in enumerate(names9):
        for b_ in names9[i + 1:]:
            if rashi_drishti(sign_of[a_], sign_of[b_]): aspects.append(f"{a_}-{b_}")

    mad, start = sripati(asc, mc)
    bhavas = []
    for i in range(12):
        bhavas.append({"bhava": i + 1, "start": sign_dms(start[i]), "middle": sign_dms(mad[i]),
                       "end": sign_dms(start[(i + 1) % 12]),
                       "planets": [p for p, v in bodies.items()
                                   if in_arc(v[0], start[i], start[(i + 1) % 12])]})
    moon_sign = sign_of["Moon"]
    chandra = []
    for h in range(12):
        s_ = (moon_sign + h) % 12
        chandra.append({"house": h + 1, "sign": SIGNS[s_],
                        "occupants": [p for p in bodies if sign_of[p] == s_]})

    # tithi at sunrise (Hindu day) drives tithi shunya, as Deva Guru does
    if mode == "jhora":
        moon_sr = (swe.calc_ut(sr, swe.MOON, swe.FLG_SWIEPH | swe.FLG_TRUEPOS | swe.FLG_NONUT)[0][0] - ayan) % 360
    else:
        moon_sr = swe.calc_ut(sr, swe.MOON, flags)[0][0]
    t_sr = int(((moon_sr - sun_sr) % 360) // 12) + 1
    t_sr_in = (t_sr - 1) % 15 + 1
    graha_info = grahainfo.compute(
        jd, {"Ascendant": asc, **{p: v[0] for p, v in bodies.items()}}, speeds,
        {p: v[1] for p, v in bodies.items()},
        {"number": t_sr, "name": ("Purnima" if t_sr == 15 else "Amavasya" if t_sr == 30 else TITHIS[t_sr_in - 1]),
         "paksha": "Shukla" if t_sr <= 15 else "Krishna"},
        DAGDHA[t_sr_in] if t_sr not in (15, 30) else [], sign_dms=sign_dms)

    special = {
        "bhrigu_bindu": {"longitude": round(bp, 4), "position": sign_dms(bp),
                         "nakshatra": nak(bp)[0], "vargas": {f"D{n}": SIGNS[varga(bp, n)] for n in VARGA_NUMS}},
        "sunrise_local": (datetime(2000, 1, 1) + timedelta(hours=((sr + 0.5 + tz / 24) % 1) * 24)).strftime("%H:%M:%S"),
        "tithi": {"number": t_no, "name": ("Purnima" if t_no == 15 else "Amavasya" if t_no == 30 else TITHIS[t_in - 1]),
                  "paksha": "Shukla" if t_no <= 15 else "Krishna"},
        "hora_lagna": sign_dms(hora_lagna),
        "pranapada_lagna": sign_dms(pranapada),
        "bhava_lagna": sign_dms(bhava_lagna),
        "ghati_lagna": sign_dms(ghati_lagna),
        "sree_lagna": sign_dms(sree_lagna),
        "gulika": sign_dms(gulika),
        "mandi": sign_dms(mandi),
        "varnada_lagna": SIGNS[varnada(asc_sign, int(hora_lagna // 30))],
        "arudha_lagna": padas["A1"], "upapada": padas["A12"], "arudha_padas": padas,
        "karakamsha": SIGNS[karakamsha],
        "yogi": DASHA_ORDER[int(yogi_pt // (360 / 27)) % 9],
        "duplicate_yogi": SIGN_LORD[int(yogi_pt // 30)],
        "avayogi": DASHA_ORDER[int(avayogi_pt // (360 / 27)) % 9],
        "dagdha_rashis": [SIGNS[x] for x in DAGDHA[t_in]],
        "maheshwara": maheshwara,
        "jaimini_aspects": aspects,
    }

    out = {"name": name, "birth_local": f"{date} {time}", "tz": tz,
            "lat": lat, "lon": lon,
            "settings": {"ephemeris": EPHEMERIS, "ayanamsa": "Lahiri (Chitrapaksha)",
                         "ayanamsa_value": dms(ayan),
                         "houses": "Whole sign",
                         "node": "True" if true_node else "Mean",
                         "obliquity": "Mean (Lagna and MC)" if mean_obliquity else "True",
                         "mode": "Parashara's Light (master)" if mode == "pl" else "JHora check mode",
                         "sunrise": "Hindu (disc centre, no refraction)",
                         "vargas": "Parashari (BPHS) for the 16 shodashvargas; "
                                   "JHora defaults for D5/D6/D8/D11; "
                                   "cyclic for D81/D108/D144/D150"},
            "positions": rows, "houses": houses, "chara_karakas": karakas,
            "varga_charts": varga_charts(points),
            "special_points": special,
            "graha_info": graha_info,
            "birth_particulars": panchang(jd, local, tz, lat, lon, bodies["Moon"][0], asc_sign, armc),
            "ashtakavarga": ashtakavarga({**{p: sign_of[p] for p in names7}, "Lagna": asc_sign}),
            "chandra_lagna": chandra,
            "bhava_sripati": {"midheaven": sign_dms(mc), "bhavas": bhavas},
            "strengths": shadbala.compute(jd, lat, lon, tz, {**{p: v[0] for p, v in bodies.items()}, "Ascendant": asc},
                                          asc, mc, ayan, varga, sunrise_before),
            "vimshottari": vimshottari(bodies["Moon"][0], local),
            "dasha_at_birth": dasha_at_birth(bodies["Moon"][0], local),
            "yogini_dasha": yogini(bodies["Moon"][0], local),
            "nadi_progression": nadi.nadi_progression(bodies, local),
            "varshaphala": varshaphala(jd, bodies, asc, lat, lon, tz, lagna_at, varsha_years),
            "pancha_pakshi": pakshi.natal(jd, bodies["Moon"][0], lat, lon, tz),
            "nava_tara": nava_tara(rows),
            "chara_dasha": chara_dasha(sign_of, {p: v[0] % 30 for p, v in bodies.items()}, asc_sign, local),
            "kp": {**kp.compute(jd, lat, lon, local, (int(sr + tz / 24 + 0.5) + 1) % 7),
                   "aspects": western.natal(jd, lat, lon, "true" if true_node else "mean")}}
    j = jaimini.analyse(out)
    if j: out["jaimini"] = j
    return out


def summary(c):
    L = [f"{c['name']} — {c['birth_local']} (UTC{c['tz']:+}), "
         f"{c['lat']}N {c['lon']}E",
         f"Ayanamsa {c['settings']['ayanamsa']} = {c['settings']['ayanamsa_value']}, "
         f"{c['settings']['houses']} houses, {c['settings']['node']} node", ""]
    L.append(f"{'Body':10}{'Sign':12}{'Deg':12}{'H':>3}  {'Nakshatra':18}{'Pd':>2}  "
             f"{'D9':12}{'D10':12}Notes")
    for r in c["positions"]:
        notes = ", ".join(x for x in [("R" if r["retrograde"] else ""), r["dignity"],
                                      ("Vargottama" if r["vargottama"] else "")] if x)
        L.append(f"{r['body']:10}{r['sign']:12}{r['degree']:12}{r['house']:>3}  "
                 f"{r['nakshatra']:18}{r['pada']:>2}  {r['D9']:12}{r['D10']:12}{notes}")
    L.append("")
    L.append("Vargas (sign of each body):")
    ab = {s: a for s, a in zip(SIGNS, SIGN_ABBR)}
    short = {"Ascendant": "Asc"}
    heads = [r["body"] for r in c["positions"]]
    L.append(f"{'':6}" + "".join(f"{short.get(h, h[:3]):>5}" for h in heads))
    for n in VARGA_NUMS:
        k = f"D{n}"
        L.append(f"{k:6}" + "".join(f"{ab[r['vargas'][k]]:>5}" for r in c["positions"]))
    L.append("")
    L.append("Chara karakas (7): " + ", ".join(f"{k[:-6] if k.endswith('karaka') else k}={v}"
                                               for k, v in c["chara_karakas"].items()))
    L.append("")
    g = c["strengths"]["graha"]
    L.append("Shadbala (virupas):")
    L.append(f"{'':12}" + "".join(f"{p[:3]:>9}" for p in g))
    for k in ("sthana", "dig", "kala", "chesta", "naisargika", "drig", "total", "rupas", "ratio", "rank"):
        L.append(f"{k:12}" + "".join(f"{g[p][k]:>9}" for p in g))
    L.append("")
    cd = c["chara_dasha"]
    L.append(f"Chara dasha ({cd['direction']}):")
    for d in cd["mahadashas"]:
        L.append(f"  {d['sign']:12} {d['years']:>2}y  {d['start']} → {d['end']}  (lord {d['lord']}, cycle {d['cycle']})")
    L.append("")
    L.append("Yogini dasha:")
    for d in c["yogini_dasha"]["mahadashas"][:9]:
        L.append(f"  {d['yogini']:9} ({d['lord']:7}) {d['start']} → {d['end']}")
    L.append("")
    vy = [v for v in c["varshaphala"]["years"] if v["year"] in (40, 41, 42)]
    if vy:
        L.append("Varshaphala:")
        for v in vy:
            L.append(f"  {v['varsha_pravesh'].replace('T', ' ')}  Lagna {v['lagna']['sign']} {v['lagna']['degree']}  "
                     f"Muntha {v['muntha']['sign']}  Year lord {v['year_lord']}")
        L.append("")
    L.append("Vimshottari mahadashas:")
    for d in c["vimshottari"]:
        L.append(f"  {d['mahadasha']:8} {d['start']} → {d['end']}")
    gi = c["graha_info"]
    L.append("Graha info:")
    for b, x in gi["grahas"].items():
        L.append(f"  {b:<10} gana {x['gana']:<9} (Lagna {x['gana_from_lagna']:<9}) amsa {x['amsa']} hoda {x['hoda']:<4} "
                 f"D9 {x['devata']['D9']:<9} " + (", ".join(x["flags"]) or "-"))
    L.append("  Aprakasa: " + "; ".join(f"{k} {v}" for k, v in gi["aprakasa"].items()))
    return "\n".join(L)


if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    c = compute(a[0], a[1], a[2], float(a[3]), float(a[4]), float(a[5]),
                true_node="--mean-node" not in sys.argv,
                mean_obliquity="--true-obliquity" not in sys.argv,
                mode="jhora" if "--jhora" in sys.argv else "pl")
    os.makedirs("charts", exist_ok=True)
    out = os.path.join("charts", f"{a[0].replace(' ', '_')}{'_jhora' if '--jhora' in sys.argv else ''}_chart.json")
    with open(out, "w") as f:
        json.dump(c, f, indent=2, ensure_ascii=False)
    print(summary(c))
    print(f"\nSaved {out}")
