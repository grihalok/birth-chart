"""Festivals and vrats for one civil date and place, for the Daily Panchang.

Rule based, with the same settings as daily.py (Swiss Ephemeris, Lahiri, Hindu sunrise). Each observance
is a tithi in a lunar month (amanta, with adhik months detected), kept on the day its tithi holds at the
time the observance needs:

  udaya      at sunrise
  purvahna   first half of the day
  madhyahna  third of the five parts of the day (sunrise to sunset)
  aparahna   fourth of the five parts of the day
  sunset     at sunset
  pradosh    three night muhurtas from sunset
  nishita    the eighth night muhurta (midnight muhurta)
  night      sunset to the next sunrise
  moonrise   at moonrise

When the tithi holds at that time on two days, the day it fills more is taken (the first for Akshaya
Tritiya); when it holds on neither (a kshaya tithi) the day that holds most of it is taken. Raksha
Bandhan and Holika Dahan avoid Bhadra (Vishti karana): when Bhadra or the end of Purnima leaves neither
day clear, they move to the day with Purnima at sunrise.

Ekadashi follows the Smarta rule: the last day with Ekadashi at sunrise (or the day of a kshaya Ekadashi),
moved one day earlier when Dwadashi has ended by the next sunrise; when Dashami is still running at sunrise
of that day, the next day is listed as the Gauna Ekadashi. Sankrantis are kept on the civil date of the
ingress; Makar Sankranti moves to the next day when the Sun enters Makara after sunset. Regional customs
are not applied, and with sunrise taken at the centre of the disc a date can differ by a day from a
calendar that uses the upper limb when a tithi changes within minutes of sunrise.
"""
import os
from datetime import date as _date, timedelta
import swisseph as swe

import panchang as P

HERE = os.path.dirname(os.path.abspath(__file__))
EPHE_DIR = os.path.join(HERE, "ephe")
M = {n: i for i, n in enumerate(P.MONTHS)}       # Chaitra = 0 ... Phalguna = 11 (amanta)

# Ekadashi names by purnimanta month: (Krishna, Shukla). An amanta Krishna Ekadashi belongs to the next
# purnimanta month.
EKADASHI = [("Papmochani", "Kamada"), ("Varuthini", "Mohini"), ("Apara", "Nirjala"), ("Yogini", "Devshayani"),
            ("Kamika", "Shravana Putrada"), ("Aja", "Parivartini"), ("Indira", "Papankusha"),
            ("Rama", "Devutthana"), ("Utpanna", "Mokshada"), ("Saphala", "Pausha Putrada"),
            ("Shattila", "Jaya"), ("Vijaya", "Amalaki")]
ADHIK_EKADASHI = ("Parama", "Padmini")

# Yearly observances: (amanta month, tithi 1-30, time it must hold at, name, kind)
ANNUAL = [
    ("Chaitra", 1, "udaya", "Chaitra Navratri begins, Gudi Padwa, Ugadi", "festival"),
    ("Chaitra", 9, "madhyahna", "Ram Navami", "festival"),
    ("Chaitra", 15, "udaya", "Hanuman Jayanti", "festival"),
    ("Vaishakha", 3, "purvahna1", "Akshaya Tritiya", "festival"),
    ("Vaishakha", 15, "udaya", "Buddha Purnima", "festival"),
    ("Vaishakha", 30, "udaya", "Shani Jayanti", "festival"),
    ("Jyeshtha", 10, "udaya", "Ganga Dussehra", "festival"),
    ("Ashadha", 2, "udaya", "Jagannath Rath Yatra", "festival"),
    ("Ashadha", 15, "udaya", "Guru Purnima", "festival"),
    ("Shravana", 3, "udaya", "Hariyali Teej", "vrat"),
    ("Shravana", 5, "purvahna", "Nag Panchami", "festival"),
    ("Shravana", 15, "aparahnab", "Raksha Bandhan", "festival"),
    ("Shravana", 23, "nishita", "Krishna Janmashtami", "festival"),
    ("Bhadrapada", 3, "udaya", "Hartalika Teej", "vrat"),
    ("Bhadrapada", 4, "madhyahna", "Ganesh Chaturthi", "festival"),
    ("Bhadrapada", 14, "udaya", "Anant Chaturdashi", "festival"),
    ("Bhadrapada", 16, "aparahna", "Pitru Paksha begins", "observance"),
    ("Bhadrapada", 30, "aparahna", "Sarva Pitru Amavasya", "observance"),
    ("Ashwin", 1, "udaya", "Sharad Navratri begins, Ghatasthapana", "festival"),
    ("Ashwin", 8, "udaya", "Durga Ashtami", "festival"),
    ("Ashwin", 9, "udaya", "Maha Navami", "festival"),
    ("Ashwin", 10, "aparahna", "Dussehra, Vijayadashami", "festival"),
    ("Ashwin", 15, "pradosh", "Sharad Purnima", "festival"),
    ("Ashwin", 19, "moonrise", "Karwa Chauth", "vrat"),
    ("Ashwin", 23, "night", "Ahoi Ashtami", "vrat"),
    ("Ashwin", 28, "pradosh", "Dhanteras", "festival"),
    ("Ashwin", 29, "udaya", "Narak Chaturdashi, Choti Diwali", "festival"),
    ("Ashwin", 30, "pradosh", "Diwali, Lakshmi Puja", "festival"),
    ("Kartika", 1, "udaya", "Govardhan Puja", "festival"),
    ("Kartika", 2, "aparahna", "Bhai Dooj", "festival"),
    ("Kartika", 6, "udaya", "Chhath Puja", "festival"),
    ("Kartika", 15, "udaya", "Dev Deepawali", "festival"),
    ("Margashirsha", 11, "udaya", "Gita Jayanti", "festival"),
    ("Margashirsha", 15, "pradosh", "Dattatreya Jayanti", "festival"),
    ("Magha", 5, "purvahna", "Vasant Panchami", "festival"),
    ("Magha", 29, "nishita", "Maha Shivaratri", "festival"),
    ("Phalguna", 15, "pradoshb", "Holika Dahan", "festival"),
    ("Phalguna", 16, "udaya", "Holi", "festival"),
    ("Phalguna", 23, "udaya", "Sheetala Ashtami", "vrat"),
    ("Chaitra", 3, "udaya", "Gangaur", "festival"),
    ("Vaishakha", 9, "madhyahna", "Sita Navami", "festival"),
    ("Vaishakha", 14, "pradosh", "Narasimha Jayanti", "festival"),
    ("Vaishakha", 30, "udaya", "Vat Savitri Vrat", "vrat"),
    ("Shravana", 18, "udaya", "Kajari Teej", "vrat"),
    ("Bhadrapada", 5, "madhyahna", "Rishi Panchami", "festival"),
    ("Bhadrapada", 8, "madhyahna", "Radha Ashtami", "festival"),
    ("Kartika", 12, "udaya", "Tulasi Vivah", "festival"),
    ("Kartika", 23, "nishita", "Kalabhairav Jayanti", "festival"),
    ("Margashirsha", 5, "udaya", "Vivah Panchami", "festival"),
    ("Pausha", 19, "moonrise", "Sakat Chauth", "vrat"),
    ("Pausha", 30, "udaya", "Mauni Amavasya", "observance"),
    ("Magha", 7, "udaya", "Ratha Saptami", "festival"),
]
# Monthly observances: (tithi, time, kind); names are built in _monthly
MONTHLY = [(11, "udaya", "ekadashi"), (26, "udaya", "ekadashi"),
           (13, "pradosh", "pradosh"), (28, "pradosh", "pradosh"),
           (29, "nishita", "shivaratri"), (19, "moonrise", "sankashti"), (4, "madhyahna", "vinayaka"),
           (15, "udaya", "purnima"), (30, "udaya", "amavasya")]
PRADOSH_DAY = {0: "Soma Pradosh", 1: "Bhauma Pradosh", 5: "Shani Pradosh"}
SANKRANTI = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya", "Tula", "Vrishchika",
             "Dhanu", "Makara", "Kumbha", "Meena"]


def _setup():
    if os.path.isdir(EPHE_DIR):
        swe.set_ephe_path(EPHE_DIR)
    swe.set_sid_mode(swe.SIDM_LAHIRI)


def _tithi(jd):
    return int(P.a_tithi(jd) // 12) + 1


def _prev_nm(jd):
    lo = jd - P.a_tithi(jd) / 12.19 - 2; hi = lo + 4
    while not (P.a_tithi(lo) > 180 and P.a_tithi(hi) < 180): lo -= 1; hi -= 1
    for _ in range(50):
        m = (lo + hi) / 2
        if P.a_tithi(m) > 180: lo = m
        else: hi = m
    return hi


def lunar_month(jd):
    """(amanta month index, adhik) for the lunar month running at jd."""
    nm0 = _prev_nm(jd)
    nm1 = _prev_nm(nm0 + 31)                         # the next new moon
    s0 = int(P.sid(nm0, swe.SUN) // 30)
    s1 = int(P.sid(nm1, swe.SUN) // 30)
    return (s0 + 1) % 12, s0 == s1


class Day:
    """Sunrise, sunset and the observance windows of one civil date at a place."""
    def __init__(self, d, lat, lon, tz):
        self.d = d
        mid = swe.julday(d.year, d.month, d.day, 0) - tz / 24
        self.mid = mid
        self.sr = P.rise_set(mid, lat, lon, "rise")
        self.ss = P.rise_set(self.sr, lat, lon, "set")
        self.nsr = P.rise_set(self.sr + 0.5, lat, lon, "rise")
        self.pss = P.rise_set(self.sr - 1, lat, lon, "set")
        day, nmuh = self.ss - self.sr, (self.nsr - self.ss) / 15
        try:
            mr = swe.rise_trans(mid, swe.MOON, swe.CALC_RISE, (lon, lat, 0))[1][0]
        except Exception:
            mr = None
        self.moonrise = mr if mr is not None and mid <= mr < mid + 1 else None
        self.win = {
            "udaya": (self.sr, None),
            "purvahna": (self.sr, self.sr + day / 2),
            "madhyahna": (self.sr + 2 * day / 5, self.sr + 3 * day / 5),
            "aparahna": (self.sr + 3 * day / 5, self.sr + 4 * day / 5),
            "sunset": (self.ss, None),
            "pradosh": (self.ss, self.ss + 3 * nmuh),
            "nishita": (self.ss + 7 * nmuh, self.ss + 8 * nmuh),
            "night": (self.ss, self.nsr),
            "moonrise": (self.moonrise, None),
        }
        self.weekday = d.weekday()


def _span(t, jd):
    """Start and end of the run of tithi t that contains (or is nearest after) jd."""
    j = jd
    for _ in range(3):
        if _tithi(j) == t:
            return P.boundary(P.a_tithi, 12, j, forward=False), P.boundary(P.a_tithi, 12, j)
        j = P.boundary(P.a_tithi, 12, j) + 1e-5
    return None


def _score(day, kala, a, b):
    w0, w1 = day.win[kala]
    if w0 is None:
        return 0.0
    if w1 is None:
        return 1.0 if a <= w0 < b else 0.0
    return max(0.0, min(b, w1) - max(a, w0)) / (w1 - w0)


def _held(day, a, b):
    return max(0.0, min(b, day.nsr) - max(a, day.sr))


def _bhadra_share(day, kala, n=60):
    """Share of a kala window that falls in Bhadra (Vishti karana)."""
    w0, w1 = day.win[kala]
    if w0 is None or w1 is None:
        return 0.0
    hits = sum(P.karana_name(int(P.a_tithi(w0 + (k + 0.5) * (w1 - w0) / n) // 6)) == "Vishti" for k in range(n))
    return hits / n


def _observed_on(days, i, a, b, kala):
    """Is the tithi run [a, b) kept on days[i] (days[i-1], days[i+1] are its neighbours)?
    A kala ending in '1' takes the first day the tithi touches that time, not the day it fills most."""
    first, bhadra = kala.endswith("1"), kala.endswith("b")
    kala = kala.rstrip("1b")
    sc = [_score(dd, kala, a, b) for dd in days]
    if bhadra:
        sc = [x * (1 - _bhadra_share(dd, kala)) if x else 0 for x, dd in zip(sc, days)]
        if max(sc) <= 0:                     # Bhadra or no tithi at that time on both days: sunrise rule
            sc = [_score(dd, "udaya", a, b) for dd in days]
    if max(sc) > 0:
        best = (next(k for k in range(len(days)) if sc[k] > 0) if first
                else max(range(len(days)), key=lambda k: (sc[k], -k)))
    else:
        held = [_held(dd, a, b) for dd in days]
        if max(held) <= 0:
            return False
        best = max(range(len(days)), key=lambda k: (held[k], -k))
    return best == i


def _ekadashi(a, b, t, d, lat, lon, tz):
    """Smarta rule for the Ekadashi run [a, b): the fast is on the (last) day with Ekadashi at sunrise,
    or the day that holds a kshaya Ekadashi; when Dwadashi has gone by the next sunrise, the fast moves
    one day earlier. When Dashami is still running at sunrise of the fast day, the next day is listed as the Gauna
    Ekadashi. Returns 'fast', 'gauna' or None for date d."""
    base = d - timedelta(2)
    sr = {k: P.rise_set(swe.julday((base + timedelta(k)).year, (base + timedelta(k)).month,
                                   (base + timedelta(k)).day, 0) - tz / 24, lat, lon, "rise") for k in range(6)}
    at_sr = [k for k in range(5) if a <= sr[k] < b]
    if at_sr:
        e = at_sr[-1]
    else:
        held = [k for k in range(5) if sr[k] <= a < sr[k + 1]]
        if not held:
            return None
        e = held[0]
    fast = e - 1 if _tithi(sr[e + 1]) != t + 1 else e
    # Dashami still running at sunrise of the fast day: the next day is the Gauna (Vaishnava) Ekadashi
    gauna = fast + 1 if a > sr[fast] else None
    if fast == 2: return "fast"
    if gauna == 2: return "gauna"
    return None


def festivals(date, lat, lon, tz):
    """Festivals, vrats and sankrantis kept on the civil date 'YYYY-MM-DD' at the place."""
    _setup()
    d = _date(*(int(x) for x in date.split("-")))
    days = [Day(d + timedelta(k), lat, lon, tz) for k in (-1, 0, 1)]
    today = days[1]
    out = []

    # every tithi run that touches today (its Vedic day, or a window of today that reaches past it)
    runs, j = [], today.sr - 0.6
    while j < today.nsr + 0.6:
        t = _tithi(j + 1e-6)
        a = P.boundary(P.a_tithi, 12, j + 1e-6, forward=False)
        b = P.boundary(P.a_tithi, 12, j + 1e-6)
        runs.append((t, a, b))
        j = b + 1e-6

    for t, a, b in runs:
        mid = (a + b) / 2
        mi, adhik = lunar_month(mid)
        mname = ("Adhik " if adhik else "") + P.MONTHS[mi]
        if not adhik:
            for mon, tt, kala, name, kind in ANNUAL:
                if tt == t and M[mon] == mi and _observed_on(days, 1, a, b, kala):
                    out.append({"name": name, "kind": kind})
        for tt, kala, kind in MONTHLY:
            if tt != t:
                continue
            if kind == "ekadashi":
                which = _ekadashi(a, b, t, d, lat, lon, tz)
                if not which:
                    continue
                krishna = t > 15
                if adhik:
                    nm = ADHIK_EKADASHI[0 if krishna else 1]
                else:
                    nm = EKADASHI[(mi + 1) % 12][0] if krishna else EKADASHI[mi][1]
                out.append({"name": f"{'Gauna ' if which == 'gauna' else ''}{nm} Ekadashi", "kind": "vrat"})
                continue
            if not _observed_on(days, 1, a, b, kala):
                continue
            if kind == "pradosh":
                out.append({"name": PRADOSH_DAY.get(today.weekday, "Pradosh Vrat"), "kind": "vrat"})
            elif kind == "shivaratri" and not (mi == M["Magha"] and not adhik):
                out.append({"name": "Masik Shivaratri", "kind": "vrat"})
            elif kind == "sankashti":
                nm = "Angaraki Sankashti Chaturthi" if today.weekday == 1 else "Sankashti Chaturthi"
                out.append({"name": nm, "kind": "vrat"})
            elif kind == "vinayaka" and not (mi == M["Bhadrapada"] and not adhik):
                out.append({"name": "Vinayaka Chaturthi", "kind": "vrat"})
            elif kind == "purnima":
                out.append({"name": f"{mname} Purnima", "kind": "observance"})
            elif kind == "amavasya":
                out.append({"name": "Somavati Amavasya" if today.weekday == 0 else "Amavasya",
                            "kind": "observance"})

    # Sankranti: on the civil date of the ingress; Makar Sankranti on the next day when the Sun
    # enters Makara after sunset
    sun = lambda jj: int(P.sid(jj, swe.SUN) // 30)
    if sun(today.mid) != sun(today.mid + 1):
        ing = P.boundary(lambda jj: P.sid(jj, swe.SUN), 30, today.mid)
        s1 = sun(today.mid + 1)
        if s1 != 9:
            out.append({"name": f"{SANKRANTI[s1]} Sankranti", "kind": "observance", "ingress_jd": ing})
    if sun(today.pss) != sun(today.ss) and sun(today.ss) == 9:
        ing = P.boundary(lambda jj: P.sid(jj, swe.SUN), 30, today.pss)
        out.append({"name": "Makar Sankranti", "kind": "festival", "ingress_jd": ing})

    seen, uniq = set(), []
    for x in out:
        if x["name"] not in seen:
            seen.add(x["name"]); uniq.append(x)
    return uniq
