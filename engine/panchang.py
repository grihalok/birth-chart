"""Birth particulars and panchang for chart.py (matches the Parashara's Light birth particulars page)."""
from datetime import datetime, timedelta
import swisseph as swe

SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra",
         "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"]
NAKS = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra",
        "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni",
        "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha",
        "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana",
        "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"]
TITHIS = ["Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi",
          "Saptami", "Ashtami", "Navami", "Dashami", "Ekadashi", "Dwadashi",
          "Trayodashi", "Chaturdashi"]
YOGAS = ["Vishkambha", "Priti", "Ayushman", "Saubhagya", "Shobhana", "Atiganda",
         "Sukarma", "Dhriti", "Shula", "Ganda", "Vriddhi", "Dhruva", "Vyaghata",
         "Harshana", "Vajra", "Siddhi", "Vyatipata", "Variyan", "Parigha", "Shiva",
         "Siddha", "Sadhya", "Shubha", "Shukla", "Brahma", "Indra", "Vaidhriti"]
KARANAS = ["Bava", "Balava", "Kaulava", "Taitila", "Garaja", "Vanija", "Vishti"]
MONTHS = ["Chaitra", "Vaishakha", "Jyeshtha", "Ashadha", "Shravana", "Bhadrapada",
          "Ashwin", "Kartika", "Margashirsha", "Pausha", "Magha", "Phalguna"]
TAMIL_MONTHS = ["Chithirai", "Vaikasi", "Aani", "Aadi", "Aavani", "Purattasi", "Aippasi",
                "Karthigai", "Margazhi", "Thai", "Maasi", "Panguni"]
TAMIL_DAYS = ["Thingal-kizhamai", "Sevvaai-kizhamai", "Budhan-kizhamai", "Vyaazha-kizhamai",
              "Velli-kizhamai", "Sani-kizhamai", "Nyaayitru-kizhamai"]
WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
SAMVATSARAS = ["Prabhava", "Vibhava", "Sukla", "Pramodoota", "Prajothpatti", "Aangirasa",
               "Srimukha", "Bhava", "Yuva", "Dhaatu", "Eswara", "Vehudhanya", "Pramaathi",
               "Vikrama", "Vishu", "Chitrabaanu", "Subaanu", "Thaarana", "Paarthiba", "Viya",
               "Sarvajith", "Sarvadhari", "Virodhi", "Vikruthi", "Kara", "Nandhana", "Vijaya",
               "Jaya", "Manmatha", "Dhunmuki", "Hevilambi", "Vilambi", "Vikari", "Sarvari",
               "Plava", "Subakruth", "Sobakruth", "Krodhi", "Visuvaasuva", "Parabaava",
               "Plavanga", "Keelaka", "Saumya", "Sadharana", "Virodhikruthu", "Paridhaabi",
               "Pramaadhisa", "Aanandha", "Rakshasa", "Nala", "Pingala", "Kalayukthi",
               "Siddharthi", "Raudhri", "Dunmathi", "Dhundubhi", "Rudhrodhgaari", "Raktakshi",
               "Krodhana", "Atchaya"]
RITU = ["Vasanta", "Grishma", "Varsha", "Sharad", "Hemanta", "Shishira"]

# Avakhada chakra tables (by Moon sign or Moon nakshatra)
VARNA = ["Kshatriya", "Vaishya", "Shudra", "Brahmin"]                 # by element of Moon sign
TATWA = ["Agni", "Prithvi", "Vayu", "Jala"]
YONI = ["Ashwa", "Gaja", "Mesha", "Sarpa", "Sarpa", "Shwan", "Marjara", "Mesha", "Marjara",
        "Mushak", "Mushak", "Gau", "Mahish", "Vyaghra", "Mahish", "Vyaghra", "Mriga", "Mriga",
        "Shwan", "Vanar", "Nakul", "Vanar", "Simha", "Ashwa", "Simha", "Gau", "Gaja"]
GANA = ["Deva", "Manushya", "Rakshasa", "Manushya", "Deva", "Manushya", "Deva", "Deva",
        "Rakshasa", "Rakshasa", "Manushya", "Manushya", "Deva", "Rakshasa", "Deva", "Rakshasa",
        "Deva", "Rakshasa", "Rakshasa", "Manushya", "Manushya", "Deva", "Rakshasa", "Rakshasa",
        "Manushya", "Manushya", "Deva"]
# Nadi runs Adi-Madhya-Antya-Antya-Madhya-Adi in a zigzag of six
NADI = [["Adi", "Madhya", "Antya", "Antya", "Madhya", "Adi"][i % 6] for i in range(27)]
NAAMAKSHAR = [["Chu", "Che", "Cho", "La"], ["Li", "Lu", "Le", "Lo"], ["A", "I", "U", "E"],
              ["O", "Va", "Vi", "Vu"], ["Ve", "Vo", "Ka", "Ki"], ["Ku", "Gha", "Nga", "Chha"],
              ["Ke", "Ko", "Ha", "Hi"], ["Hu", "He", "Ho", "Da"], ["Di", "Du", "De", "Do"],
              ["Ma", "Mi", "Mu", "Me"], ["Mo", "Ta", "Ti", "Tu"], ["Te", "To", "Pa", "Pi"],
              ["Pu", "Sha", "Na", "Tha"], ["Pe", "Po", "Ra", "Ri"], ["Ru", "Re", "Ro", "Ta"],
              ["Ti", "Tu", "Te", "To"], ["Na", "Ni", "Nu", "Ne"], ["No", "Ya", "Yi", "Yu"],
              ["Ye", "Yo", "Bha", "Bhi"], ["Bhu", "Dha", "Pha", "Dha"], ["Bhe", "Bho", "Ja", "Ji"],
              ["Ju", "Je", "Jo", "Gha"], ["Ga", "Gi", "Gu", "Ge"], ["Go", "Sa", "Si", "Su"],
              ["Se", "So", "Da", "Di"], ["Du", "Tha", "Jha", "Na"], ["De", "Do", "Cha", "Chi"]]
# Varga of the name's first sound: vowels Garuda, ka Marjara, cha Simha, Ta Shwan, ta Sarpa,
# pa Mushak, ya Mriga, sha Mesha
VARGA_SOUNDS = [("Garuda", ("A", "I", "U", "E", "O")), ("Marjara", ("K", "G", "Nga")),
                ("Simha", ("Ch", "J")), ("Sarpa", ("T", "D", "N")), ("Mushak", ("P", "Ph", "B", "M")),
                ("Mriga", ("Y", "R", "L", "V")), ("Mesha", ("Sh", "S", "H"))]
PAYA_RASHI = {1: "Gold", 6: "Gold", 11: "Gold", 2: "Silver", 5: "Silver", 9: "Silver",
              3: "Copper", 7: "Copper", 10: "Copper", 4: "Iron", 8: "Iron", 12: "Iron"}


def vashya(sign, deg):
    if sign in (0, 1): return "Chatushpada"
    if sign == 8: return "Manava" if deg < 15 else "Chatushpada"
    if sign == 9: return "Chatushpada" if deg < 15 else "Jalachara"
    return {2: "Manava", 3: "Jalachara", 4: "Vanachara", 5: "Manava", 6: "Manava",
            7: "Keeta", 10: "Manava", 11: "Jalachara"}[sign]


def yunja(n):
    """Unconfirmed grouping: Poorva Revati to Mrigashira, Madhya Ardra to Jyeshtha, Para Mula to U. Bhadrapada."""
    if n == 26 or n <= 4: return "Poorva"
    if n <= 17: return "Madhya"
    return "Para"


# ---------------------------------------------------------------- helpers
def sid(jd, body):
    return swe.calc_ut(jd, body, swe.FLG_SWIEPH | swe.FLG_SIDEREAL)[0][0]


def trop(jd, body):
    return swe.calc_ut(jd, body, swe.FLG_SWIEPH)[0][0]


def a_tithi(jd): return (sid(jd, swe.MOON) - sid(jd, swe.SUN)) % 360
def a_nak(jd): return sid(jd, swe.MOON)
def a_yoga(jd): return (sid(jd, swe.MOON) + sid(jd, swe.SUN)) % 360


def boundary(f, width, jd, forward=True):
    """Next (or previous) jd at which f(jd) crosses a multiple of width."""
    k0 = int(f(jd) // width)
    step = 1 / 24 if forward else -1 / 24
    a, b = jd, jd + step
    while int(f(b) // width) == k0 and abs(b - jd) < 3:
        a, b = b, b + step
    for _ in range(40):
        m = (a + b) / 2
        if int(f(m) // width) == k0: a = m
        else: b = m
    return b


def rise_set(jd, lat, lon, kind):
    fl = (swe.CALC_RISE if kind == "rise" else swe.CALC_SET) | swe.BIT_HINDU_RISING
    return swe.rise_trans(jd, swe.SUN, fl, (lon, lat, 0))[1][0]


def ghatis(days):
    g = days * 60
    d = int(g); m = int((g - d) * 60); s = round(((g - d) * 60 - m) * 60)
    if s == 60: m, s = m + 1, 0
    if m == 60: d, m = d + 1, 0
    return f"{d:02d}:{m:02d}:{s:02d}"


def hms(h):
    neg = h < 0; h = abs(h)
    d = int(h); m = int((h - d) * 60); s = round(((h - d) * 60 - m) * 60)
    if s == 60: m, s = m + 1, 0
    if m == 60: d, m = d + 1, 0
    return ("-" if neg else "") + f"{d:02d}:{m:02d}:{s:02d}"


def dms(x):
    d = int(x); m = int((x - d) * 60); s = round(((x - d) * 60 - m) * 60)
    if s == 60: m, s = m + 1, 0
    if m == 60: d, m = d + 1, 0
    return f"{d:02d}°{m:02d}'{s:02d}\""


def sign_dms(x): return f"{SIGNS[int(x // 30)]} {dms(x % 30)}"


def tithi_name(n):
    if n == 15: return "Shukla Purnima"
    if n == 30: return "Krishna Amavasya"
    return ("Shukla " if n <= 15 else "Krishna ") + TITHIS[(n - 1) % 15]


def karana_name(k):
    if k == 0: return "Kimstughna"
    if k >= 57: return ["Shakuni", "Chatushpada", "Naga"][k - 57]
    return KARANAS[(k - 1) % 7]


# ---------------------------------------------------------------- main
def panchang(jd, local, tz, lat, lon, moon_lon, asc_sign, armc):
    to_local = lambda j: (datetime(1970, 1, 1) + timedelta(days=j - 2440587.5, hours=tz))
    tstr = lambda j: to_local(j).strftime("%H:%M:%S")
    dtstr = lambda j: to_local(j).strftime("%-d %b %Y %H:%M:%S")

    local_midnight = jd - (local.hour + local.minute / 60) / 24
    sr = rise_set(local_midnight, lat, lon, "rise")
    if sr > jd: sr = rise_set(local_midnight - 1, lat, lon, "rise")
    ss = rise_set(sr, lat, lon, "set")
    next_sr = rise_set(sr + 0.5, lat, lon, "rise")

    # five limbs at sunrise and at birth
    t_sr, t_b = a_tithi(sr), a_tithi(jd)
    n_sr, n_b = a_nak(sr), a_nak(jd)
    y_sr, y_b = a_yoga(sr), a_yoga(jd)
    t_end = boundary(a_tithi, 12, sr)
    n_end = boundary(a_nak, 360 / 27, sr)
    y_end = boundary(a_yoga, 360 / 27, sr)
    k_end = boundary(a_tithi, 6, sr)
    n_entry = boundary(a_nak, 360 / 27, jd, forward=False)
    n_exit = boundary(a_nak, 360 / 27, jd)

    # lunar month: amanta month named from the Sun's sign at the preceding new moon
    lo = jd - a_tithi(jd) / 12.19 - 2; hi = lo + 4          # bracket the last new moon
    while not (a_tithi(lo) > 180 and a_tithi(hi) < 180): lo -= 1; hi -= 1
    for _ in range(50):
        m = (lo + hi) / 2
        if a_tithi(m) > 180: lo = m
        else: hi = m
    new_moon = hi
    amanta = (int(sid(new_moon, swe.SUN) // 30) + 1) % 12
    krishna = t_b >= 180
    purnimanta = (amanta + 1) % 12 if krishna else amanta

    # years
    sun_sid = sid(jd, swe.SUN)
    saka = local.year - 78 - (1 if (local.month < 3 or (local.month < 5 and amanta >= 11)) else 0)
    vs_chaitra = saka + 135
    vs_kartika = vs_chaitra - (1 if amanta < 7 else 0)
    tamil_year_idx = (local.year - 1987 - (1 if int(sun_sid // 30) == 11 or local.month < 4 else 0)) % 60
    sun_trop = trop(jd, swe.SUN)
    decl = swe.calc_ut(jd, swe.SUN, swe.FLG_SWIEPH | swe.FLG_EQUATORIAL)[0][1]

    # Tamil date: days since the Sun entered its sidereal sign (sankranti before sunset counts that day)
    sign_now = int(sun_sid // 30)
    lo = jd - (sun_sid % 30) / 0.9 - 1; hi = jd                # bracket the sankranti
    for _ in range(50):
        m = (lo + hi) / 2
        if int(sid(m, swe.SUN) // 30) == sign_now: hi = m
        else: lo = m
    sk = hi
    sk_local = to_local(sk)
    ss_after = rise_set(sk, lat, lon, "set")                  # first sunset after the ingress
    first_day = sk_local.date() if to_local(ss_after).date() == sk_local.date() \
        else sk_local.date() + timedelta(days=1)
    civil_day = to_local(sr).date()
    tamil_date = (civil_day - first_day).days + 1

    weekday = WEEKDAYS[to_local(sr).weekday()]
    lmt_corr = lon * 4 / 60 - tz
    mn = int(n_b // (360 / 27))
    pada = int((n_b % (360 / 27)) // (360 / 108))
    msign = int(moon_lon // 30)
    naam = NAAMAKSHAR[mn][pada]
    varga_ = next(v for v, sounds in VARGA_SOUNDS if any(naam.startswith(x) for x in sounds))

    total_dur = n_exit - n_entry
    return {
        "ishtkaal_ghatis": ghatis(jd - sr),
        "lmt_correction": hms(lmt_corr),
        "local_mean_time": hms(local.hour + local.minute / 60 + lmt_corr),
        "gmt": to_local(jd - tz / 24).strftime("%H:%M:%S"),
        "sidereal_time": hms(armc / 15),
        "sunsign_western": SIGNS[int(sun_trop // 30)],
        "hindu_calendar": {
            "vikram_samvat_chaitradi": vs_chaitra, "lunar_month_purnimanta": MONTHS[purnimanta],
            "vikram_samvat_kartikadi": vs_kartika, "lunar_month_amanta": MONTHS[amanta],
            "saka_samvat": saka,
            "ayana": "Uttarayan" if (sun_trop >= 270 or sun_trop < 90) else "Dakshinayan",
            "gola": "Uttar" if decl >= 0 else "Dakshin",
            "season": RITU[((int(sun_sid // 30) + 1) % 12) // 2],
            "paksha": "Krishna" if krishna else "Shukla",
            "hindu_weekday": weekday},
        "tithi_at_sunrise": tithi_name(int(t_sr // 12) + 1),
        "tithi_end": tstr(t_end), "tithi_end_ghatis": ghatis(t_end - sr),
        "tithi_at_birth": tithi_name(int(t_b // 12) + 1),
        "nakshatra_at_sunrise": NAKS[int(n_sr // (360 / 27))],
        "nakshatra_end": tstr(n_end), "nakshatra_end_ghatis": ghatis(n_end - sr),
        "nakshatra_at_birth": NAKS[mn],
        "yoga_at_sunrise": YOGAS[int(y_sr // (360 / 27))],
        "yoga_end": tstr(y_end), "yoga_end_ghatis": ghatis(y_end - sr),
        "yoga_at_birth": YOGAS[int(y_b // (360 / 27))],
        "karana_at_sunrise": karana_name(int(t_sr // 6)),
        "karana_end": tstr(k_end), "karana_end_ghatis": ghatis(k_end - sr),
        "karana_at_birth": karana_name(int(t_b // 6)),
        # share of each limb still to run at birth, by arc (as JHora / Deva Guru show it)
        "percent_left_at_birth": {
            "tithi": round(100 * (1 - (t_b % 12) / 12), 2),
            "nakshatra": round(100 * (1 - (n_b % (360 / 27)) / (360 / 27)), 2),
            "yoga": round(100 * (1 - (y_b % (360 / 27)) / (360 / 27)), 2),
            "karana": round(100 * (1 - (t_b % 6) / 6), 2)},
        "sunrise": tstr(sr), "sun_at_sunrise": sign_dms(sid(sr, swe.SUN)),
        "sunset": tstr(ss), "sun_at_sunset": sign_dms(sid(ss, swe.SUN)),
        "next_sunrise": to_local(next_sr).strftime("%a %H:%M:%S"),
        "moon_nakshatra_entry": dtstr(n_entry), "moon_nakshatra_exit": dtstr(n_exit),
        "bhayat_ghatis": ghatis(jd - n_entry), "bhabhog_ghatis": ghatis(total_dur),
        "avakhada": {
            "varna": VARNA[msign % 4], "vashya": vashya(msign, moon_lon % 30),
            "nakshatra_pada": f"{NAKS[mn]} - {pada + 1}", "yoni": YONI[mn],
            "rashi": SIGNS[msign], "gana": GANA[mn], "nadi": NADI[mn],
            "varga": varga_, "yunja": yunja(mn), "tatwa": TATWA[msign % 4],
            "naamakshar": naam,
            "paya_rashi": PAYA_RASHI[(msign - asc_sign) % 12 + 1]},
        "tamil_calendar": {"year": SAMVATSARAS[tamil_year_idx], "month": TAMIL_MONTHS[sign_now],
                           "weekday": TAMIL_DAYS[to_local(sr).weekday()], "date": tamil_date},
    }
