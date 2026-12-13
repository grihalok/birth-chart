"""Day's Highlight (draft, 12 Dec 2026): the day's Panchang read as plain guidance.

Every reading comes from Arcchit's course "Panchanga: The Five Limbs of Time" (rules written out in
claude/app/DAY-HIGHLIGHT-RULES.md). The way the five limbs are combined and the best-window rule are
proposals still to be confirmed by Arcchit.
"""
from datetime import datetime, timedelta
import daily

# ---------------------------------------------------------------- the course tables, condensed
# Vara / Nakshatra groups (Lecture 2): weekday 0 = Monday
VARA_GROUP = ["Movable", "Fierce", "Mixed", "Swift", "Soft", "Sharp", "Fixed"]
NAK_GROUP = {}
for g, names in {
        "Fixed": ["Rohini", "Uttara Phalguni", "Uttara Ashadha", "Uttara Bhadrapada"],
        "Movable": ["Punarvasu", "Swati", "Shravana", "Dhanishta", "Shatabhisha"],
        "Fierce": ["Bharani", "Magha", "Purva Phalguni", "Purva Ashadha", "Purva Bhadrapada"],
        "Mixed": ["Krittika", "Vishakha"],
        "Swift": ["Ashwini", "Pushya", "Hasta"],
        "Soft": ["Mrigashira", "Chitra", "Anuradha", "Revati"],
        "Sharp": ["Ardra", "Ashlesha", "Jyeshtha", "Mula"]}.items():
    for n in names:
        NAK_GROUP[n] = g
# good for / avoid of each group, shortened from the Lecture 2 tables
GROUP_GOOD = {"Fixed": "anything meant to last", "Movable": "travel and work that grows",
              "Swift": "short trips and quick tasks", "Soft": "the arts and celebrations",
              "Mixed": "worship and everyday buying", "Fierce": "confronting opponents and demolition",
              "Sharp": "firm, decisive and private work"}
GROUP_AVOID = {"Fixed": "quick-exit deals", "Movable": "permanent commitments",
               "Swift": "heavy, permanent ventures", "Soft": "confrontation",
               "Mixed": "extreme actions", "Fierce": "ceremonies, marriage and the arts",
               "Sharp": "celebrations, Griha Pravesh or the arts"}
GROUP_MARK = {"Fixed": "good", "Movable": "good", "Swift": "good", "Soft": "good",
              "Mixed": "mixed", "Fierce": "avoid", "Sharp": "avoid"}
VARA_MARK = {"Fixed": "good", "Movable": "good", "Swift": "good", "Soft": "good", "Mixed": "good",
             "Fierce": "mixed", "Sharp": "mixed"}

# Tithi Muhurta use (one card per Tithi); 1-15 in each paksha, 30 = Amavasya
TITHI = {1: ("good", "new beginnings and travel", None), 2: ("mixed", "sowing and going public", "big decisions"),
         3: ("good", "family matters and investments", None), 4: ("avoid", "purification and clearing", "new starts"),
         5: ("good", "study and romance", None), 6: ("good", "construction and property", None),
         7: ("mixed", "worship and sadhana", None), 8: ("mixed", "contemplation", "major decisions"),
         9: ("mixed", "overcoming obstacles", None), 10: ("good", "outreach", None),
         11: ("good", "study, exams and interviews", None), 12: ("good", "trade and charity", None),
         13: ("good", "learning and travel", None), 14: ("mixed", "fasting and sadhana", None),
         15: ("mixed", "spiritual practice", "worldly beginnings"), 30: ("avoid", "Pitru rites and meditation", "material undertakings")}

# Yoga (Lecture 3 table): mark, good for, Ghati Tyajya in ghatis ("all" = the whole Yoga, "half" = first half)
YOGA = {"Vishkumbha": ("mixed", "overcoming obstacles", 3), "Priti": ("good", "work that needs goodwill", 0),
        "Ayushman": ("good", "health and wealth", 0), "Saubhagya": ("good", "every kind of action", 0),
        "Shobhana": ("good", "the arts and honourable work", 0), "Atiganda": ("avoid", None, 6),
        "Sukarma": ("good", "action and business", 0), "Dhriti": ("good", "work that needs patience", 0),
        "Shoola": ("avoid", None, 5), "Ganda": ("avoid", None, 6), "Vriddhi": ("good", "business and growth", 0),
        "Dhruva": ("good", "learning and lasting gains", 0), "Vyaghata": ("avoid", None, 9),
        "Harshana": ("good", "fame and popularity", 6), "Vajra": ("avoid", None, 3),
        "Siddhi": ("good", "success in any undertaking", 0), "Vyatipata": ("avoid", None, "all"),
        "Variyan": ("mixed", "ambition and enterprise", 1.5), "Parigha": ("avoid", None, "half"),
        "Shiva": ("good", "peace and marriage", 0), "Siddha": ("good", "using special skills", 0),
        "Sadhya": ("good", "accomplishment", 0), "Shubha": ("good", "wealth and happiness", 0),
        "Shukla": ("good", "eloquence and success", 0), "Brahma": ("good", "wisdom and scholarship", 0),
        "Indra": ("mixed", "public work", 0), "Vaidhriti": ("avoid", None, "all")}

YOGA["Vishkambha"] = YOGA["Vishkumbha"]
YOGA["Shula"] = YOGA["Shoola"]

# Karana (Lecture 6)
FIXED_K = {"Shakuni", "Chatushpada", "Naga", "Kimstughna"}


# ---------------------------------------------------------------- Muhurta Chintamani, Shubhashubha Prakarana
# weekday index here is Python's (Monday 0 ... Sunday 6); tithi n15 = 1..15 in the paksha (Amavasya 15)
GROUP_OF = {1: "Nanda", 6: "Nanda", 11: "Nanda", 2: "Bhadra", 7: "Bhadra", 12: "Bhadra", 3: "Jaya", 8: "Jaya", 13: "Jaya",
            4: "Rikta", 9: "Rikta", 14: "Rikta", 5: "Purna", 10: "Purna", 15: "Purna"}
SIDDHA = {4: "Nanda", 2: "Bhadra", 1: "Jaya", 5: "Rikta", 3: "Purna"}                       # 1.4
MRITYU = {6: "Nanda", 0: "Bhadra", 1: "Nanda", 2: "Jaya", 3: "Rikta", 4: "Bhadra", 5: "Purna"}   # 1.5
DAGDHA_NAK = {6: "Bharani", 0: "Chitra", 1: "Uttara Ashadha", 2: "Dhanishta", 3: "Uttara Phalguni", 4: "Jyeshtha", 5: "Revati"}
KRAKACHA = {6: 12, 0: 11, 1: 10, 2: 9, 3: 8, 4: 7, 5: 6}                                  # 1.6
SAMVARTAKA = {2: 1, 6: 7}
DAGDHA_T = {6: 12, 0: 11, 1: 5, 2: 3, 3: 6, 4: 8, 5: 9}                                   # 1.8
VISHAKHYA = {6: 4, 0: 6, 1: 7, 2: 2, 3: 8, 4: 9, 5: 7}
HUTASHANA = {6: 12, 0: 6, 1: 7, 2: 8, 3: 9, 4: 10, 5: 11}
YAMAGHANTA = {6: "Magha", 0: "Vishakha", 1: "Ardra", 2: "Mula", 3: "Krittika", 4: "Rohini", 5: "Hasta"}   # 1.9
NINDYA = {12: {"Ashlesha"}, 1: {"Uttara Ashadha"}, 2: {"Anuradha"}, 5: {"Magha"},
          3: {"Uttara Phalguni", "Uttara Ashadha", "Uttara Bhadrapada"}, 11: {"Rohini"}, 13: {"Swati", "Chitra"},
          7: {"Hasta", "Mula"}, 9: {"Krittika"}, 8: {"Purva Bhadrapada"}, 6: {"Rohini"}}   # 1.11-13
PAKSHARANDHRA = {4: 8, 6: 9, 8: 14, 9: 25, 12: 10, 14: 5}                                 # 1.36, ghatis


def kuyogas(wd, n15, nak):
    out = []
    g = GROUP_OF[n15]
    if MRITYU.get(wd) == g: out.append("Mrityu")
    if KRAKACHA.get(wd) == n15: out.append("Krakacha")
    if SAMVARTAKA.get(wd) == n15: out.append("Samvartaka")
    if DAGDHA_T.get(wd) == n15: out.append("Dagdha")
    if VISHAKHYA.get(wd) == n15: out.append("Vishakhya")
    if HUTASHANA.get(wd) == n15: out.append("Hutashana")
    if DAGDHA_NAK.get(wd) == nak: out.append("Dagdha Nakshatra")
    if YAMAGHANTA.get(wd) == nak: out.append("Yamaghanta")
    if nak in NINDYA.get(n15, ()): out.append("Nindya")
    return out


def karana_mark(k):
    if k == "Vishti" or k in FIXED_K:
        return "avoid"
    return "good"


# ---------------------------------------------------------------- helpers
def T(s):
    return datetime.strptime(s, "%Y-%m-%dT%H:%M")


def t12(t):
    h = t.hour % 12 or 12
    return f"{h}:{t.minute:02d} {'am' if t.hour < 12 else 'pm'}"


def span12(a, b):
    sa, sb = t12(a), t12(b)
    if sa[-2:] == sb[-2:]:
        return f"{sa[:-3]}–{sb}"
    return f"{sa}–{sb}"


def at(items, t):
    """the item of a limb list (name, start, end) running at time t"""
    for it in items:
        if T(it["start"]) <= t < T(it["end"]):
            return it
    return items[-1]


def tithi_no(name):
    paksha, nm = name.split(" ", 1)
    import panchang as P
    if nm == "Amavasya":
        return 30
    if nm == "Purnima":
        return 15
    return P.TITHIS.index(nm) + 1


def limbs_at(d, t):
    sr, ss = T(d["sunrise"]), T(d["sunset"])
    noon = sr + (ss - sr) / 2
    wd = sr.weekday()
    vg = VARA_GROUP[wd]
    ti = at(d["tithi"], t); na = at(d["nakshatra"], t); yo = at(d["yoga"], t); ka = at(d["karana"], t)
    tn = tithi_no(ti["name"]); ng = NAK_GROUP[na["name"]]
    n15 = 15 if tn == 30 else tn
    krishna = ti["name"].startswith("Krishna") or tn == 30
    tm = TITHI[tn][0]
    # MC 1.4: Shukla 1-5 and Krishna 11-15 are the weak parts of the paksha
    if tm == "good" and ((not krishna and n15 <= 5) or (krishna and n15 >= 11)):
        tm = "mixed"
    # MC 1.36: the opening ghatis of a Paksharandhra tithi
    rand = PAKSHARANDHRA.get(n15)
    if rand and t < T(ti["start"]) + timedelta(minutes=24 * rand):
        tm = "avoid"
    elif n15 == 4:
        tm = "mixed"
    if krishna and n15 == 14 and t < T(ti["start"]) + (T(ti["end"]) - T(ti["start"])) / 2:
        tm = "avoid"
    vm = VARA_MARK[vg]
    if vg == "Fierce" and t >= noon:            # MC 1.42: Tuesday is good after midday
        vm = "good"
    ym = YOGA[yo["name"]][0]
    if yo["name"] in ("Vyatipata", "Vaidhriti") and t >= noon:   # MC 1.42
        ym = "mixed"
    km = karana_mark(ka["name"])
    if ka["name"] == "Vishti":
        bh = [x for x in d["bhadra"] if T(x["start"]) <= t < T(x["end"])]
        earth = bool(bh) and bh[0]["vaas"] == "Prithvi"
        km = "avoid" if (earth and t < noon) else "mixed"      # MC 1.45 residence, 1.42 after midday
    good_yogas = [y["name"] for y in d["special_yogas"] if y["kind"] == "good" and T(y["start"]) <= t < T(y["end"])]
    siddha = SIDDHA.get(wd) == GROUP_OF[n15]
    if siddha:
        good_yogas.append("Siddha Yoga")
    bad = kuyogas(wd, n15, na["name"])
    cancelled = bool(bad and good_yogas)        # MC 1.42: a good yoga at the same time cancels a bad one
    marks = {"vara": vm, "tithi": tm, "nakshatra": GROUP_MARK[ng], "yoga": ym, "karana": km}
    score = sum(1 for m in marks.values() if m == "good") - sum(1 for k in ("tithi", "yoga", "karana") if marks[k] == "avoid")
    if good_yogas: score += 1
    if bad and not cancelled: score -= 1
    return {"vara_group": vg, "tithi": ti, "tn": tn, "nak": na, "ng": ng, "yoga": yo, "karana": ka, "marks": marks,
            "score": max(0, min(5, score)), "lifts": good_yogas, "kuyogas": [] if cancelled else bad,
            "cancelled": bad if cancelled else []}


def blocked(d):
    """stretches kept out of every window, with their names"""
    out = []
    for k, nm in [("rahu_kaal", "Rahu Kaal"), ("yamaganda", "Yamaganda"), ("gulika", "Gulika")]:
        out.append((T(d[k]["start"]), T(d[k]["end"]), nm))
    for x in d["dur_muhurta"]:
        out.append((T(x["start"]), T(x["end"]), "Dur Muhurta"))
    for x in d["varjyam"]:
        out.append((T(x["start"]), T(x["end"]), "Varjyam"))
    sr, ss = T(d["sunrise"]), T(d["sunset"]); noon = sr + (ss - sr) / 2
    for x in d["bhadra"]:
        if x["vaas"] == "Prithvi":
            a0, b0 = T(x["start"]), min(T(x["end"]), noon)
            if b0 > a0: out.append((a0, b0, "Bhadra"))
    out.append((noon - timedelta(minutes=4), noon + timedelta(minutes=4), "Midday"))   # MC 1.32, MM 1.2: 10 palas either side
    for x in d["tithi"]:
        n = tithi_no(x["name"]); n = 15 if n == 30 else n
        if n in PAKSHARANDHRA:
            a0 = T(x["start"]); out.append((a0, a0 + timedelta(minutes=24 * PAKSHARANDHRA[n]), "Paksharandhra"))
    for y in d["yoga"]:
        g = YOGA[y["name"]][2]
        a, b = T(y["start"]), T(y["end"])
        if g == "all":
            out.append((a, min(b, noon) if b > noon else b, y["name"] + " Yoga"))
        elif g == "half":
            out.append((a, a + (b - a) / 2, y["name"] + " Yoga, first half"))
        elif g:
            out.append((a, a + timedelta(minutes=24 * g), y["name"] + " Yoga, opening ghatis"))
    return out


def windows(d):
    sr, ss = T(d["sunrise"]), T(d["sunset"])
    cands = [(T(c["start"]), T(c["end"]), c["name"] + " Choghadiya", {"Amrit": 2, "Shubh": 1, "Labh": 1}[c["name"]])
             for c in d["choghadiya"]["day"] if c["name"] in ("Amrit", "Shubh", "Labh")]
    cands.append((T(d["abhijit"]["start"]), T(d["abhijit"]["end"]), "Abhijit Muhurta", 1))
    blk = blocked(d)
    found = []
    for a, b, label, bonus in cands:
        # cut the candidate around every blocked stretch and around limb changes
        pieces = [(a, b)]
        for x0, x1, _ in blk:
            nxt = []
            for p0, p1 in pieces:
                if x1 <= p0 or x0 >= p1:
                    nxt.append((p0, p1))
                else:
                    if x0 > p0: nxt.append((p0, x0))
                    if x1 < p1: nxt.append((x1, p1))
            pieces = nxt
        for p0, p1 in pieces:
            if p0 < sr or p1 > ss or (p1 - p0) < timedelta(minutes=24):
                continue
            L = limbs_at(d, p0 + (p1 - p0) / 2)
            if any(L["marks"][k] == "avoid" for k in ("tithi", "karana", "yoga")) or L["kuyogas"]:
                own = True      # offered only for the Tithi's own uses
            else:
                own = False
            # Muhurta Martanda 1.2: the hora of a malefic is not for auspicious work; used to rank, not to block
            mid = p0 + (p1 - p0) / 2
            hl = next((h["lord"] for h in d["horas"]["day"] if T(h["start"]) <= mid < T(h["end"])), "")
            hb = -1 if hl in ("Sun", "Mars", "Saturn") else 1
            found.append({"start": p0, "end": p1, "why": label, "score": L["score"] * 2 + bonus + hb - (4 if own else 0),
                          "own": own, "limbs": L})
    found.sort(key=lambda w: w["start"])
    joined = []
    for w in found:
        if joined and w["start"] <= joined[-1]["end"] and w["own"] == joined[-1]["own"]:
            j = joined[-1]
            if w["end"] > j["end"]: j["end"] = w["end"]
            j["score"] = max(j["score"], w["score"])
            if w["why"] not in j["why"]: j["why"] += " · " + w["why"]
        else:
            joined.append(dict(w))
    found = sorted(joined, key=lambda w: (-w["score"], w["start"]))
    best = []
    for w in found:
        if all(not (w["start"] < o["end"] and o["start"] < w["end"]) for o in best):
            best.append(w)
        if len(best) == 2:
            break
    best = sorted(best, key=lambda w: w["start"])
    return best


# ---------------------------------------------------------------- the words people read (polished 12 Dec 2026)
# what each limb suits, as short items; Nakshatra from MC 2.2-2.8, Tithi from the course's Muhurta use, Yoga from Lecture 3
NAK_ITEMS = {"Fixed": ["anything meant to last"], "Movable": ["travel", "buying vehicles"],
             "Swift": ["trade", "learning", "short trips"], "Soft": ["music", "new clothes", "friendships"],
             "Mixed": ["routine work"], "Fierce": [], "Sharp": []}
TITHI_ITEMS = {1: ["new beginnings", "travel"], 2: ["sowing", "going public"], 3: ["family matters", "investments"],
               4: ["clearing out", "purification"], 5: ["study", "romance"], 6: ["construction", "property"],
               7: ["worship", "sadhana"], 8: ["contemplation"], 9: ["tackling obstacles"], 10: ["outreach", "public work"],
               11: ["study", "exams", "interviews"], 12: ["trade", "charity"], 13: ["learning", "travel"],
               14: ["fasting", "sadhana"], 15: ["spiritual practice"], 30: ["Pitru rites", "meditation"]}
YOGA_ITEMS = {"Vishkumbha": ["overcoming obstacles"], "Vishkambha": ["overcoming obstacles"], "Priti": ["winning goodwill"],
              "Ayushman": ["health matters"], "Saubhagya": [], "Shobhana": ["the arts"], "Sukarma": ["business"],
              "Dhriti": ["patient, steady work"], "Vriddhi": ["business", "growth"], "Dhruva": ["lasting gains"],
              "Harshana": ["public appearances"], "Siddhi": [], "Variyan": ["enterprise"], "Shiva": ["marriage talks"],
              "Siddha": ["specialist skills"], "Sadhya": ["finishing tasks"], "Shubha": ["wealth"],
              "Shukla": ["public speaking"], "Brahma": ["scholarship"], "Indra": ["public work"]}
# the good yogas, in a line each (MC 1.4, 1.27, 1.28-29)
LIFT_LINE = {"Ravi Yoga": "Ravi Yoga is in force, which clears the day's smaller flaws.",
             "Sarvartha Siddhi Yoga": "Sarvartha Siddhi Yoga is running: work begun now tends to succeed.",
             "Amrit Siddhi Yoga": "Amrit Siddhi Yoga adds its blessing to work begun now.",
             "Siddha Yoga": "It is a Siddha day: what is begun is fulfilled."}


def items(L):
    """what a stretch of the day suits: up to three items, Nakshatra first (the limb that shapes the mind)"""
    out = []
    if L["marks"]["nakshatra"] == "good" and not (L["ng"] == "Soft" and L["vara_group"] in ("Fierce", "Sharp")):
        out += NAK_ITEMS[L["ng"]]
    if L["marks"]["tithi"] in ("good", "mixed") or L["tn"] in (4, 30):
        out += TITHI_ITEMS[L["tn"]]
    if L["marks"]["yoga"] == "good":
        out += YOGA_ITEMS.get(L["yoga"]["name"], [])
    if L["karana"]["name"] == "Vanija":
        out.append("negotiation")
    seen = []
    for o in out:
        if o not in seen:
            seen.append(o)
    return seen[:3]


def suits(L):
    return items(L)


def listing(xs):
    if not xs: return ""
    if len(xs) == 1: return xs[0]
    return ", ".join(xs[:-1]) + " and " + xs[-1]


def highlight(date, lat, lon, tz, d=None):
    """the Day's Highlight for one date and place; pass the day dict from daily.daily() when you have it"""
    if d is None:
        d = daily.daily(date, lat, lon, tz)
    sr, ss = T(d["sunrise"]), T(d["sunset"])
    # change points of the limbs during daylight
    noon = sr + (ss - sr) / 2
    pts = {T(x["end"]) for k in ("tithi", "nakshatra", "yoga", "karana") for x in d[k]}
    pts |= {noon} | {x[1] for x in blocked(d) if x[2] == "Paksharandhra"}
    pts |= {T(y["start"]) for y in d["special_yogas"]} | {T(y["end"]) for y in d["special_yogas"]}
    cuts = sorted(p for p in pts if sr < p < ss)
    bounds = [sr] + cuts + [ss]
    segs = []
    for a, b in zip(bounds, bounds[1:]):
        if b - a < timedelta(minutes=30):
            continue
        segs.append((a, b, limbs_at(d, a + (b - a) / 2)))
    best = max(s[2]["score"] for s in segs)
    worst = min(s[2]["score"] for s in segs)
    longs = [x for x in segs if x[1] - x[0] >= timedelta(minutes=75)] or segs
    strong = max(longs, key=lambda s: (s[2]["score"], (s[1] - s[0]).seconds))
    best = strong[2]["score"]
    # avoid notes with their span; Tithi, Karana and Yoga notes first, the weekday's last
    raw = []
    for a, b, L in segs:
        if L["kuyogas"]:
            raw.append((a, b, f"auspicious beginnings ({L['kuyogas'][0]} Yoga)"))
        nt = TITHI[L["tn"]][2] or "new starts"
        if L["marks"]["tithi"] == "avoid":
            raw.append((a, b, nt))
        elif TITHI[L["tn"]][2] and L["marks"]["tithi"] == "mixed":
            raw.append((a, b, TITHI[L["tn"]][2]))
        if L["marks"]["karana"] == "avoid":
            raw.append((a, b, "new work (Bhadra)" if L["karana"]["name"] == "Vishti" else "new beginnings"))
        if L["marks"]["yoga"] == "avoid":
            raw.append((a, b, "anything new"))
    merged = []
    for a, b, w in raw:
        for m in merged:
            if m[2] == w and abs((a - m[1]).total_seconds()) < 60:
                m[1] = b; break
        else:
            merged.append([a, b, w])
    vg = VARA_GROUP[sr.weekday()]
    if VARA_MARK[vg] != "good":
        merged.append([sr, noon if vg == "Fierce" else ss, GROUP_AVOID[vg]])
    def scope(a, b):
        if a <= sr + timedelta(minutes=30) and b >= ss - timedelta(minutes=30): return "today"
        if a <= sr + timedelta(minutes=30): return f"until {t12(b)}"
        if b >= ss - timedelta(minutes=30): return f"from {t12(a)}"
        return f"from {t12(a)} to {t12(b)}"
    nsr = T(d["next_sunrise"]) if "T" in d["next_sunrise"] else None
    day_notes = []
    for x in d["tithi"]:
        a0, b0 = T(x["start"]), T(x["end"])
        if nsr and a0 > sr and b0 < nsr:
            day_notes.append(f"{x['name'].replace('Shukla Purnima', 'Purnima').replace('Krishna Amavasya', 'Amavasya')} is a kshaya tithi today")
        if nsr and a0 < sr and b0 > nsr:
            day_notes.append(f"{x['name'].replace('Shukla Purnima', 'Purnima').replace('Krishna Amavasya', 'Amavasya')} is a vriddhi tithi today")
    try:                                   # Sankranti: the Sun's sign at the next sunrise differs from today's
        import swisseph as _swe, panchang as _P
        u = T(d["next_sunrise"]) - timedelta(hours=tz)
        jd = _swe.julday(u.year, u.month, u.day, u.hour + u.minute / 60)
        signs = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"]
        if signs[int(_P.sid(jd, _swe.SUN) // 30)] != d["sun_sign"]:
            day_notes.append("Sankranti: the Sun changes sign before tomorrow's sunrise")
    except Exception:
        pass
    avoid = [(scope(a, b), w) for a, b, w in merged]
    def skind(a, b):
        if a <= sr + timedelta(minutes=30) and b >= ss - timedelta(minutes=30): return "today"
        if a <= sr + timedelta(minutes=30): return "until"
        if b >= ss - timedelta(minutes=30): return "from"
        return "between"
    s2rec = None
    # ---- sentence 1: the character of the day and what it suits
    part = "day"
    if best >= 3 and best - worst >= 1 and len(segs) > 1:
        if strong[0] < sr + (ss - sr) / 3:
            part = "morning"
        elif strong[1] > ss - (ss - sr) / 3:
            part = "afternoon"
    its = listing(items(strong[2]))
    if day_notes:
        best = max(0, best - 1)
    # headline and first line of the body, for the card; s1 is the same as one sentence
    if best >= 5:
        headline, body1 = f"A strong {part}", (f"Good for {its}." if its else "Good for most work.")
    elif best == 4:
        headline, body1 = f"A good {part}", (f"Good for {its}." if its else "Good for most work.")
    elif best == 3:
        headline, body1 = f"A mixed {part}", (f"Still fine for {its}." if its else "Keep to routine work.")
    elif best == 2:
        headline, body1 = "A day to go gently", (f"Keep to {its}." if its else "Keep to routine work.")
    else:
        headline, body1 = "A day for routine work", (f"It also suits {its}." if its else "Keep important things for another day.")
    if best >= 5:
        s1 = f"A strong {part} for {its}." if its else f"A strong {part} for most work."
    elif best == 4:
        s1 = f"A good {part} for {its}." if its else f"A good {part} for most work."
    elif best == 3:
        s1 = f"A mixed {part}, still fine for {its}." if its else f"A mixed {part}: keep to routine work."
    elif best == 2:
        s1 = f"A day to go gently: keep to {its}." if its else "A day to go gently: keep to routine work."
    else:
        s1 = "A day for routine work" + (f", or for {its}." if its else ".")
    s1 = s1.replace("A afternoon", "An afternoon").replace("A mixed afternoon", "A mixed afternoon")
    # ---- sentence 2: a good yoga, if one carries the day
    lift = strong[2]["lifts"]
    s_lift = LIFT_LINE.get(lift[0], "") if lift else ""
    if day_notes or (avoid and avoid[0][0] == "today" and "beginnings" in avoid[0][1]):
        s_lift = ""        # a blessing next to a whole-day warning reads as a contradiction
    # ---- sentence 3: what to hold back, with its time
    s2 = ""
    if day_notes:
        n = day_notes[0]
        if n.startswith("Sankranti"):
            s2 = "It is Sankranti, when the Sun changes sign, so keep new beginnings for another day."
            s2rec = ("sankranti",)
        else:
            s2 = n[0].upper() + n[1:] + ", so keep new beginnings for another day."
            s2rec = ("kshaya" if "kshaya" in n else "vriddhi", n.split(" is a ")[0])
    elif avoid:
        sc, what = avoid[0]
        a0, b0 = merged[0][0], merged[0][1]
        reason = ""
        if what.startswith("new work ("):
            reason = "Bhadra"; what = "new work"
        if what.startswith("auspicious beginnings ("):
            reason = what[what.index("(") + 1:-1]; what = "new beginnings"
        elif what == "anything new":
            what = "starting anything new"
        if what in ("ceremonies, marriage and the arts", "celebrations, Griha Pravesh or the arts", "quick-exit deals",
                    "permanent commitments", "heavy, permanent ventures", "confrontation", "extreme actions"):
            s2 = (f"Not a day for {what}." if sc == "today" else f"{sc[0].upper() + sc[1:]}, leave {what} aside.")
            s2rec = ("avoid", skind(a0, b0), a0, b0, what, reason, True)
        else:
            verb = "hold off on " if not what.startswith("starting") else "hold off on "
            s2 = (f"Hold off on {what} today" if sc == "today" else f"{sc[0].upper() + sc[1:]}, {verb}{what}")
            s2 += f" ({reason})." if reason else "."
            s2rec = ("avoid", skind(a0, b0), a0, b0, what, reason, False)
    verdict = " ".join(x for x in (s1, s_lift, s2) if x)
    body = " ".join(x for x in (body1, s_lift, s2) if x)
    wins = windows(d)
    import highlight_hi as H
    hi_body = " ".join(x for x in (H.body1(best, items(strong[2])), H.LIFT_LINE.get(lift[0], "") if s_lift else "", H.hold(s2rec)) if x)
    keep = [(T(d[k]["start"]), T(d[k]["end"]), nm) for k, nm in (("gulika", "Gulika"), ("rahu_kaal", "Rahu Kaal"), ("yamaganda", "Yamaganda"))]
    keep += [(T(x["start"]), T(x["end"]), "Varjyam") for x in d["varjyam"] if T(x["start"]) < ss and T(x["end"]) > sr]
    keep += [(a0, b0, w) for a0, b0, w in blocked(d) if w in ("Bhadra", "Paksharandhra") or w.endswith("Yoga") or "Yoga," in w]
    keep = sorted({(max(a0, sr), min(b0, ss), w) for a0, b0, w in keep if b0 > sr and a0 < ss and b0 - a0 >= timedelta(minutes=10)})
    keep_clear = [{"name": "Opening ghatis of the tithi" if w == "Paksharandhra" else w, "start": a0.strftime("%Y-%m-%dT%H:%M"),
                   "end": b0.strftime("%Y-%m-%dT%H:%M"), "time": span12(a0, b0), "name_hi": H.keep_name(w), "time_hi": H.span(a0, b0)}
                  for a0, b0, w in keep]
    return {"date": date, "weekday": sr.strftime("%A"), "verdict": verdict, "headline": headline, "body": body, "strength": best,
            "strong_from": strong[0].strftime("%Y-%m-%dT%H:%M"), "strong_to": strong[1].strftime("%Y-%m-%dT%H:%M"),
            "keep_clear": keep_clear,
            "strong": (t12(strong[0]), t12(strong[1])),
            "windows": [{"time": span12(w["start"], w["end"]), "why": w["why"], "own": w["own"],
                         "start": w["start"].strftime("%Y-%m-%dT%H:%M"), "end": w["end"].strftime("%Y-%m-%dT%H:%M"),
                         "lifts": w["limbs"]["lifts"],
                         "suits": suits(w["limbs"]), "time_hi": H.span(w["start"], w["end"]), "why_hi": H.why(w["why"]),
                         "lifts_hi": [H.name(x) for x in w["limbs"]["lifts"]],
                         "suits_hi": H.items(suits(w["limbs"]))} for w in wins],
            "headline_hi": H.headline(best, part), "body_hi": hi_body,
            "limbs": f"{d['tithi'][0]['name']}, {d['nakshatra'][0]['name']}, {d['yoga'][0]['name']}, {d['karana'][0]['name']}"}


if __name__ == "__main__":
    import json, sys
    print(json.dumps(highlight(sys.argv[1] if len(sys.argv) > 1 else "2026-12-12", 28.6139, 77.2090, 5.5), indent=1))
