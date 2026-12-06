"""
Pancha Pakshi (the five birds), matched to Parashara's Light 9.

Birth bird from the Moon's nakshatra and the paksha at birth. Each Vedic day (Hindu sunrise to sunset) and
night (sunset to next sunrise) is cut into 5 equal yamas; in each yama every bird has a main activity, and the
yama is cut again into 5 sub-periods, one per bird, whose lengths depend on the sub-activity.

Tables: the weekday activity, ruling and dying birds and sub-bird order follow the Pancha Pakshi database in
PyJHora (AGPL-3.0, github.com/naturalstupid/PyJHora), checked against four PL 9 pages (Shukla and Krishna paksha,
day and night): every activity, sub-bird, relation, ruling and dying bird, and every time to the second.
Sub-period lengths are PL's (minutes in a 144-minute yama); PyJHora's database uses one set for every case and is
not followed there.
"""
import swisseph as swe

BIRDS = ["Vulture", "Owl", "Crow", "Cock", "Peacock"]
ACTS = {"R": "Ruling", "E": "Eating", "W": "Walking", "S": "Sleeping", "D": "Dying"}
STRENGTH = {"R": 5, "E": 4, "W": 3, "S": 2, "D": 1}

# (paksha 0 Shukla / 1 Krishna, half 0 day / 1 night)
CYCLE = {(0, 0): "EWRSD", (0, 1): "ERDWS", (1, 0): "EDSRW", (1, 1): "ESWDR"}
# first-yama activity of Vulture, Owl, Crow, Cock, Peacock, Sunday to Saturday
START = {
    (0, 0): ["EWRSD", "DEWRS", "EWRSD", "DEWRS", "SDEWR", "RSDEW", "WRSDE"],
    (0, 1): ["DRESW", "WDRES", "DRESW", "WDRES", "SWDRE", "ESWDR", "RESWD"],
    (1, 0): ["WDRES", "SWDRE", "WDRES", "DRESW", "RESWD", "ESWDR", "SWDRE"],
    (1, 1): ["ERDWS", "DWSER", "ERDWS", "SERDW", "WSERD", "RDWSE", "DWSER"],
}
# (ruling bird, dying bird), Sunday to Saturday
RULE_DIE = {
    (0, 0): [(0, 1), (1, 2), (0, 3), (1, 4), (2, 0), (3, 1), (4, 0)],
    (0, 1): [(2, 1), (3, 2), (2, 3), (3, 4), (4, 0), (0, 1), (1, 0)],
    (1, 0): [(3, 2), (4, 1), (3, 0), (2, 4), (1, 3), (0, 4), (4, 3)],
    (1, 1): [(0, 2), (3, 1), (0, 0), (1, 4), (2, 3), (4, 4), (3, 3)],
}
# order of the sub-period birds, starting from the main bird
ORDER = {(0, 0): [0, 1, 2, 3, 4], (0, 1): [0, 4, 3, 2, 1], (1, 0): [0, 3, 1, 4, 2], (1, 1): [0, 4, 3, 2, 1]}
# sub-period length by activity, minutes out of 144
LENGTH = {
    (0, 0): {"R": 48, "E": 30, "W": 36, "S": 18, "D": 12},
    (0, 1): {"R": 24, "E": 30, "W": 30, "S": 24, "D": 36},
    (1, 0): {"R": 18, "E": 48, "W": 36, "S": 12, "D": 30},
    (1, 1): {"R": 18, "E": 42, "W": 42, "S": 18, "D": 24},
}
# friends: Shukla = neighbours in the order Vulture, Owl, Crow, Cock, Peacock
FRIENDS = {0: [{1, 4}, {0, 2}, {1, 3}, {2, 4}, {3, 0}],
           1: [{2, 4}, {2, 3}, {0, 1}, {1, 4}, {3, 0}]}


def birth_bird(nakshatra, paksha):
    """nakshatra 1-27, paksha 0 Shukla / 1 Krishna -> bird index."""
    group = 0 if nakshatra <= 5 else 1 if nakshatra <= 11 else 2 if nakshatra <= 16 else 3 if nakshatra <= 21 else 4
    return group if paksha == 0 else 4 - group


def paksha_at(jd):
    fl = swe.FLG_SWIEPH
    m = swe.calc_ut(jd, swe.MOON, fl)[0][0]
    s = swe.calc_ut(jd, swe.SUN, fl)[0][0]
    return 0 if (m - s) % 360 < 180 else 1


def relation(bird, other, paksha):
    if bird == other: return "Self"
    return "Friend" if other in FRIENDS[paksha][bird] else "Enemy"


def half_table(bird, paksha, half, weekday, start, end):
    """The five yamas of one day or night for a bird; start/end as Julian days (UT)."""
    key = (paksha, half)
    cyc, lengths, order = CYCLE[key], LENGTH[key], ORDER[key]
    act0 = START[key][weekday][bird]
    yama = (end - start) / 5
    rows, t = [], start
    for y in range(5):
        main = cyc[(cyc.index(act0) + y) % 5]
        i = order.index(bird)
        subs = []
        for j in range(5):
            sb = order[(i + j) % 5]
            sa = cyc[(cyc.index(main) + j) % 5]
            d = yama * lengths[sa] / 144
            subs.append({"bird": BIRDS[sb], "activity": ACTS[sa], "relation": relation(bird, sb, paksha),
                         "start": t, "end": t + d})
            t += d
        rows.append({"activity": ACTS[main], "start": subs[0]["start"], "end": subs[-1]["end"], "subs": subs})
    rule, die = RULE_DIE[key][weekday]
    return {"half": "day" if half == 0 else "night", "ruling_bird": BIRDS[rule], "dying_bird": BIRDS[die], "yamas": rows}


def day_tables(bird, jd, lat, lon, paksha=None):
    """Day and night tables of the Vedic day that holds jd (UT) at lat/lon; paksha at jd unless given.
    Returns (sunrise, sunset, next sunrise, weekday 0 = Sunday, paksha, day table, night table)."""
    fl = swe.BIT_HINDU_RISING
    sr = swe.rise_trans(jd - 1, swe.SUN, swe.CALC_RISE | fl, (lon, lat, 0))[1][0]
    while True:
        nx = swe.rise_trans(sr + 0.01, swe.SUN, swe.CALC_RISE | fl, (lon, lat, 0))[1][0]
        if nx > jd: break
        sr = nx
    ss = swe.rise_trans(sr, swe.SUN, swe.CALC_SET | fl, (lon, lat, 0))[1][0]
    nsr = swe.rise_trans(ss, swe.SUN, swe.CALC_RISE | fl, (lon, lat, 0))[1][0]
    p = paksha_at(jd) if paksha is None else paksha
    lmt_day = int(sr + lon / 360 + 1.5) % 7          # weekday of the local date of sunrise, 0 = Sunday
    return sr, ss, nsr, lmt_day, p, half_table(bird, p, 0, lmt_day, sr, ss), half_table(bird, p, 1, lmt_day, ss, nsr)


def running(tables, jd):
    """(yama, sub-period) running at jd in a list of half tables, else (None, None)."""
    for h in tables:
        for y in h["yamas"]:
            if y["start"] <= jd < y["end"]:
                return y, next(s for s in y["subs"] if s["start"] <= jd < s["end"])
    return None, None


# ---------------------------------------------------------------- JSON for the chart and the API
def _iso(jd, offset_hours):
    y, m, d, h = swe.revjul(jd + offset_hours / 24)
    s = int(round(h * 3600))
    if s >= 86400:                                   # rounding to the next day
        y, m, d, _ = swe.revjul(jd + offset_hours / 24 + 0.5 / 86400); s = 0
    return f"{y:04d}-{m:02d}-{d:02d}T{s // 3600:02d}:{s // 60 % 60:02d}:{s % 60:02d}"


def _json_half(h, off):
    return {"half": h["half"], "ruling_bird": h["ruling_bird"], "dying_bird": h["dying_bird"],
            "yamas": [{"activity": y["activity"], "start": _iso(y["start"], off), "end": _iso(y["end"], off),
                       "subs": [{**{k: s[k] for k in ("bird", "activity", "relation")},
                                 "start": _iso(s["start"], off), "end": _iso(s["end"], off)} for s in y["subs"]]}
                      for y in h["yamas"]]}


def bird_info(bird, paksha):
    return {"bird": BIRDS[bird], "friends": [BIRDS[b] for b in sorted(FRIENDS[paksha][bird])],
            "enemies": [BIRDS[b] for b in range(5) if b != bird and b not in FRIENDS[paksha][bird]]}


def tables(bird, jd, lat, lon, offset_hours, paksha=None):
    """Day and night of the Vedic day holding jd, with the period running at jd. offset_hours = local time - UT."""
    sr, ss, nsr, wd, p, day, night = day_tables(bird, jd, lat, lon, paksha)
    y, s = running([day, night], jd)
    return {"moment": _iso(jd, offset_hours), "weekday": ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday",
            "Friday", "Saturday"][wd], "paksha": ["Shukla", "Krishna"][p],
            "sunrise": _iso(sr, offset_hours), "sunset": _iso(ss, offset_hours), "next_sunrise": _iso(nsr, offset_hours),
            "running": None if y is None else {"activity": y["activity"], "sub_bird": s["bird"],
                                                "sub_activity": s["activity"], "from": _iso(s["start"], offset_hours),
                                                "to": _iso(s["end"], offset_hours)},
            "day": _json_half(day, offset_hours), "night": _json_half(night, offset_hours)}


def natal(jd, moon_sidereal, lat, lon, tz):
    """Chart block: birth bird from the Moon's nakshatra and the paksha at birth, and the birth day's tables."""
    nak = int(moon_sidereal / (360 / 27)) + 1
    p = paksha_at(jd)
    bird = birth_bird(nak, p)
    return {**bird_info(bird, p), "nakshatra": nak, "paksha": ["Shukla", "Krishna"][p],
            "rule": "Birth bird from the Moon's nakshatra and the paksha at birth; Vedic day from Hindu sunrise; "
                    "tables and lengths matched to Parashara's Light 9",
            "birth_day": tables(bird, jd, lat, lon, tz)}
