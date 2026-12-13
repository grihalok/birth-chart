"""Yogas of the weekday, Tithi and Nakshatra, and the portions of a day kept clear, from Muhurta Chintamani
(Daivajna Rama, Shubhashubha Prakarana; Arcchit's copy, Hindi tika by Pt. Ramratna Awasthi) (12 Dec 2026).

classical_yogas(d) takes the day dict built by daily.daily() and returns, for the Vedic day (sunrise to the
next sunrise), each yoga with its start and end, kind ("good", "bad" or "clear"), the verse and, for a bad one,
the good yoga that cancels it at the same time (MC 1.42).
"""
from datetime import datetime, timedelta

# weekday index is Python's (Monday 0 ... Sunday 6); tithi n15 = 1..15 in the paksha (Amavasya 15)
GROUP_OF = {1: "Nanda", 6: "Nanda", 11: "Nanda", 2: "Bhadra", 7: "Bhadra", 12: "Bhadra", 3: "Jaya", 8: "Jaya", 13: "Jaya",
            4: "Rikta", 9: "Rikta", 14: "Rikta", 5: "Purna", 10: "Purna", 15: "Purna"}
SIDDHA = {4: "Nanda", 2: "Bhadra", 1: "Jaya", 5: "Rikta", 3: "Purna"}                              # 1.4
MRITYU = {6: "Nanda", 0: "Bhadra", 1: "Nanda", 2: "Jaya", 3: "Rikta", 4: "Bhadra", 5: "Purna"}       # 1.5
DAGDHA_NAK = {6: "Bharani", 0: "Chitra", 1: "Uttara Ashadha", 2: "Dhanishta", 3: "Uttara Phalguni",
              4: "Jyeshtha", 5: "Revati"}                                                          # 1.5
KRAKACHA = {6: 12, 0: 11, 1: 10, 2: 9, 3: 8, 4: 7, 5: 6}                                          # 1.6
SAMVARTAKA = {2: 1, 6: 7}                                                                          # 1.6
DAGDHA_T = {6: 12, 0: 11, 1: 5, 2: 3, 3: 6, 4: 8, 5: 9}                                           # 1.8
VISHAKHYA = {6: 4, 0: 6, 1: 7, 2: 2, 3: 8, 4: 9, 5: 7}                                            # 1.8
HUTASHANA = {6: 12, 0: 6, 1: 7, 2: 8, 3: 9, 4: 10, 5: 11}                                         # 1.8
YAMAGHANTA = {6: "Magha", 0: "Vishakha", 1: "Ardra", 2: "Mula", 3: "Krittika", 4: "Rohini", 5: "Hasta"}   # 1.9
NINDYA = {12: {"Ashlesha"}, 1: {"Uttara Ashadha"}, 2: {"Anuradha"}, 5: {"Magha"},
          3: {"Uttara Phalguni", "Uttara Ashadha", "Uttara Bhadrapada"}, 11: {"Rohini"}, 13: {"Swati", "Chitra"},
          7: {"Hasta", "Mula"}, 9: {"Krittika"}, 8: {"Purva Bhadrapada"}, 6: {"Rohini"}}            # 1.11-13
PAKSHARANDHRA = {4: 8, 6: 9, 8: 14, 9: 25, 12: 10, 14: 5}                                        # 1.36, ghatis
YOGA_TYAJYA = {"Vishkumbha": 3, "Vishkambha": 3, "Vajra": 3, "Shula": 5, "Shoola": 5, "Ganda": 6, "Atiganda": 6,
               "Vyaghata": 9, "Parigha": "half", "Vyatipata": "all", "Vaidhriti": "all"}           # 1.34-35
# Anandadi Yogas (1.23-26; 14 Dec 2026): counted with Abhijit from the weekday's own nakshatra (1.25)
ANANDADI = ["Ananda", "Kaladanda", "Dhumra", "Dhata", "Saumya", "Dhvanksha", "Ketu", "Shrivatsa", "Vajra", "Mudgara",
            "Chhatra", "Mitra", "Manasa", "Padma", "Lumba", "Utpata", "Mrityu", "Kana", "Siddhi", "Shubha", "Amrita",
            "Musala", "Gada", "Matanga", "Raksha", "Chara", "Susthira", "Pravardhamana"]
ANANDADI_MEANING = ["Joy", "Rod of Time", "Smoke", "The Creator", "Gentle", "Crow", "Banner", "Mark of Fortune",
                    "Thunderbolt", "Hammer", "Parasol", "Friend", "Of the Mind", "Lotus", "Pendant", "Calamity", "Death",
                    "One-eyed", "Accomplishment", "Auspicious", "Nectar", "Pestle", "Mace", "Elephant", "Demon",
                    "Moving", "Steady", "Ever Growing"]
ANANDADI_START = {6: 0, 0: 4, 1: 8, 2: 12, 3: 16, 4: 20, 5: 24}     # in the 28 count: Sun Ashwini, Mon Mrigashira ... Sat Shatabhisha
ANANDADI_WHOLE = {"Kaladanda", "Utpata", "Mrityu", "Raksha"}       # 1.26: kept clear entire
ANANDADI_GHATIS = {"Dhvanksha": 5, "Vajra": 5, "Mudgara": 5, "Padma": 4, "Lumba": 4, "Gada": 7, "Dhumra": 1,
                   "Kana": 2, "Musala": 2}                          # 1.26: opening ghatis kept clear
TITHIS = ["Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami", "Navami",
          "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi"]

ABOUT = {
    "Siddha Yoga": ("1.4", "The weekday and the tithi's group are in accord: work begun is fulfilled."),
    "Mrityu Yoga": ("1.5", "A weekday and tithi pairing the texts call deadly for new work. Keep auspicious beginnings out of it."),
    "Dagdha Nakshatra": ("1.5", "The weekday burns this nakshatra for auspicious work."),
    "Krakacha Yoga": ("1.6", "The saw: among the worst weekday and tithi pairings for any auspicious work."),
    "Samvartaka Yoga": ("1.6", "A weekday and tithi pairing set aside for auspicious work."),
    "Dagdha Yoga": ("1.8", "The burnt pairing of weekday and tithi: auspicious work is avoided."),
    "Vishakhya Yoga": ("1.8", "The poisoned pairing of weekday and tithi: auspicious work is avoided."),
    "Hutashana Yoga": ("1.8", "The fire pairing of weekday and tithi: auspicious work is avoided."),
    "Yamaghanta Yoga": ("1.9", "A weekday and nakshatra pairing avoided for auspicious work, and above all for travel."),
    "Nindya Yoga": ("1.11-13", "A tithi and nakshatra pairing the texts call blameworthy for auspicious work."),
}


ANANDADI_ABOUT = {
    "Kaladanda": "The rod of Time: one of the four Anandadi Yogas kept clear of auspicious work entire.",
    "Utpata": "Calamity: one of the four Anandadi Yogas kept clear of auspicious work entire.",
    "Mrityu": "Death: one of the four Anandadi Yogas kept clear of auspicious work entire.",
    "Raksha": "The demon: one of the four Anandadi Yogas kept clear of auspicious work entire.",
    "Amrita": "Nectar: one of the most auspicious of the 28 Anandadi Yogas, good for any undertaking.",
    "Siddhi": "Accomplishment: work begun in it is fulfilled.",
    "Ananda": "Joy: the first and one of the happiest of the 28 Anandadi Yogas.",
}


def _T(s):
    return datetime.strptime(s, "%Y-%m-%dT%H:%M")


def _iso(t):
    return t.strftime("%Y-%m-%dT%H:%M")


def _n15(name):
    nm = name.split(" ", 1)[1]
    if nm in ("Amavasya", "Purnima"):
        return 15
    return TITHIS.index(nm) + 1


def classical_yogas(d):
    sr, nsr = _T(d["sunrise"]), _T(d["next_sunrise"])
    wd = sr.weekday()
    clip = lambda a, b: (max(a, sr), min(b, nsr))
    good_spans = [(_T(y["start"]), _T(y["end"]), y["name"]) for y in d.get("special_yogas", []) if y["kind"] == "good"]
    found = []

    def add(name, kind, a, b, why, rec=()):
        a, b = clip(a, b)
        if b - a < timedelta(minutes=1):
            return
        for f in found:                                    # join touching pieces of the same yoga
            if f["name"] == name and abs((a - f["_b"]).total_seconds()) < 60:
                f["_b"] = b; return
        found.append({"name": name, "kind": kind, "_a": a, "_b": b, "why": why, "rec": rec})

    sidd_spans = []
    for t in d["tithi"]:
        a, b = _T(t["start"]), _T(t["end"]); n = _n15(t["name"]); g = GROUP_OF[n]
        short = t["name"].replace("Shukla ", "").replace("Krishna ", "")
        if SIDDHA.get(wd) == g:
            add("Siddha Yoga", "good", a, b, f"{d['vara']} with {short}, a {g} tithi", ("vara_tithi", d["vara"], short, g))
            sidd_spans.append((max(a, sr), min(b, nsr), "Siddha Yoga"))
        for nm, tab in (("Krakacha Yoga", KRAKACHA), ("Samvartaka Yoga", SAMVARTAKA), ("Dagdha Yoga", DAGDHA_T),
                        ("Vishakhya Yoga", VISHAKHYA), ("Hutashana Yoga", HUTASHANA)):
            if tab.get(wd) == n:
                add(nm, "bad", a, b, f"{d['vara']} with {short}", ("vara_tithi", d["vara"], short, ""))
        if MRITYU.get(wd) == g:
            add("Mrityu Yoga", "bad", a, b, f"{d['vara']} with {short}, a {g} tithi", ("vara_tithi", d["vara"], short, g))
        for k in d["nakshatra"]:
            c, e = _T(k["start"]), _T(k["end"])
            lo, hi = max(a, c), min(b, e)
            if lo < hi and k["name"] in NINDYA.get(n, ()):
                add("Nindya Yoga", "bad", lo, hi, f"{short} with {k['name']}", ("pair", short, k["name"]))
        if n in PAKSHARANDHRA:
            add(f"{short}, opening ghatis", "clear", a, a + timedelta(minutes=24 * PAKSHARANDHRA[n]),
                f"Paksharandhra tithi: its first {PAKSHARANDHRA[n]} ghatis are kept clear, the rest is fine", ("randhra", PAKSHARANDHRA[n]))
    for k in d["nakshatra"]:
        a, b = _T(k["start"]), _T(k["end"])
        if DAGDHA_NAK.get(wd) == k["name"]:
            add("Dagdha Nakshatra", "bad", a, b, f"{d['vara']} with {k['name']}", ("pair", d["vara"], k["name"]))
        if YAMAGHANTA.get(wd) == k["name"]:
            add("Yamaghanta Yoga", "bad", a, b, f"{d['vara']} with {k['name']}", ("pair", d["vara"], k["name"]))
    for y in d["yoga"]:
        g = YOGA_TYAJYA.get(y["name"]); a, b = _T(y["start"]), _T(y["end"])
        if not g:
            continue
        if g == "all":
            add(f"{y['name']} Yoga", "clear", a, b, "The whole yoga is kept clear of auspicious work; after midday the texts allow it", ("all",))
        elif g == "half":
            add(f"{y['name']} Yoga, first half", "clear", a, a + (b - a) / 2, "Its first half is kept clear", ("half",))
        else:
            add(f"{y['name']} Yoga, opening ghatis", "clear", a, a + timedelta(minutes=24 * g),
                f"Its first {g} ghatis are kept clear", ("ghatis", g))
    # Anandadi Yogas (1.23-26): the yoga of the weekday with the Moon's nakshatra, Abhijit counted
    for k in d.get("nakshatra28", []):
        a, b = _T(k["start"]), _T(k["end"])
        i = (k["n28"] - ANANDADI_START[wd]) % 28
        nm = ANANDADI[i]
        label = f"{nm} Yoga (Anandadi)" if nm in ("Vajra", "Mrityu") else f"{nm} Yoga"
        why = f"{d['vara']} with {k['nakshatra']}: Anandadi Yoga {i + 1} of 28, \u201c{ANANDADI_MEANING[i]}\u201d"
        rec = ("anandadi", d["vara"], k["nakshatra"], i)
        if nm in ANANDADI_WHOLE:
            add(label, "bad", a, b, why, rec)
        elif nm in ANANDADI_GHATIS:
            g = ANANDADI_GHATIS[nm]; a0 = max(a, sr)
            add(f"{label}, opening ghatis", "clear", a0, a0 + timedelta(minutes=24 * g),
                f"{why}. Its first {g} ghati{'s' if g > 1 else ''} are kept clear, the rest is fine", ("anandadi_g", d["vara"], k["nakshatra"], i, g))
        else:
            add(label, "good", a, b, why, rec)
    # a good yoga at the same time cancels a bad one (1.42)
    goods = good_spans + sidd_spans
    out = []
    for f in sorted(found, key=lambda f: f["_a"]):
        x = {"name": f["name"], "kind": f["kind"], "start": _iso(f["_a"]), "end": _iso(f["_b"]), "why": f["why"]}
        if f["rec"] and f["rec"][0] in ("anandadi", "anandadi_g"):
            i = f["rec"][3]
            x["family"], x["number"], x["meaning"] = "Anandadi", i + 1, ANANDADI_MEANING[i]
            x["verse"] = "1.23-26"
            x["about"] = ANANDADI_ABOUT.get(ANANDADI[i], f"One of the 28 Anandadi Yogas of weekday and nakshatra; it gives results that match its name, \u201c{ANANDADI_MEANING[i]}\u201d.")
            try:
                import highlight_hi as H
                x["about_hi"] = f"वार और नक्षत्र के 28 आनन्दादि योगों में से एक; यह अपने नाम \u201c{H.ANANDADI_MEANING_HI[i]}\u201d के अनुरूप फल देता है।"
            except Exception:
                pass
        if f["name"] in ABOUT:
            x["verse"], x["about"] = ABOUT[f["name"]]
        try:
            import highlight_hi as H
            x["name_hi"], x["why_hi"] = H.cy_name(f["name"]), H.cy_why(f["rec"])
            if f["name"] in H.ABOUT: x["about_hi"] = H.ABOUT[f["name"]]
        except Exception:
            pass
        if f["kind"] == "bad":
            by = sorted({g[2] for g in goods if g[0] < f["_b"] and f["_a"] < g[1]})
            if by:
                x["cancelled_by"] = by
                try: x["cancelled_by_hi"] = [H.name(n) for n in by]
                except Exception: pass
        out.append(x)
    return out


# the strength of a tithi within its paksha (1.4): Shukla 1-5 low, 6-10 middle, 11-15 high; Krishna the reverse
def paksha_strength(name):
    n = _n15(name)
    k = name.startswith("Krishna") or "Amavasya" in name
    band = 0 if n <= 5 else 1 if n <= 10 else 2
    if k:
        band = 2 - band
    return ["low", "middle", "high"][band]
