"""Graha info extras (Deva Guru style): per-body flags and attributes.

Checked against Deva Guru's Graha Info panel for a reference chart (2 Dec 2026).
Rules and their sources are written next to each table.
"""
import os, sys
import swisseph as swe
# Arcchit's private research (grihalok/griha-lok-research), downloaded at build time into research/ (16 Dec 2026)
_RESEARCH = os.environ.get("GL_RESEARCH") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "research")
if os.path.isdir(_RESEARCH) and _RESEARCH not in sys.path:
    sys.path.append(_RESEARCH)
try:
    import nadiamsa as _nadi
except ImportError:                       # pragma: no cover - without the private research the D150 names are left out
    _nadi = None

SIGN_ABBR = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"]
NAK_SPAN = 360 / 27
PADA_SPAN = NAK_SPAN / 4

# ---- nakshatra gana (Deva / Manushya / Rakshasa), Ashwini..Revati
GANA = "DMRMDMDDRRMMDRDRDRRMMDRRMMD"
GANA_NAME = {"D": "Deva", "M": "Manushya", "R": "Rakshasa"}

# ---- Hoda (Avakahada) chakra: 4 syllables per nakshatra, Ashwini..Revati
HODA = """chu che cho la|li lu le lo|a i u e|o va vi vu|ve vo ka ki|ku gha nga chha|
ke ko ha hi|hu he ho da|di du de do|ma mi mu me|mo ta ti tu|te to pa pi|pu sha na tha|
pe po ra ri|ru re ro ta|ti tu te to|na ni nu ne|no ya yi yu|ye yo bha bhi|bhu dha pha dha|
be bo ja ji|ju je jo gha|ga gi gu ge|go sa si su|se so da di|du tha jha na|de do cha chi"""
HODA = [n.split() for n in HODA.replace("\n", "").split("|")]

MRITYU_ORB = 20 / 60   # degrees either side of the exact point N°00' (decided 2 Dec 2026)
# ---- Mrityu bhaga: exact point N°00' of the sign, flagged within MRITYU_ORB either side. Jataka Parijata 1.57 / Sarvartha Chintamani;
# Phaladeepika differs only for the Moon. Table as published by P.V.R. Narasimha Rao (SJC, 2005).
MRITYU = {
    "Sun":       [20, 9, 12, 6, 8, 24, 16, 17, 22, 2, 3, 23],
    "Moon":      [8, 25, 22, 22, 21, 1, 4, 23, 18, 20, 20, 10],
    "Mars":      [19, 28, 25, 23, 29, 28, 14, 21, 2, 15, 11, 6],
    "Mercury":   [15, 14, 13, 12, 8, 18, 20, 10, 21, 22, 7, 5],
    "Jupiter":   [19, 29, 12, 27, 6, 4, 13, 10, 17, 11, 15, 28],
    "Venus":     [28, 15, 11, 17, 10, 13, 4, 6, 27, 12, 29, 19],
    "Saturn":    [10, 4, 7, 9, 12, 16, 3, 18, 28, 14, 13, 15],
    "Rahu":      [14, 13, 12, 11, 24, 23, 22, 21, 10, 20, 18, 8],
    "Ketu":      [8, 18, 20, 10, 21, 22, 23, 24, 11, 12, 13, 14],
    "Mandi":     [23, 24, 11, 12, 13, 14, 8, 18, 20, 10, 21, 22],
    "Ascendant": [1, 9, 22, 22, 25, 2, 4, 23, 18, 20, 24, 10],
}
MRITYU_MOON_PD = [26, 12, 13, 25, 24, 11, 26, 14, 13, 25, 5, 12]   # Phaladeepika

# ---- Pushkara bhaga (Jataka Parijata): one degree per sign, same Nth-degree reading as Mrityu bhaga
PUSHKARA_BHAGA = [21, 14, 18, 8, 19, 9, 24, 11, 23, 14, 19, 9]
# ---- Pushkara navamsa: navamsa numbers (1-9) within the sign, by element
PUSHKARA_AMSA = {0: (7, 9), 1: (3, 5), 2: (6, 8), 3: (1, 3)}   # fire, earth, air, water

# ---- combustion orbs (degrees from the Sun); retrograde Mercury and Venus use the smaller orb
COMBUST = {"Moon": 12, "Mars": 17, "Mercury": (14, 12), "Jupiter": 11, "Venus": (10, 8), "Saturn": 15}
MEAN_MOTION = {"Sun": 0.985647, "Moon": 13.176358, "Mars": 0.524033, "Mercury": 0.985647,
               "Jupiter": 0.083091, "Venus": 0.985647, "Saturn": 0.033460, "Rahu": 0.052954}
SANDHI_ORB = 0.5   # degrees either side of a sign / nakshatra boundary (matches Deva Guru on the reference chart)

# ---- amsa devatas (BPHS ch.6). Every table below was checked on all 10 bodies of the reference chart.
NAK_DEITY = ["Ashwini Kumaras", "Yama", "Agni", "Brahma", "Chandra", "Rudra", "Aditi", "Brihaspati",
             "Sarpa", "Pitri", "Bhaga", "Aryaman", "Surya", "Tvashta", "Vayu", "Indragni", "Mitra",
             "Indra", "Nirriti", "Apah", "Vishvedeva", "Vishnu", "Vasu", "Varuna", "Ajaikapada",
             "Ahirbudhnya", "Pushan"]
D10_GODS = ["Indra", "Agni", "Yama", "Rakshasa", "Varuna", "Vayu", "Kubera", "Ishana", "Brahma", "Ananta"]
D20_ODD = ["Kali", "Gauri", "Jaya", "Lakshmi", "Vijaya", "Vimala", "Sati", "Tara", "Jwalamukhi", "Sveta",
           "Lalita", "Bagalamukhi", "Pratyangira", "Shachi", "Raudri", "Bhavani", "Varada", "Jaya",
           "Tripura", "Sumukhi"]
D20_EVEN = ["Daya", "Megha", "Chhinnamasta", "Pishachini", "Dhumavati", "Matangi", "Bala", "Bhadra",
            "Aruna", "Anala", "Pingala", "Chuchchuka", "Ghora", "Varahi", "Vaishnavi", "Sita",
            "Bhuvaneshi", "Bhairavi", "Mangala", "Aparajita"]
D24_GODS = ["Skanda", "Parashudhara", "Anala", "Vishvakarma", "Bhaga", "Mitra", "Maya", "Antaka",
            "Vrishadhvaja", "Govinda", "Madana", "Bhima"]
D40_GODS = ["Vishnu", "Chandra", "Marichi", "Tvashta", "Dhata", "Shiva", "Surya", "Yama", "Yaksha",
            "Gandharva", "Kala", "Varuna"]
D60_GODS = ["Ghora", "Rakshasa", "Deva", "Kubera", "Yaksha", "Kinnara", "Bhrashta", "Kulaghna", "Garala",
            "Vahni", "Maya", "Purishaka", "Apampati", "Marutvan", "Kala", "Sarpa", "Amrita", "Indu",
            "Mridu", "Komala", "Heramba", "Brahma", "Vishnu", "Maheshwara", "Deva", "Ardra", "Kalinasha",
            "Kshitisha", "Kamalakara", "Gulika", "Mrityu", "Kala", "Davagni", "Ghora", "Yama", "Kantaka",
            "Sudha", "Amrita", "Purnachandra", "Vishadagdha", "Kulanasha", "Vamshakshaya", "Utpata",
            "Kala", "Saumya", "Komala", "Sheetala", "Karaladamshtra", "Chandramukhi", "Pravina",
            "Kalapavaka", "Dandayudha", "Nirmala", "Saumya", "Krura", "Atisheetala", "Amrita",
            "Payodhi", "Bhramana", "Chandrarekha"]


def devatas(lon):
    s, d = int(lon // 30), lon % 30
    odd = s % 2 == 0                 # Aries = odd sign
    mod = s % 3                      # 0 movable, 1 fixed, 2 dual
    part = lambda n: int(d / (30 / n))
    p30 = [(5, "Agni"), (10, "Vayu"), (18, "Indra"), (25, "Kubera"), (30, "Varuna")]
    if not odd: p30 = [(5, "Varuna"), (12, "Kubera"), (20, "Indra"), (25, "Vayu"), (30, "Agni")]
    d10, d24 = part(10), part(24)
    return {
        "D2": (["Deva", "Pitri"] if odd else ["Pitri", "Deva"])[part(2)],
        "D3": ["Narada", "Agastya", "Durvasa"][(part(3) + mod) % 3],
        "D4": ["Sanaka", "Sananda", "Sanat Kumara", "Sanatana"][part(4)],
        "D7": (lambda L: L[part(7)] if odd else L[6 - part(7)])(
            ["Kshara", "Kshira", "Dadhi", "Ghrita", "Ikshurasa", "Madya", "Shuddhajala"]),
        "D9": ["Deva", "Manushya", "Rakshasa"][(part(9) + mod) % 3],
        "D10": D10_GODS[d10] if odd else D10_GODS[9 - d10],
        "D12": ["Ganesha", "Ashwini Kumaras", "Yama", "Sarpa"][part(12) % 4],
        "D16": (["Brahma", "Vishnu", "Shiva", "Surya"] if odd else ["Surya", "Shiva", "Vishnu", "Brahma"])[part(16) % 4],
        "D20": (D20_ODD if odd else D20_EVEN)[part(20)],
        "D24": D24_GODS[d24 % 12] if odd else D24_GODS[11 - d24 % 12],
        "D27": NAK_DEITY[part(27)],
        "D30": next(g for lim, g in p30 if d < lim),
        "D40": D40_GODS[(part(40) + (0 if odd else 6)) % 12],
        "D45": ["Brahma", "Shiva", "Vishnu"][(part(45) + mod) % 3],
        "D60": D60_GODS[part(60)] if odd else D60_GODS[59 - part(60)],
        "D150": _nadi.nadiamsa(lon)["name"] if _nadi else "",          # Deva Keralam's Nadiamsa name
    }


def nth_degree(d, n):
    return n - 1 <= d < n


def aprakasa(sun):
    dhuma = (sun + 133 + 1 / 3) % 360
    vyati = (360 - dhuma) % 360
    pari = (vyati + 180) % 360
    indra = (360 - pari) % 360
    upa = (indra + 16 + 2 / 3) % 360
    return {"Dhuma": dhuma, "Vyatipata": vyati, "Parivesha": pari, "Indrachapa": indra, "Upaketu": upa}


def compute(jd, lons, speeds, retro, sunrise_tithi, shunya_signs, mandi_lon=None, sign_dms=None):
    """lons: body -> sidereal longitude (incl. 'Ascendant'); speeds: body -> deg/day."""
    eq = {}
    for name, pid in [("Sun", 0), ("Moon", 1), ("Mars", 4), ("Mercury", 2), ("Jupiter", 5),
                      ("Venus", 3), ("Saturn", 6), ("Rahu", swe.TRUE_NODE)]:
        ecl = swe.calc_ut(jd, pid, swe.FLG_SWIEPH)[0]
        equ = swe.calc_ut(jd, pid, swe.FLG_SWIEPH | swe.FLG_EQUATORIAL)[0]
        eq[name] = (ecl[1], equ[1])
    eq["Ketu"] = (-eq["Rahu"][0], -eq["Rahu"][1])

    sun = lons["Sun"]
    lag_nk, moon_nk = int(lons["Ascendant"] // NAK_SPAN), int(lons["Moon"] // NAK_SPAN)
    out = {}
    for body, lon in lons.items():
        s, d = int(lon // 30), lon % 30
        nk = int(lon // NAK_SPAN)
        pada = int((lon % NAK_SPAN) // PADA_SPAN)
        amsa = int(d // (10 / 3)) + 1
        el = s % 4
        flags = []
        info = {"gana": GANA_NAME[GANA[nk]],
                "gana_from_lagna": GANA_NAME[GANA[(nk - lag_nk) % 27]],   # Deva Guru's default column
                "gana_from_moon": GANA_NAME[GANA[(nk - moon_nk) % 27]], "hoda": HODA[nk][pada], "amsa": amsa,
                "devata": devatas(lon), "nadiamsa": _nadi.nadiamsa(lon) if _nadi else None}
        if body in eq:
            info["latitude"] = round(eq[body][0], 4)
            info["declination"] = round(eq[body][1], 4)
        if body in speeds and body != "Ketu":
            mm = MEAN_MOTION.get(body)
            if mm: info["speed_pct"] = round(abs(speeds[body]) / mm * 100 * (1 if body == "Rahu" else (1 if speeds[body] >= 0 else -1)), 1)

        # Pushkara
        pa = amsa in PUSHKARA_AMSA[el]
        pb = nth_degree(d, PUSHKARA_BHAGA[s])
        info["pushkara_amsa"], info["pushkara_bhaga"] = pa, pb
        if pa: flags.append("Pushkara amsa")
        if pb: flags.append("Pushkara bhaga")

        # Mrityu bhaga
        key = body if body in MRITYU else None
        if key:
            jp = MRITYU[key][s]
            pd = MRITYU_MOON_PD[s] if body == "Moon" else jp
            djp, dpd = (d - jp) * 60, (d - pd) * 60            # arc-minutes from the exact point
            in_jp, in_pd = abs(djp) <= MRITYU_ORB * 60, abs(dpd) <= MRITYU_ORB * 60
            info["mrityu_bhaga"] = {"jataka_parijata": jp, "phaladeepika": pd,
                                    "distance_arcmin_jp": round(djp, 1), "distance_arcmin_pd": round(dpd, 1),
                                    "orb_arcmin": round(MRITYU_ORB * 60), "in_jp": in_jp, "in_pd": in_pd}
            if in_jp or in_pd:
                flags.append("Mrityu bhaga" + ("" if in_jp == in_pd else " (JP)" if in_jp else " (Phaladeepika)"))

        # Gandanta: last pada of a water sign, first pada of a fire sign
        g = (s in (3, 7, 11) and d >= 30 - PADA_SPAN) or (s in (0, 4, 8) and d < PADA_SPAN)
        info["gandanta"] = g
        if g: flags.append("Gandanta")
        # Sandhi
        rs = d < SANDHI_ORB or d > 30 - SANDHI_ORB
        x = lon % NAK_SPAN
        ns = (x < SANDHI_ORB or x > NAK_SPAN - SANDHI_ORB) and not rs
        info["rasi_sandhi"], info["nakshatra_sandhi"] = rs, ns
        if rs: flags.append("Rasi sandhi")

        # Tithi shunya (sign void for the tithi at sunrise)
        ts = s in shunya_signs and body != "Ascendant"
        info["tithi_shunya"] = ts
        if ts: flags.append("Tithi shunya")

        # Combustion
        if body in COMBUST:
            orb = COMBUST[body]
            if isinstance(orb, tuple): orb = orb[1] if retro.get(body) else orb[0]
            dist = abs((lon - sun + 180) % 360 - 180)
            info["combust"] = dist <= orb
            info["sun_distance"] = round(dist, 2)
            if dist <= orb: flags.append("Combust")
        out[body] = {"flags": flags, **info}

    # Graha yuddha: two of Mars..Saturn within 1 degree; winner = more northerly (Surya Siddhanta)
    war = ["Mars", "Mercury", "Jupiter", "Venus", "Saturn"]
    for i, a in enumerate(war):
        for b in war[i + 1:]:
            if abs((lons[a] - lons[b] + 180) % 360 - 180) < 1:
                win = a if eq[a][0] > eq[b][0] else b
                for p, q in ((a, b), (b, a)):
                    out[p].setdefault("graha_yuddha", []).append({"with": q, "winner": win})
                    out[p]["flags"].append(f"Graha yuddha with {q} ({'won' if win == p else 'lost'})")

    # Chara karaka replacement: karakas within 1 degree of each other (8-karaka count, Rahu from 30°)
    kd = {p: lons[p] % 30 for p in ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"]}
    kd["Rahu"] = 30 - lons["Rahu"] % 30
    names = list(kd)
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            if abs(kd[a] - kd[b]) < 1:
                for p, q in ((a, b), (b, a)):
                    out[p].setdefault("ck_replacement", []).append(q)
                    if "CK replacement" not in out[p]["flags"]: out[p]["flags"].append("CK replacement")

    apr = {k: (sign_dms(v) if sign_dms else round(v, 4)) for k, v in aprakasa(sun).items()}
    return {"grahas": out, "aprakasa": apr,
            "tithi_shunya": {"tithi_at_sunrise": sunrise_tithi, "signs": [SIGN_ABBR[x] for x in shunya_signs]},
            "notes": {"sandhi_orb_deg": SANDHI_ORB,
                      "gana": "natural gana of the nakshatra; gana_from_lagna / gana_from_moon count the nakshatra from the Lagna's / Moon's nakshatra (Deva Guru shows from Lagna)",
                      "nakshatra_sandhi": "reported as a field, not flagged (Deva Guru does not flag it)",
                      "devata_D60": "BPHS (Santhanam) list; Deva Guru's D60 list differs for 2 of 10 bodies on the reference chart (Jupiter, Venus)",
                      "mrityu_bhaga": "exact point N°00' of the sign, 20' either side",
                      "pushkara_bhaga": "Nth degree = (N-1)° to N°",
                      "ck_replacement": "karakas within 1°, counted on the 8-karaka list with Rahu (30° − degree)",
                      "graha_yuddha_winner": "more northerly ecliptic latitude (Surya Siddhanta)"}}
