"""The Day's Line (Arcchit, 16 Dec 2026): one sentence on the day, in the pattern approved for the morning X posts,
"Today is [Vara lord]'s day and [Tithi]'s [quality]: [three short actions]." followed by the fixed punchline
"Time has a quality. Choose your moment."

The three actions follow the Day's Highlight card: the Tithi's own theme, the strong part of the day,
and any time to hold off on new starts. Times are those of the place asked for.
DRAFT for the mock-up; not wired into the API yet.
"""
from datetime import datetime

PUNCHLINE = "Time has a quality. Choose your moment."
LORD = {"Sunday": "the Sun", "Monday": "the Moon", "Tuesday": "Mars", "Wednesday": "Mercury",
        "Thursday": "Jupiter", "Friday": "Venus", "Saturday": "Saturn"}
# Tithi: (quality word, its own action), from the rules doc's lived themes
TITHI = {
    "Pratipada": ("fresh start", "start small"),
    "Dwitiya": ("steadiness", "sow something for later"),
    "Tritiya": ("grace", "mend a bond at home"),
    "Chaturthi": ("clearing", "clear what stands in your way"),
    "Panchami": ("ease", "study or spend time with those you love"),
    "Shashthi": ("strength", "ask a senior for support"),
    "Saptami": ("discipline", "keep to your routine"),
    "Ashtami": ("stillness", "turn inward"),
    "Navami": ("courage", "tackle what stands in your way"),
    "Dashami": ("duty", "finish what you owe"),
    "Ekadashi": ("lightness", "eat simply"),
    "Dwadashi": ("generosity", "trade fairly"),
    "Trayodashi": ("warmth", "show affection"),
    "Chaturdashi": ("intensity", "measure your words"),
    "Purnima": ("fullness", "keep time for prayer"),
    "Amavasya": ("quiet", "remember your ancestors"),
}


def _t(s):
    return datetime.strptime(s, "%Y-%m-%dT%H:%M").strftime("%-I:%M %p").lower()


def _tithi(name):
    for k in TITHI:
        if k in name:
            return k
    return "Pratipada"


def day_line(d, h):
    """d: the Panchang day (daily.daily), h: its Day's Highlight (highlight.highlight).
    One message in place of the card's body (Arcchit, 16 Dec 2026): the day's opening line, then the rest of the
    card's body (any good yoga, then what to hold back and when), then the gold punchline."""
    tn = _tithi(d["tithi"][0]["name"])
    q, own = TITHI[tn]
    lord = LORD[h["weekday"]]
    head = h["headline"].lower()
    body = h["body"]
    b1, rest = (body.split(". ", 1) + [""])[:2]
    its = ""
    for lead in ("Good for ", "Still fine for ", "Keep to ", "It also suits "):
        if b1.startswith(lead):
            xs = [x.strip() for x in b1[len(lead):].rstrip(".").replace("anything meant to last", "lasting work").replace(" and ", ", ").split(", ") if x.strip()]
            keep = [x for x in xs if x.split()[0][:5].lower() not in own.lower()] or xs    # no echo of the Tithi's own action
            its = keep[0] if len(keep) == 1 else ", ".join(keep[:-1]) + " and " + keep[-1]
    if head.startswith(("a strong", "a good")):
        part = head.split()[-1]
        mid = f"use the {part} for {its}" if its else f"use the {part} well"
    elif its:
        mid = f"make room for {its}"
    else:
        mid = "go gently"
    first = f"Today is {lord}'s day and {tn}'s {q}: {own} and {mid}."
    msg = " ".join(x for x in (first, rest.strip()) if x)
    return {"line": msg, "punchline": PUNCHLINE}
