"""Shadbala, Bhava Bala and Vimshopaka for chart.py (calibrated on Parashara's Light 9).

Checked against PL's "Shad Bala and Bhava Bala" pages for three reference charts (1 Dec 2026):
  exact (0.01)  Sthana (all 5 parts), Dig, every Kala part (Natonnata, Paksha, Tribhaga, Varsha, Masa,
                Vara, Hora, Ayana), Naisargika, Drig, Sun and Moon Chesta, rank, shad-varga dispositors,
                Bhava Dig / Planets-in / Day-Night
  close         Bhava Drishti within 1 (PL prints whole numbers)
  by decision   Chesta of Mars..Saturn uses the Surya Siddhanta sighra kendra (true Sun minus heliocentric
                planet) / 3, chosen 1 Dec 2026. It matches Deva Guru to 0.1; PL's own method was
                not reproduced, so totals for those planets differ from PL by the Chesta gap.
  open          Vimshopaka Saptavarga differs from PL by up to 2 points.
All values in virupas (60 virupas = 1 rupa).
"""
import math
import swisseph as swe

P7 = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"]
SWE_ID = {"Sun": swe.SUN, "Moon": swe.MOON, "Mars": swe.MARS, "Mercury": swe.MERCURY,
          "Jupiter": swe.JUPITER, "Venus": swe.VENUS, "Saturn": swe.SATURN}
SIGN_LORD = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus",
             "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"]
WEEK = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"]          # 0 = Sunday
CHALDEAN = ["Saturn", "Jupiter", "Mars", "Sun", "Venus", "Mercury", "Moon"]

NATURAL = {
    "Sun": ({"Moon", "Mars", "Jupiter"}, {"Venus", "Saturn"}),
    "Moon": ({"Sun", "Mercury"}, set()),
    "Mars": ({"Sun", "Moon", "Jupiter"}, {"Mercury"}),
    "Mercury": ({"Sun", "Venus"}, {"Moon"}),
    "Jupiter": ({"Sun", "Moon", "Mars"}, {"Mercury", "Venus"}),
    "Venus": ({"Mercury", "Saturn"}, {"Sun", "Moon"}),
    "Saturn": ({"Mercury", "Venus"}, {"Sun", "Moon", "Mars"}),
    "Rahu": ({"Venus", "Saturn", "Mercury"}, {"Sun", "Moon", "Mars"}),
    "Ketu": ({"Mars", "Venus", "Saturn"}, {"Sun", "Moon"})}
OWN = {"Sun": [4], "Moon": [3], "Mars": [0, 7], "Mercury": [2, 5], "Jupiter": [8, 11],
       "Venus": [1, 6], "Saturn": [9, 10], "Rahu": [10], "Ketu": [7]}
MOOLA = {"Sun": (4, 0, 20), "Moon": (1, 3, 30), "Mars": (0, 0, 12), "Mercury": (5, 15, 20),
         "Jupiter": (8, 0, 10), "Venus": (6, 0, 15), "Saturn": (10, 0, 20)}
DEBIL_POINT = {"Sun": 190, "Moon": 213, "Mars": 118, "Mercury": 345, "Jupiter": 275,
               "Venus": 177, "Saturn": 20}
NAISARGIKA = {"Sun": 60.00, "Moon": 51.42, "Venus": 42.84, "Jupiter": 34.26,      # PL: n/7 rupa, 3 decimals
              "Mercury": 25.74, "Mars": 17.16, "Saturn": 8.58}
REQUIRED = {  # PL minimum requirements (virupas): total, sthana, dig, kala, chesta, ayana
    "total": {"Sun": 390, "Moon": 360, "Mars": 300, "Mercury": 420, "Jupiter": 390, "Venus": 330, "Saturn": 300},
    "sthana": {"Sun": 165, "Moon": 133, "Mars": 96, "Mercury": 165, "Jupiter": 165, "Venus": 133, "Saturn": 96},
    "dig": {"Sun": 35, "Moon": 50, "Mars": 30, "Mercury": 35, "Jupiter": 35, "Venus": 50, "Saturn": 30},
    "kala": {"Sun": 112, "Moon": 100, "Mars": 67, "Mercury": 112, "Jupiter": 112, "Venus": 100, "Saturn": 67},
    "chesta": {"Sun": 50, "Moon": 30, "Mars": 40, "Mercury": 50, "Jupiter": 50, "Venus": 30, "Saturn": 40},
    "ayana": {"Sun": 30, "Moon": 40, "Mars": 20, "Mercury": 30, "Jupiter": 30, "Venus": 40, "Saturn": 20}}
KALA_EPOCH = 588479          # civil day number (JDN) PL counts 360-day years and 30-day months from
NATONNATA_SHIFT = 0.46       # degrees of hour angle; empirical, fits 3 PL charts within 0.02
REL_VIRUPA = {2: 22.5, 1: 15, 0: 7.5, -1: 3.75, -2: 1.875}     # saptavargaja: great friend .. great enemy
REL_VIMSHOPAKA = {2: 18, 1: 15, 0: 10, -1: 7, -2: 5}
VIMSHOPAKA_WEIGHTS = {
    "shadvarga": {1: 6, 2: 2, 3: 4, 9: 5, 12: 2, 30: 1},
    "saptavarga": {1: 5, 2: 2, 3: 3, 7: 2.5, 9: 4.5, 12: 2, 30: 1},
    "dashavarga": {1: 3, 2: 1.5, 3: 1.5, 7: 1.5, 9: 1.5, 10: 1.5, 12: 1.5, 16: 1.5, 30: 1.5, 60: 5},
    "shodashavarga": {1: 3.5, 2: 1, 3: 1, 4: .5, 7: .5, 9: 3, 10: .5, 12: .5, 16: 2, 20: .5, 24: .5,
                      27: .5, 30: 1, 40: .5, 45: .5, 60: 4}}

# Special drishti of Saturn, Jupiter and Mars (BPHS ch. 26, Santhanam), r = degrees in the sign-gap.
# Each rises to a full 60 exactly on the special aspect. Confirmed on 3 PL charts (63 targets).
SPECIAL = {
    "Saturn": {2: lambda r: 2 * r, 3: lambda r: 60 - r / 2, 9: lambda r: 30 + r, 10: lambda r: 2 * (30 - r)},
    "Jupiter": {4: lambda r: 45 + r / 2, 5: lambda r: 60 - r, 8: lambda r: 45 + r / 2, 9: lambda r: 60 - r},
    "Mars": {3: lambda r: 15 + 1.5 * r, 4: lambda r: 60 - r, 7: lambda r: 60, 8: lambda r: 60 - r},
}


def _arc(a, b):
    """Shortest angular distance between two longitudes (0..180)."""
    return abs((a - b + 180) % 360 - 180)


def compound_rel(a, b, sign_of):
    """Panchadha relationship of a towards b: +2 great friend .. -2 great enemy."""
    fr, en = NATURAL[a]
    nat = 1 if b in fr else -1 if b in en else 0
    d = (sign_of[b] - sign_of[a]) % 12 + 1
    return nat + (1 if d in (2, 3, 4, 10, 11, 12) else -1)


def base_drishti(x):
    """General sphuta drishti (BPHS) of an aspect at angle x (aspected minus aspecting)."""
    x %= 360
    if 30 <= x < 60: return (x - 30) / 2
    if 60 <= x < 90: return x - 45
    if 90 <= x < 120: return 30 + (120 - x) / 2
    if 120 <= x < 150: return 150 - x
    if 150 <= x < 180: return (x - 150) * 2
    if 180 <= x < 300: return (300 - x) / 2
    return 0.0


def drishti(q, x):
    """Aspect value (virupas) cast by planet q on a point x degrees ahead of it."""
    x %= 360
    h, r = int(x // 30) + 1, x % 30
    f = SPECIAL.get(q, {}).get(h)
    return f(r) if f else base_drishti(x)


def drig_on(point, lon, malefics):
    """PL drig: (benefic - malefic)/4, Jupiter and Mercury added in full."""
    ben = mal = full = 0.0
    for q in P7:
        if q not in lon or lon[q] == point: continue
        v = drishti(q, point - lon[q])
        if q in ("Jupiter", "Mercury"): full += v
        elif q in malefics: mal += v
        else: ben += v
    return (ben - mal) / 4 + full


def _declination(sayana, eps):
    return math.degrees(math.asin(math.sin(math.radians(eps)) * math.sin(math.radians(sayana))))


def _elong(j):
    return (swe.calc_ut(j, swe.MOON)[0][0] - swe.calc_ut(j, swe.SUN)[0][0]) % 360


def _new_moon_before(j):
    lo = j - _elong(j) / 12.19 - 1.5
    while _elong(lo) < 300: lo -= 1
    hi = lo + 3
    while _elong(hi) > 60: hi += 0.5
    for _ in range(60):
        m = (lo + hi) / 2
        if _elong(m) > 180: lo = m
        else: hi = m
    return hi


def compute(jd, lat, lon_geo, tz, lon, asc, mc, ayan, varga, sunrise_before, chesta_method="surya_siddhanta"):
    """lon: sidereal longitudes for Sun..Saturn, Rahu, Ketu, Ascendant. varga(lon, n) -> sign index."""
    sign_of = {p: int(v // 30) for p, v in lon.items()}
    eps = swe.calc_ut(jd, swe.ECL_NUT)[0][0]
    sayana = {p: (lon[p] + ayan) % 360 for p in P7}

    # ---------------- sunrise, sunset, day or night
    fl = swe.BIT_HINDU_RISING
    sr = sunrise_before(jd, lat, lon_geo)
    ss = swe.rise_trans(sr, swe.SUN, swe.CALC_SET | fl, (lon_geo, lat, 0))[1][0]
    nsr = swe.rise_trans(ss, swe.SUN, swe.CALC_RISE | fl, (lon_geo, lat, 0))[1][0]
    day_birth = sr <= jd < ss
    TWI = 2 / 60                                     # 2 ghatis (48 min) either side of sunrise and sunset
    twilight = min(abs(jd - sr), abs(jd - ss), abs(jd - nsr)) < TWI
    vara = WEEK[int(sr + tz / 24 + 1.5) % 7]
    vara_at = lambda j: WEEK[int(sunrise_before(j, lat, lon_geo) + tz / 24 + 1.5) % 7]

    # ---------------- Sthana bala
    def uccha(p): return _arc(lon[p], DEBIL_POINT[p]) / 3

    def saptavargaja(p):
        tot = 0.0
        for n in (1, 2, 3, 7, 9, 12, 30):
            s = varga(lon[p], n)
            ms, a, b = MOOLA[p]
            if n == 1 and s == ms and a <= lon[p] % 30 < b: tot += 45
            elif s in OWN[p]: tot += 30
            else: tot += REL_VIRUPA[compound_rel(p, SIGN_LORD[s], sign_of)]
        return tot

    def ojayugma(p):
        t = 0
        for n in (1, 9):
            odd = varga(lon[p], n) % 2 == 0
            t += 15 if (odd != (p in ("Moon", "Venus"))) else 0
        return t

    def kendradi(p):
        h = (sign_of[p] - sign_of["Ascendant"]) % 12 + 1
        return 60 if h in (1, 4, 7, 10) else 30 if h in (2, 5, 8, 11) else 15

    def drekkana(p):
        want = {"Sun": 0, "Mars": 0, "Jupiter": 0, "Mercury": 1, "Saturn": 1, "Moon": 2, "Venus": 2}[p]
        return 15 if int((lon[p] % 30) // 10) == want else 0

    # ---------------- Dig bala (from the actual Lagna and MC)
    strong = {"Sun": mc, "Mars": mc, "Jupiter": asc, "Mercury": asc,
              "Moon": (mc + 180) % 360, "Venus": (mc + 180) % 360, "Saturn": (asc + 180) % 360}

    # ---------------- Kala bala
    # Sun's hour angle (apparent time), noon taken NATONNATA_SHIFT degrees later, as PL
    ra = swe.calc_ut(jd, swe.SUN, swe.FLG_EQUATORIAL)[0][0]
    hour_angle = ((swe.sidtime(jd) * 15 + lon_geo - ra - NATONNATA_SHIFT) + 180) % 360 - 180
    day_val = 60 * (1 - abs(hour_angle) / 180)
    e = (lon["Moon"] - lon["Sun"]) % 360
    elong = min(e, 360 - e)
    waxing = e < 180
    if day_birth:
        tri_lord = ["Mercury", "Sun", "Saturn"][min(int((jd - sr) / ((ss - sr) / 3)), 2)]
    else:
        tri_lord = ["Moon", "Venus", "Mars"][min(int((jd - ss) / ((nsr - ss) / 3)), 2)]
    hora_lord = CHALDEAN[(CHALDEAN.index(vara) + int((jd - sr) * 24)) % 7]
    # Year and month lords: weekday of the first day of the current 360-day year and 30-day month,
    # counted in civil days (from sunrise) from day 588479 (Kali epoch + 13), as PL does
    day_no = int(sr + tz / 24 + 0.5) - KALA_EPOCH
    abda_lord = WEEK[(KALA_EPOCH + (day_no // 360) * 360 + 1) % 7]
    masa_lord = WEEK[(KALA_EPOCH + (day_no // 30) * 30 + 1) % 7]

    def ayana(p):
        d = 24 * math.sin(math.radians(sayana[p]))          # PL: kranti = 24 x sin(sayana longitude)
        if p == "Mercury": return (24 + abs(d)) / 48 * 60
        if p in ("Moon", "Saturn"): return (24 - d) / 48 * 60
        return (24 + d) / 48 * 60

    # ---------------- Chesta bala
    def chesta(p):
        if p == "Sun": return ayana("Sun")
        if p == "Moon": return elong / 3
        sun_true = swe.calc_ut(jd, swe.SUN)[0][0]
        helio = swe.calc_ut(jd, SWE_ID[p], swe.FLG_HELCTR)[0][0]
        if p in ("Mercury", "Venus"): k = helio - sun_true
        else: k = sun_true - helio
        return _arc(k, 0) / 3

    malefics = {"Sun", "Mars", "Saturn"} | (set() if waxing else {"Moon"})
    lon7 = {p: lon[p] for p in P7}

    graha = {}
    for p in P7:
        st = {"uccha": uccha(p), "saptavargaja": saptavargaja(p), "ojayugma": ojayugma(p),
              "kendradi": kendradi(p), "drekkana": drekkana(p)}
        kl = {"natonnata": 60.0 if p == "Mercury" else day_val if p in ("Sun", "Jupiter", "Venus") else 60 - day_val,
              "paksha": elong / 3 if p in ("Moon", "Mercury", "Jupiter", "Venus") else 60 - elong / 3,
              "tribhaga": 60.0 if p in (tri_lord, "Jupiter") else 0.0,
              "varsha": 15.0 if p == abda_lord else 0.0, "masa": 30.0 if p == masa_lord else 0.0,
              "vara": 45.0 if p == vara else 0.0, "hora": 60.0 if p == hora_lord else 0.0,
              "ayana": ayana(p), "yuddha": 0.0}
        six = {"sthana": sum(st.values()), "dig": _arc(lon[p], (strong[p] + 180) % 360) / 3,
               "kala": sum(kl.values()), "chesta": chesta(p), "naisargika": NAISARGIKA[p],
               "drig": drig_on(lon[p], lon7, malefics)}
        total = sum(six.values())
        # Ishta / Kashta as PL prints them: (Uccha + Chesta) / 2, Kashta = 60 - Ishta;
        # for the Sun PL uses its sayana arc from Capricorn 0 / 3 as the Chesta here
        ch_i = _arc(sayana["Sun"], 270) / 3 if p == "Sun" else six["chesta"]
        ishta = (st["uccha"] + ch_i) / 2
        graha[p] = {"sthana_parts": {k: round(v, 2) for k, v in st.items()},
                    "kala_parts": {k: round(v, 2) for k, v in kl.items()},
                    **{k: round(v, 2) for k, v in six.items()},
                    "total": round(total, 2), "rupas": round(total / 60, 2),
                    "required": REQUIRED["total"][p], "ratio": round(total / REQUIRED["total"][p], 2),
                    "ratios": {k: round((six[k] if k != "ayana" else kl["ayana"]) / REQUIRED[k][p], 2)
                               for k in ("sthana", "dig", "kala", "chesta", "ayana")},
                    "ishta_phala": round(ishta, 2), "kashta_phala": round(60 - ishta, 2)}
    for rank, p in enumerate(sorted(P7, key=lambda q: -graha[q]["total"] / REQUIRED["total"][q]), 1):   # PL ranks by % of required
        graha[p]["rank"] = rank

    # ---------------- Bhava bala (bhava madhya = Lagna degree in each sign)
    deg = asc % 30
    nara, quad, water, keeta = [2, 5, 6, 10], [0, 1, 4], [11], [3, 7]
    sirsho, prishto = [2, 4, 5, 6, 7, 10], [0, 1, 3, 8, 9]
    bhavas = []
    for h in range(12):
        s = (sign_of["Ascendant"] + h) % 12
        if s == 8: cls = "nara" if deg < 15 else "chatushpada"
        elif s == 9: cls = "chatushpada" if deg < 15 else "jalachara"
        else: cls = ("nara" if s in nara else "chatushpada" if s in quad else
                     "jalachara" if s in water else "keeta")
        weak = {"nara": 7, "chatushpada": 4, "jalachara": 10, "keeta": 1}[cls]
        dist = abs(h + 1 - weak); dist = min(dist, 12 - dist)
        occ = [p for p in P7 if sign_of[p] == s]
        planets_in = sum(60 for p in occ if p in ("Jupiter", "Mercury")) - \
            sum(60 for p in occ if p in ("Saturn", "Mars", "Sun"))
        if twilight: dn = 15 if s == 11 else 0                 # sandhya: ubhayodaya Pisces only
        else: dn = 15 if ((s in sirsho and day_birth) or (s in prishto and not day_birth)) else 0
        lord = graha[SIGN_LORD[s]]["total"]
        drs = drig_on(s * 30 + deg, lon7, malefics)
        tot = lord + dist * 10 + drs + planets_in + dn
        bhavas.append({"bhava": h + 1, "sign_index": s, "from_lord": round(lord, 2), "dig": dist * 10,
                       "drishti": round(drs, 2), "planets_in": planets_in, "day_night": dn,
                       "total": round(tot, 2)})

    # ---------------- Vimshopaka (out of 20) and shad-varga dispositors
    P9 = P7 + ["Rahu", "Ketu"]
    vim = {}
    for scheme, w in VIMSHOPAKA_WEIGHTS.items():
        row = {}
        for p in P9:
            t = 0.0
            for n, wt in w.items():
                s = varga(lon[p], n)
                lord = SIGN_LORD[s]
                pts = 20 if (s in OWN[p] or lord == p) else REL_VIMSHOPAKA[compound_rel(p, lord, sign_of)]
                t += wt * pts / 20
            row[p] = round(t, 2)
        vim[scheme] = row
    disp = {}
    for p in P9:
        cnt = {}
        for n in (1, 2, 3, 9, 12, 30):
            lord = SIGN_LORD[varga(lon[p], n)]
            cnt[lord] = cnt.get(lord, 0) + 1
        disp[p] = cnt

    return {"method": {"source": "Parashara's Light 9 (calibrated on reference charts)",
                       "chesta_planets": chesta_method,
                       "kala_lords": {"varsha": abda_lord, "masa": masa_lord, "vara": vara,
                                      "hora": hora_lord, "tribhaga": tri_lord},
                       "day_birth": day_birth, "twilight_birth": twilight},
            "graha": graha, "bhava": bhavas, "vimshopaka": vim, "shadvarga_dispositors": disp}
