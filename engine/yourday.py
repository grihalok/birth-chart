"""Your Day: the day read for one person's own chart (Arcchit, 22 Dec 2026).

Four factors, each shown with its reason:
  Chandra Bala   today's Moon counted from the natal Moon sign. Rule (Arcchit, 22 Dec): Chandrashtama, the 8th,
                 always decides the headline ("go gently") while it runs.
                 Other houses (Arcchit, 22 Dec): 2, 5, 9, 11 favourable; 1, 3, 4, 10, 12 mixed; 6, 7 and 8 unfavourable.
  Tara Bala      today's nakshatra counted from the natal Moon's nakshatra; the classical split (Arcchit, 22 Dec):
                 Sampat, Kshema, Sadhana, Mitra, Parama Mitra favourable; Vipat, Pratyak, Naidhana unfavourable;
                 Janma mixed (chart.TARAS).
  Dasha          the running Vimshottari Mahadasha, Antardasha and Pratyantar, and the next changes.
  Pancha Pakshi  the birth bird's activity through the day.

Your Best Hour (Arcchit, 22 Dec): a daylight stretch where the Tara is favourable, the bird is anything but
Dying or Sleeping, and none of the day's keep-clear periods (Day's Highlight) runs; ranked by overlap with the
day's clean windows, then the day's strongest part, then the bird ruling or eating, then length. At least 20 minutes.
"""
from datetime import datetime, timedelta, timezone

import chart
import daily
import i18n
import pakshi
import panchang as P
from chart import swe

FAV_HOUSES = {2, 5, 9, 11}
BAD_HOUSES = {6, 7, 8}                           # every other house is mixed (1, 3, 4, 10, 12)
GOOD_BIRD = {"Ruling", "Eating", "Walking"}
MIN_BEST = 20                                  # minutes
FMT = "%Y-%m-%dT%H:%M"


def _dt(s):
    return datetime.strptime(s[:16], FMT)


def _iso(t):
    return t.strftime(FMT)


def _jd(local, tz):
    u = local - timedelta(hours=tz)
    return swe.julday(u.year, u.month, u.day, u.hour + u.minute / 60 + u.second / 3600)


def moon_sign(local, tz):
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    return int(P.sid(_jd(local, tz), swe.MOON) // 30)


def _change(a, b, tz, f):
    """The moment in (a, b] where f changes from f(a), to the nearest minute; b must differ."""
    lo, hi = a, b
    while (hi - lo) > timedelta(seconds=1):
        mid = lo + (hi - lo) / 2
        if f(mid, tz) == f(a, tz):
            lo = mid
        else:
            hi = mid
    return (hi + timedelta(seconds=30)).replace(second=0, microsecond=0)


def moon_segments(start, end, tz):
    """[(sign, from, to)] for the Moon's sign between two local times."""
    out, t, s, frm = [], start, moon_sign(start, tz), start
    step = timedelta(minutes=30)
    while t < end:
        n = min(t + step, end)
        s2 = moon_sign(n, tz)
        if s2 != s:
            c = _change(t, n, tz, moon_sign)
            out.append((s, frm, c))
            s, frm = s2, c
        t = n
    out.append((s, frm, end))
    return out


def sign_span(at, tz, sign):
    """When the Moon entered and leaves `sign`, around a moment it is in it."""
    step = timedelta(hours=2)
    a = at
    while moon_sign(a - step, tz) == sign:
        a -= step
    a = _change(a - step, a, tz, moon_sign) if moon_sign(a - step, tz) != sign else a
    b = at
    while moon_sign(b + step, tz) == sign:
        b += step
    b = _change(b, b + step, tz, moon_sign)
    return a, b


def house(from_sign, to_sign):
    return (to_sign - from_sign) % 12 + 1


def chandra_nature(h):
    return "favourable" if h in FAV_HOUSES else "unfavourable" if h in BAD_HOUSES else "mixed"


def tara_of(natal_nak, nak_name):
    n = (chart.NAKS.index(nak_name) - natal_nak) % 27 + 1
    name, meaning, nature = chart.TARAS[(n - 1) % 9]
    return {"tara": name, "tara_no": (n - 1) % 9 + 1, "count": n, "meaning": meaning, "nature": nature}


def running_dasha(vim, day):
    for m in vim:
        if m["start"] <= day < m["end"]:
            for a in m["antardashas"]:
                if a["start"] <= day < a["end"]:
                    for p in a["pratyantars"]:
                        if p["start"] <= day < p["end"]:
                            return {"mahadasha": m["mahadasha"], "maha_end": m["end"],
                                    "antardasha": a["antardasha"], "antar_end": a["end"],
                                    "pratyantar": p["pratyantar"], "pratyantar_end": p["end"]}
    return None


def dasha_changes(vim, day, days=120):
    """Dasha changes from tomorrow to `days` ahead, at every level, earliest first."""
    stop = (datetime.strptime(day, "%Y-%m-%d") + timedelta(days=days)).strftime("%Y-%m-%d")
    out = []
    for m in vim:
        if day < m["start"] <= stop:
            out.append({"level": "Mahadasha", "lord": m["mahadasha"], "date": m["start"]})
        for a in m["antardashas"]:
            if day < a["start"] <= stop and a["start"] != m["start"]:
                out.append({"level": "Antardasha", "lord": a["antardasha"], "date": a["start"]})
            for p in a["pratyantars"]:
                if day < p["start"] <= stop and p["start"] != a["start"]:
                    out.append({"level": "Pratyantar", "lord": p["pratyantar"], "date": p["start"]})
    return sorted(out, key=lambda x: x["date"])


def bird_yamas(bird, d, lat, lon):
    b = pakshi.BIRDS.index(bird)
    tz = d["utc_offset"]
    sr, ss = _dt(d["sunrise"]), _dt(d["sunset"])
    m = sr + (ss - sr) / 2
    jd = _jd(m, tz)
    true_sr = pakshi.day_tables(b, jd, lat, lon)[0]
    t = pakshi.tables(b, jd, lat, lon, tz, pakshi.paksha_at(true_sr + 1 / 86400))
    return [{"activity": y["activity"], "start": y["start"][:16], "end": y["end"][:16]} for y in t["day"]["yamas"]]


def _overlap(a, b, c, d):
    return max(0.0, (min(b, d) - max(a, c)).total_seconds() / 60)


def best_hour(sr, ss, taras, yamas, keep_clear, windows, strong):
    cuts = {sr, ss}
    for seq in (taras, yamas, keep_clear, windows):
        for x in seq:
            for k in ("start", "end"):
                t = _dt(x[k])
                if sr < t < ss:
                    cuts.add(t)
    pts = sorted(cuts)

    def at(seq, t):
        return next((x for x in seq if _dt(x["start"]) <= t < _dt(x["end"])), None)
    runs = []
    for a, b in zip(pts, pts[1:]):
        mid = a + (b - a) / 2
        tara, yama = at(taras, mid), at(yamas, mid)
        ok = (tara and tara["nature"] == "favourable" and yama and yama["activity"] in GOOD_BIRD
              and not at(keep_clear, mid))
        if ok and runs and runs[-1][1] == a:
            runs[-1][1] = b
        elif ok:
            runs.append([a, b])
    best, key = None, None
    for a, b in runs:
        mins = (b - a).total_seconds() / 60
        if mins < MIN_BEST:
            continue
        win = sum(_overlap(a, b, _dt(w["start"]), _dt(w["end"])) for w in windows)
        st = _overlap(a, b, *strong) if strong else 0
        re_ = sum(_overlap(a, b, _dt(y["start"]), _dt(y["end"])) for y in yamas if y["activity"] in ("Ruling", "Eating"))
        k = (win, st, re_, mins)
        if key is None or k > key:
            best, key = (a, b), k
    if not best:
        return None
    a, b = best
    mid = a + (b - a) / 2
    tara, yama = at(taras, mid), at(yamas, mid)
    why = [f"{tara['tara']} Tara", f"your bird {yama['activity'].lower()}"]
    why_hi = [f"{i18n.tr(tara['tara'], 'hi')} तारा", f"आपका पक्षी {i18n.tr(yama['activity'], 'hi')} में"]
    if key[0]:
        w = next(w for w in windows if _overlap(a, b, _dt(w["start"]), _dt(w["end"])))
        why.append(w["why"]); why_hi.append(w.get("why_hi", w["why"]))
    if key[1]:
        why.append("the day at its strongest"); why_hi.append("दिन सबसे बलवान")
    return {"start": _iso(a), "end": _iso(b), "minutes": int((b - a).total_seconds() // 60), "why": why, "why_hi": why_hi}


HEAD = {
    "gently": ("A day to go gently", "आज संभलकर चलें"),
    "good": ("A good day for you", "आज आपके लिए अच्छा दिन"),
    "mixed": ("A mixed day for you", "आज आपके लिए मिला-जुला दिन"),
    "quiet": ("A quieter day for you", "आज आपके लिए शांत दिन"),
    "ordinary": ("An ordinary day for you", "आज आपके लिए सामान्य दिन"),
}


def verdict(chandrashtama, tara_main, chandra_main):
    if chandrashtama:
        return "gently"
    s = {"favourable": 1, "mixed": 0, "unfavourable": -1}
    a, b = s[tara_main], s[chandra_main]
    if a > 0 and b >= 0 or b > 0 and a >= 0:
        return "good"
    if a < 0 and b > 0 or b < 0 and a > 0:
        return "mixed"
    if a < 0 or b < 0:
        return "quiet"
    return "ordinary"


def _t12(t):
    h = t.hour % 12 or 12
    return f"{h}:{t.minute:02d} {'am' if t.hour < 12 else 'pm'}"


def _when(t, today):
    d = (t.date() - today).days
    day = "" if d == 0 else " tomorrow" if d == 1 else " yesterday" if d == -1 else f" on {t.day} {t.strftime('%b')}"
    day_hi = "" if d == 0 else "कल " if d in (1, -1) else f"{t.day} {t.strftime('%b')} को "
    return f"{_t12(t)}{day}", f"{day_hi}{_t12(t).replace('am', 'पूर्वाह्न').replace('pm', 'अपराह्न')}"


def _main(segs, sr, ss, key="nature"):
    """The value covering most of daylight."""
    tot = {}
    for x in segs:
        tot[x[key]] = tot.get(x[key], 0) + _overlap(sr, ss, _dt(x["start"]), _dt(x["end"]))
    return max(tot, key=tot.get)


def your_day(birth, date, lat, lon, tz, d=None, highlight=None):
    """birth: {date, time, utc_offset, lat, lon}; the day at (lat, lon) with UTC offset tz."""
    c = chart.compute("Me", birth["date"], birth["time"], birth["utc_offset"], birth["lat"], birth["lon"])
    pos = {p["body"]: p for p in c["positions"]}
    moon = pos["Moon"]
    natal_sign = P.SIGNS.index(moon["sign"])
    natal_nak = chart.NAKS.index(moon["nakshatra"])
    bird = c["pancha_pakshi"]["bird"]
    if d is None:
        d = daily.daily(date, lat, lon, tz)
    if highlight is None:
        import highlight as H
        highlight = H.highlight(date, lat, lon, tz, d=d)
    sr, ss = _dt(d["sunrise"]), _dt(d["sunset"])
    today = sr.date()

    taras = [{**tara_of(natal_nak, n["name"]), "nakshatra": n["name"], "start": n["start"], "end": n["end"]}
             for n in d["nakshatra"]]
    msegs = moon_segments(sr, ss, tz)
    moons = []
    for s, a, b in msegs:
        h = house(natal_sign, s)
        moons.append({"sign": P.SIGNS[s], "house": h, "nature": chandra_nature(h), "start": _iso(a), "end": _iso(b)})
    ch8 = next((m for m in moons if m["house"] == 8), None)
    chandrashtama = None
    if ch8:
        a, b = sign_span(_dt(ch8["start"]), tz, P.SIGNS.index(ch8["sign"]))
        chandrashtama = {"start": _iso(a), "end": _iso(b)}
    yamas = bird_yamas(bird, d, lat, lon)
    kc = highlight.get("keep_clear", []) if highlight else []
    wins = [w for w in (highlight.get("windows", []) if highlight else []) if not w.get("own")]
    strong = (_dt(highlight["strong_from"]), _dt(highlight["strong_to"])) if highlight and highlight.get("strong_from") else None
    best = best_hour(sr, ss, taras, yamas, kc, wins, strong)
    dasha = running_dasha(c["vimshottari"], date)

    tara_main = _main(taras, sr, ss)
    chandra_main = _main(moons, sr, ss)
    v = verdict(bool(chandrashtama), tara_main, chandra_main)

    # the reason line
    if chandrashtama:
        e, e_hi = _when(_dt(chandrashtama["end"]), today)
        why = (f"The Moon is passing the 8th from your Moon (Chandrashtama) until {e}. "
               "Keep to routine work; leave big starts for later.")
        why_hi = f"चंद्रमा आपकी जन्म राशि से आठवें भाव में है (चंद्राष्टम), {e_hi} तक। नियमित कार्य करें; बड़े आरंभ बाद के लिए रखें।"
    else:
        tm = next(t for t in taras if t["nature"] == tara_main)
        mm = next(m for m in moons if m["nature"] == chandra_main)
        why = f"{tm['tara']} Tara and the Moon {mm['house']}{_ord(mm['house'])} from yours."
        why_hi = f"{i18n.tr(tm['tara'], 'hi')} तारा और चंद्रमा आपकी राशि से {mm['house']}वें भाव में।"

    up = []
    if chandrashtama:
        up.append({"what": "Chandrashtama ends", "what_hi": "चंद्राष्टम समाप्त", "at": chandrashtama["end"]})
    for ch in dasha_changes(c["vimshottari"], date)[:4]:
        up.append({"what": f"{ch['level']}: {ch['lord']} begins",
                   "what_hi": f"{i18n.tr(ch['level'], 'hi')}: {i18n.tr(ch['lord'], 'hi')} आरंभ", "at": ch["date"]})

    return {
        "date": d["date"], "sunrise": d["sunrise"], "sunset": d["sunset"],
        "natal": {"moon_sign": moon["sign"], "nakshatra": moon["nakshatra"], "lagna": pos["Ascendant"]["sign"], "bird": bird},
        "verdict": v, "headline": HEAD[v][0], "headline_hi": HEAD[v][1], "why": why, "why_hi": why_hi,
        "chandra": moons, "chandrashtama": chandrashtama, "tara": taras, "dasha": dasha,
        "bird": {"name": bird, "yamas": yamas}, "best": best, "keep_clear": kc, "coming": up,
    }


def _ord(n):
    return "th" if 10 <= n % 100 <= 20 else {1: "st", 2: "nd", 3: "rd"}.get(n % 10, "th")


def compact(r, next_sunrise=None):
    """The few words a home screen widget shows: the headline, a short reason and the best hour (22 Dec 2026)."""
    sr, ss = _dt(r["sunrise"]), _dt(r["sunset"])
    ch = max(r["chandra"], key=lambda m: _overlap(sr, ss, _dt(m["start"]), _dt(m["end"])))
    t = max(r["tara"], key=lambda x: _overlap(sr, ss, _dt(x["start"]), _dt(x["end"])))
    if r["chandrashtama"]:
        e, e_hi = _when(_dt(r["chandrashtama"]["end"]), sr.date())
        brief, brief_hi = f"Chandrashtama to {e}", f"चंद्राष्टम {e_hi} तक"
    else:
        brief = f"{ch['house']}{_ord(ch['house'])} Moon · {t['tara']} Tara"
        brief_hi = f"{ch['house']}वाँ चंद्र · {i18n.tr(t['tara'], 'hi')} तारा"
    return {"date": r["date"], "sunrise": r["sunrise"], "next_sunrise": next_sunrise, "verdict": r["verdict"],
            "headline": r["headline"], "headline_hi": r["headline_hi"], "brief": brief, "brief_hi": brief_hi,
            "moon_house": ch["house"], "tara": t["tara"], "tara_hi": i18n.tr(t["tara"], "hi"),
            "best": {"start": r["best"]["start"], "end": r["best"]["end"]} if r["best"] else None,
            "chandrashtama": r["chandrashtama"], "bird": r["natal"]["bird"],
            # the four tiles of the Your Day widgets (Arcchit's Option A, 22 Dec 2026): the parts through the day
            "taras": [{"tara": x["tara"], "tara_hi": i18n.tr(x["tara"], "hi"), "nature": x["nature"], "start": x["start"], "end": x["end"]}
                      for x in r["tara"]],
            "moons": [{"house": m["house"], "nature": m["nature"], "start": m["start"], "end": m["end"]} for m in r["chandra"]],
            "dasha": {"maha": r["dasha"]["mahadasha"], "antar": r["dasha"]["antardasha"]} if r["dasha"] else None}


def natal_bird(birth):
    c = chart.compute("Me", birth["date"], birth["time"], birth["utc_offset"], birth["lat"], birth["lon"])
    return c["pancha_pakshi"]["bird"]
