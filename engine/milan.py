"""Kundli Milan: Ashtakoota (36 gunas) and Mangal dosha for two charts.

Checked against Parashara's Light 9 (15 Dec 2026): ten sample pairs and a real pair, every koota and
the Dosha column. PL differs from B.V. Raman's tables in four places, kept here: Yoni Horse-Sheep 3 and
Horse-Serpent 2, Vashya Jalachara-Vanachara 0, Gana Deva boy with Rakshasa girl 0; and in Tara only the
even taras count (Janma and Parama Mitra do not).
Input: two chart dicts from chart.compute (boy first, then girl). Nothing is stored.
"""
from chart import NATURAL, SIGNS, SIGN_LORD, NAKS
from panchang import YONI, GANA, NADI, vashya

KOOTAS = [("Varna", 1), ("Vashya", 2), ("Tara", 3), ("Yoni", 4), ("Graha Maitri", 5),
          ("Gana", 6), ("Bhakoot", 7), ("Nadi", 8)]

VARNA_BY_ELEMENT = ["Kshatriya", "Vaishya", "Shudra", "Brahmin"]            # fire, earth, air, water
VARNA_RANK = {"Brahmin": 4, "Kshatriya": 3, "Vaishya": 2, "Shudra": 1}

VASHYA_ORDER = ["Chatushpada", "Manava", "Jalachara", "Vanachara", "Keeta"]
VASHYA_PTS = [[2, 1, 1, .5, 1],          # boy's group (rows) against the girl's (columns)
              [1, 2, .5, 0, 1],
              [1, .5, 2, 0, 1],          # Jalachara boy with Vanachara girl: 0 (PL 9)
              [0, 0, 0, 2, 0],
              [1, 1, 1, 0, 2]]

YONI_ORDER = ["Ashwa", "Gaja", "Mesha", "Sarpa", "Shwan", "Marjara", "Mushak", "Gau", "Mahish",
              "Vyaghra", "Mriga", "Vanar", "Nakul", "Simha"]
YONI_PTS = [[4, 2, 3, 2, 2, 2, 2, 1, 0, 1, 3, 3, 2, 1],
            [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0],
            [3, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1],
            [2, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2],
            [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1],
            [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1],
            [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2],
            [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1],
            [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1],
            [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1],
            [3, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1],
            [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2],
            [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2],
            [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4]]

GANA_PTS = {("Deva", "Deva"): 6, ("Deva", "Manushya"): 6, ("Deva", "Rakshasa"): 0,
            ("Manushya", "Deva"): 5, ("Manushya", "Manushya"): 6, ("Manushya", "Rakshasa"): 0,
            ("Rakshasa", "Deva"): 1, ("Rakshasa", "Manushya"): 0, ("Rakshasa", "Rakshasa"): 6}


def _moon(ch):
    p = next(x for x in ch["positions"] if x["body"] == "Moon")
    lon = p["longitude"]
    return {"lon": lon, "sign": int(lon // 30), "deg": lon % 30, "nak": int(lon // (360 / 27))}


def _view(a, b):
    """How sign lord a regards sign lord b, naturally: 1 friend, 0 neutral, -1 enemy."""
    if a == b: return 1
    fr, en = NATURAL[a]
    return 1 if b in fr else -1 if b in en else 0


def _maitri(la, lb):
    if la == lb: return 5
    s = sorted((_view(la, lb), _view(lb, la)), reverse=True)
    return {(1, 1): 5, (1, 0): 4, (0, 0): 3, (1, -1): 1, (0, -1): .5, (-1, -1): 0}[tuple(s)]


TARAS = ["Janma", "Sampat", "Vipat", "Kshema", "Pratyak", "Sadhana", "Vadha", "Mitra", "Parama Mitra"]


def _tara(frm, to):
    """Tara (1 Janma ... 9 Parama Mitra) counted from one star to the other."""
    return (to - frm) % 27 % 9 + 1


def _tara_ok(frm, to):
    return _tara(frm, to) % 2 == 0          # PL 9: only the even taras count (Janma and Parama Mitra do not)


MANGAL_HOUSES = {1, 2, 4, 7, 8, 12}
CANCEL_HOUSES = {1, 4, 7, 8, 12}
ASPECTS = {"Mars": {4, 7, 8}, "Jupiter": {5, 7, 9}, "Saturn": {3, 7, 10}}      # others aspect the 7th only


def _pos(ch):
    return {x["body"]: x for x in ch["positions"]}


def _sign(p): return int(p["longitude"] // 30)


def _sees(pos, a, b):
    """Planet a conjoins or aspects planet b (whole signs)."""
    d = (_sign(pos[b]) - _sign(pos[a])) % 12 + 1
    return d == 1 or d in ASPECTS.get(a, {7})


def mangal(ch):
    """Mars in the 1st, 2nd, 4th, 7th, 8th or 12th from the Lagna and from the Moon (as Parashara's Light 9)."""
    pos = _pos(ch)
    mars, lag, moon = (_sign(pos[b]) for b in ("Mars", "Ascendant", "Moon"))
    h_l, h_m = (mars - lag) % 12 + 1, (mars - moon) % 12 + 1
    return {"from_lagna": h_l, "from_moon": h_m, "lagna": h_l in MANGAL_HOUSES, "moon": h_m in MANGAL_HOUSES,
            "dosha": h_l in MANGAL_HOUSES or h_m in MANGAL_HOUSES}


def _own_relief(ch, who):
    """PL 9's cancellations read from one chart alone, as short reasons."""
    pos, out = _pos(ch), []
    m = pos["Mars"]; ms = _sign(m); lag = _sign(pos["Ascendant"]); moon = _sign(pos["Moon"])
    h = (ms - lag) % 12 + 1
    if h in CANCEL_HOUSES and any(_sees(pos, b, "Mars") for b in ("Moon", "Jupiter", "Mercury")):
        out.append(f"In {who}'s chart Mars, in the {_ord(h)} house, is joined or aspected by the Moon, Jupiter or Mercury.")
    if ms in (0, 7, 9) or m["vargas"]["D9"] in ("Aries", "Scorpio", "Capricorn"):
        out.append(f"In {who}'s chart Mars is exalted or in its own sign.")
    if ms in (3, 4):
        out.append(f"In {who}'s chart Mars is in {SIGNS[ms]}.")
    disp = SIGN_LORD[ms]
    if disp != "Mars":
        ds = _sign(pos[disp])
        if (ds - lag) % 12 + 1 in (1, 4, 5, 7, 9, 10) or (ds - moon) % 12 + 1 in (1, 4, 5, 7, 9, 10):
            out.append(f"In {who}'s chart the lord of Mars's sign, {disp}, is in a kendra or trikona from the Lagna or the Moon.")
    if _sees(pos, "Mercury", "Mars"):
        out.append(f"In {who}'s chart Mars is joined or aspected by Mercury.")
    return out


def _ord(n): return f"{n}{'st' if n == 1 else 'nd' if n == 2 else 'rd' if n == 3 else 'th'}"


def mangal_match(boy, girl, names=("the boy", "the girl")):
    """Mangal dosha for both, then the cancellations Parashara's Light 9 lists (15 Dec 2026)."""
    mb, mg = mangal(boy), mangal(girl)
    out = {"boy": mb, "girl": mg, "cancelled_by": []}
    if not (mb["dosha"] or mg["dosha"]):
        out["result"] = "none"
        return out
    pb, pg = _pos(boy), _pos(girl)
    hb = lambda pos, b: (_sign(pos[b]) - _sign(pos["Ascendant"])) % 12 + 1
    reasons = []
    if hb(pb, "Mars") in CANCEL_HOUSES and hb(pg, "Mars") in CANCEL_HOUSES:
        reasons.append(f"Mars is in the {_ord(hb(pb, 'Mars'))} house for {names[0]} and the {_ord(hb(pg, 'Mars'))} for {names[1]}: "
                       "with Mars so placed in both charts, the doshas cancel each other.")
    for (pm, nm), (po, no) in (((pb, names[0]), (pg, names[1])), ((pg, names[1]), (pb, names[0]))):
        if hb(pm, "Mars") in CANCEL_HOUSES and hb(po, "Saturn") in CANCEL_HOUSES:
            reasons.append(f"Mars is in the {_ord(hb(pm, 'Mars'))} house for {nm} and Saturn in the {_ord(hb(po, 'Saturn'))} for {no}.")
    for ch, m, nm in ((boy, mb, names[0]), (girl, mg, names[1])):
        if m["dosha"]:
            reasons += _own_relief(ch, nm)
    out["cancelled_by"] = reasons
    out["result"] = "cancelled" if reasons else "present"
    return out


def match(boy, girl):
    b, g = _moon(boy), _moon(girl)
    rows = []
    vb, vg = VARNA_BY_ELEMENT[b["sign"] % 4], VARNA_BY_ELEMENT[g["sign"] % 4]
    rows.append((vb, vg, 1 if VARNA_RANK[vb] >= VARNA_RANK[vg] else 0))
    wb, wg = vashya(b["sign"], b["deg"]), vashya(g["sign"], g["deg"])
    rows.append((wb, wg, VASHYA_PTS[VASHYA_ORDER.index(wb)][VASHYA_ORDER.index(wg)]))
    rows.append((NAKS[b["nak"]], NAKS[g["nak"]], 1.5 * _tara_ok(g["nak"], b["nak"]) + 1.5 * _tara_ok(b["nak"], g["nak"])))
    yb, yg = YONI[b["nak"]], YONI[g["nak"]]
    rows.append((yb, yg, YONI_PTS[YONI_ORDER.index(yb)][YONI_ORDER.index(yg)]))
    lb, lg = SIGN_LORD[b["sign"]], SIGN_LORD[g["sign"]]
    rows.append((lb, lg, _maitri(lb, lg)))
    gb, gg = GANA[b["nak"]], GANA[g["nak"]]
    rows.append((gb, gg, GANA_PTS[(gb, gg)]))
    d = (b["sign"] - g["sign"]) % 12 + 1
    rows.append((SIGNS[b["sign"]], SIGNS[g["sign"]], 0 if d in (2, 12, 5, 9, 6, 8) else 7))
    nb, ng = NADI[b["nak"]], NADI[g["nak"]]
    rows.append((nb, ng, 0 if nb == ng else 8))
    kootas = [{"koota": k, "max": m, "boy": rb, "girl": rg, "points": p,
               "dosha": (p == 0) if k in ("Gana", "Bhakoot", "Nadi") else None}      # PL 9: a dosha when the koota scores 0
              for (k, m), (rb, rg, p) in zip(KOOTAS, rows)]
    total = sum(r["points"] for r in kootas)
    return {"kootas": kootas, "total": total, "out_of": 36,
            "mangal": mangal_match(boy, girl)}


# ---------------------------------------------------------------- Dashkoota (Kalaprakashika), as Parashara's Light 9 scores it
# Worked out from sixteen PL 9 printouts of sample pairs (15 Dec 2026). Counts run from the girl's star (or sign) to the boy's.
DASHKOOTAS = [("Dhinam", 3), ("Ganam", 6), ("Mahendram", 2), ("Stree-Deergham", 2), ("Yoni", 4), ("Rashi", 7),
              ("Rashiadhipati", 5), ("Vashyam", 2), ("Rajju", 8), ("Vedhai", 2)]
DHINAM_GOOD = {2, 4, 6, 8, 9, 11, 13, 15, 17, 18, 20, 24, 26, 27}
MAHENDRAM_GOOD = {4, 7, 10, 13, 16, 19, 22, 25}
STREE_FROM = 14
RAJJU = ["Padha", "Kati", "Nabhi", "Kanta", "Siro", "Kanta", "Nabhi", "Kati", "Padha"]       # in runs of nine stars
VEDHA = [{0, 17}, {1, 16}, {2, 15}, {3, 14}, {5, 21}, {6, 20}, {7, 19}, {8, 18}, {9, 26}, {10, 25}, {11, 24},
         {12, 23}, {4, 13}, {13, 22}, {4, 22}]
VASHYA_SIGNS = {0: {4, 7}, 1: {3, 6}, 2: {5}, 3: {7, 8}, 4: {6}, 5: {11, 2}, 6: {9}, 7: {3}, 8: {11}, 9: {0, 10},
                10: {0}, 11: {9}}
YONI_ENEMY = [{"Ashwa", "Mahish"}, {"Mesha", "Vanar"}, {"Sarpa", "Nakul"}, {"Shwan", "Mriga"},
              {"Marjara", "Mushak"}, {"Gau", "Vyaghra"}]                  # PL gives Elephant with Lion 2 here
NAK_GENDER = ("M F M M N F M M F F F F M F F F M F N F F M F N M M F")   # Ashwini ... Revati; N neuter
GENDER = NAK_GENDER.split()


def _maitri_dk(la, lb):
    if {la, lb} == {"Venus", "Mars"}: return 1          # PL 9's Rashiadhipati for Mars and Venus
    return _maitri(la, lb)


def _gothram_block(sign):
    return sign // 3                     # PL 9: the same quarter of the zodiac (Aries to Gemini, ...) gives 0


def _pada(ch):
    return int(_moon(ch)["lon"] % (360 / 27) // (360 / 108)) + 1


def dashkoota(boy, girl):
    b, g = _moon(boy), _moon(girl)
    n = (b["nak"] - g["nak"]) % 27 + 1
    near = min((b["nak"] - g["nak"]) % 27, (g["nak"] - b["nak"]) % 27) <= 2
    half = near and {_pada(boy), _pada(girl)} in ({1, 4}, {2, 3})        # pada vedha between close stars
    lb, lg = SIGN_LORD[b["sign"]], SIGN_LORD[g["sign"]]
    rk = _maitri_dk(lb, lg)
    gb, gg = GANA[b["nak"]], GANA[g["nak"]]
    gana = GANA_PTS[(gb, gg)]
    if gana < 3 and rk == 5: gana = 3                                     # rescued when the sign lords are at one
    k = (b["sign"] - g["sign"]) % 12 + 1
    rashi = 7 if k == 1 or k >= 7 else 3.5 if k == 6 else 0
    yb, yg = YONI[b["nak"]], YONI[g["nak"]]
    yoni = 4 if yb == yg else 0 if {yb, yg} in YONI_ENEMY else 2
    vash = 2 if g["sign"] in VASHYA_SIGNS[b["sign"]] or b["sign"] in VASHYA_SIGNS[g["sign"]] else 0
    rb, rg = RAJJU[b["nak"] % 9], RAJJU[g["nak"] % 9]
    rajju = 0 if rb == rg else 8
    vedha = 0 if {b["nak"], g["nak"]} in VEDHA else 2
    if half:
        rajju, vedha = 4, (1 if vedha else 0)
    pts = [3 if n in DHINAM_GOOD else 0, gana, 2 if n in MAHENDRAM_GOOD else 0, 2 if n >= STREE_FROM else 0,
           yoni, rashi, rk, vash, rajju, vedha]
    sb, sg = GENDER[b["nak"]], GENDER[g["nak"]]
    gender = 1 if (sb, sg) == ("M", "F") else 0 if (sb, sg) == ("F", "M") else .5
    vb, vg = VARNA_BY_ELEMENT[b["sign"] % 4], VARNA_BY_ELEMENT[g["sign"] % 4]
    # Caste counts in the total as shown (Arcchit, 15 Dec 2026). PL 9 shows 1 for a Vaishya boy with a Shudra
    # girl but leaves it out of its own total, so for those couples our total is 1 above PL's printed one.
    others = [gender, 0 if _gothram_block(b["sign"]) == _gothram_block(g["sign"]) else 1,
              1 if VARNA_RANK[vb] >= VARNA_RANK[vg] else 0]
    rows = [{"koota": kk, "max": m, "points": p} for (kk, m), p in zip(DASHKOOTAS, pts)]
    rows += [{"koota": kk, "max": 1, "points": p} for kk, p in zip(("Gender", "Gothram", "Caste"), others)]
    return {"kootas": rows, "total": sum(pts) + sum(others), "out_of": 44,
            "rajju": [rb, rg], "count": n}
