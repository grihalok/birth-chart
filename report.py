"""Griha Lok birth chart report (PDF), website edition.

Adapted from the Griha Lok client report (report.py in the Birth Chart Calculator
project). Same design: white cover with the gold logo, Cinzel headings,
Inter text, Libre Caslon Text headings (the fonts of grihalok.com), brass rules. The hand-written parts of a client report
(the reading, guidance and signature) are left out here; the last page points
to a consultation instead.

    from report import build_pdf
    pdf_bytes = build_pdf(chart_json, place="New Delhi, India", logo_png=bytes_or_None)
"""
import os, base64, html, re
from datetime import datetime, date

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, "report_fonts")
LOGO_FALLBACK = os.path.join(HERE, "report_fonts", "griha-lok-logo.png")

SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra",
         "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"]
SANSKRIT = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya", "Tula",
            "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena"]
DEVANAGARI = ["मेष", "वृषभ", "मिथुन", "कर्क", "सिंह", "कन्या", "तुला",
              "वृश्चिक", "धनु", "मकर", "कुम्भ", "मीन"]
SIGN_LORDS = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus",
              "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"]
ABBR = {"Ascendant": "As", "Sun": "Su", "Moon": "Mo", "Mars": "Ma", "Mercury": "Me",
        "Jupiter": "Ju", "Venus": "Ve", "Saturn": "Sa", "Rahu": "Ra", "Ketu": "Ke"}
HINDI = {"Sun": "Surya", "Moon": "Chandra", "Mars": "Mangal", "Mercury": "Budh",
         "Jupiter": "Guru", "Venus": "Shukra", "Saturn": "Shani", "Rahu": "Rahu",
         "Ketu": "Ketu", "Ascendant": "Lagna"}
P7 = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"]
HOUSE_THEMES = ["Self, body, temperament", "Wealth, family, speech",
                "Courage, siblings, effort", "Home, mother, inner peace",
                "Children, intellect, merit", "Health, service, obstacles",
                "Marriage, partnerships", "Longevity, transformation",
                "Fortune, dharma, teachers", "Career, status, action",
                "Gains, friends, aspirations", "Expenses, retreat, liberation"]
KARAKA_MEANING = {
    "Atmakaraka": "the soul's central lesson in this life",
    "Amatyakaraka": "career, counsel and the work one is drawn to",
    "Bhratrikaraka": "siblings, courage and one's guides",
    "Matrikaraka": "the mother, home and emotional grounding",
    "Putrakaraka": "children, creativity and disciples",
    "Gnatikaraka": "rivals, disputes and the challenges that build strength",
    "Darakaraka": "the spouse and close partnerships"}


# ------------------------------------------------------------------ helpers
def esc(s): return html.escape(str(s))


def font_face(family, path, weight, style="normal"):
    with open(os.path.join(FONTS, path), "rb") as f:
        b = base64.b64encode(f.read()).decode()
    return (f"@font-face{{font-family:'{family}';font-weight:{weight};font-style:{style};"
            f"src:url(data:font/woff2;base64,{b}) format('woff2');}}")


_FONTS_CSS = None
def fonts_css():
    global _FONTS_CSS
    if _FONTS_CSS is None:
        out = [font_face("Cinzel", f"cinzel-latin-{w}-normal.woff2", w) for w in (400, 600, 700)]
        # the fonts of grihalok.com (16 Dec 2026): Inter for text, Libre Caslon Text for headings and the charts
        for sub in ("latin", "latin-ext"):
            for w in ((400, 500, 600, 700) if sub == "latin" else (400, 600)):
                out.append(font_face("Inter", f"inter-{sub}-{w}-normal.woff2", w))
            for w, st in (("400", "normal"), ("700", "normal")) + ((("400", "italic"),) if sub == "latin" else ()):
                out.append(font_face("Libre Caslon Text", f"libre-caslon-text-{sub}-{w}-{st}.woff2", w, st))
        out += [font_face("Noto Serif Devanagari", f"noto-serif-devanagari-devanagari-{w}-normal.woff2", w) for w in (400, 600)]
        _FONTS_CSS = "\n".join(out)
    return _FONTS_CSS


def nice_date(s): return datetime.strptime(s, "%Y-%m-%d").strftime("%-d %B %Y")
def short_date(s): return datetime.strptime(s[:10], "%Y-%m-%d").strftime("%-d %b %Y")
def nice_time(s): return datetime.strptime(s[:5], "%H:%M").strftime("%-I:%M %p").lower()
def t12(s):
    """ "19:04", "19:04:12" or "2026-12-06T19:04" -> "7:04 pm" / "7:04:12 pm" (12-hour clock, 6 Dec 2026)"""
    m = re.search(r"(?:T| |^)(\d{1,2}):(\d{2})(?::(\d{2}))?", str(s or ""))
    if not m: return s
    h = int(m[1]); return f"{h % 12 or 12}:{m[2]}{':' + m[3] if m[3] else ''} {'am' if h < 12 else 'pm'}"


def dm(x, pos, neg):
    h = pos if x >= 0 else neg
    x = abs(x); d = int(x); m = round((x - d) * 60)
    if m == 60: d, m = d + 1, 0
    return f"{d}°{m:02d}' {h}"


def deg_short(s): return s.split("'")[0] + "'"     # 14°18'00" -> 14°18'


# ------------------------------------------------------------------ chart drawing
VSIZE = 176

# North Indian chart: house 1 is the top diamond, houses run anticlockwise.
HC = {1: (150, 78), 2: (75, 32), 3: (27, 75), 4: (78, 150), 5: (27, 225), 6: (75, 268),
      7: (150, 222), 8: (225, 268), 9: (273, 225), 10: (222, 150), 11: (273, 75), 12: (225, 32)}
NUM = {1: (150, 136), 2: (75, 58), 3: (61, 79), 4: (136, 154), 5: (61, 229), 6: (75, 252),
       7: (150, 172), 8: (225, 252), 9: (239, 229), 10: (164, 154), 11: (239, 79), 12: (225, 58)}


def chart_svg(vc, size=300, big=True):
    lag = SIGNS.index(vc["lagna"])
    occ = {h: [] for h in range(1, 13)}
    for body, p in vc["positions"].items():
        if body == "Ascendant": continue
        occ[p["house"]].append(ABBR[body] + ("*" if p.get("retro") else ""))
    occ[1] = ["Asc"] + occ[1]
    return draw_chart(lag, occ, size, big)


def sign_chart(lag, by_sign, size=300, big=True, asc_label=True):
    occ = {h: list(by_sign.get((lag + h - 1) % 12, [])) for h in range(1, 13)}
    if asc_label: occ[1] = ["Asc"] + occ[1]
    return draw_chart(lag, occ, size, big)


def draw_chart(lag, occ, size, big):
    fs = 16 if big else 18
    lines = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 308 308" width="{size}" height="{size}">',
             '<rect x="0" y="0" width="300" height="300" fill="#FBF7EE" stroke="#2F3B55" stroke-width="2"/>',
             '<path d="M0 0 L300 300 M300 0 L0 300 M150 0 L300 150 L150 300 L0 150 Z" '
             'fill="none" stroke="#B08D57" stroke-width="1.3"/>']
    for h in range(1, 13):
        sx, sy = NUM[h]
        lines.append(f'<text x="{sx}" y="{sy}" font-family="Cinzel" font-weight="600" font-size="12.5" '
                     f'fill="#8A6A33" text-anchor="middle">{(lag + h - 1) % 12 + 1}</text>')
        bodies = occ[h]
        per = 2 if h in (2, 3, 5, 6, 8, 9, 11, 12) else 3
        rows = [bodies[i:i + per] for i in range(0, len(bodies), per)]
        cx, cy = HC[h]
        y0 = cy - (len(rows) - 1) * fs * 0.55
        for i, r in enumerate(rows):
            lines.append(f'<text x="{cx}" y="{y0 + i * fs * 1.1 + 5:.1f}" font-family="Libre Caslon Text" '
                         f'font-weight="600" font-size="{fs}" fill="#141B2E" text-anchor="middle">'
                         f'{" ".join(r)}</text>')
    lines.append("</svg>")
    return "".join(lines)


# ------------------------------------------------------------------ Rashi chart (D1) in full, as on the website:
# each graha with its degree and nakshatra, Lagna (As) and Bhrigu Bindu (BB), in degree order within a house,
# fitted inside a safe box for every house so a crowded house never spills over.
NAK_AB = {"Ashwini": "Ash", "Bharani": "Bha", "Krittika": "Kri", "Rohini": "Roh", "Mrigashira": "Mri", "Ardra": "Ard",
          "Punarvasu": "Pun", "Pushya": "Pus", "Ashlesha": "Asl", "Magha": "Mag", "Purva Phalguni": "PPh",
          "Uttara Phalguni": "UPh", "Hasta": "Has", "Chitra": "Chi", "Swati": "Swa", "Vishakha": "Vis", "Anuradha": "Anu",
          "Jyeshtha": "Jye", "Mula": "Mul", "Purva Ashadha": "PSh", "Uttara Ashadha": "USh", "Shravana": "Shr",
          "Dhanishta": "Dha", "Shatabhisha": "Sha", "Purva Bhadrapada": "PBh", "Uttara Bhadrapada": "UBh", "Revati": "Rev"}
PCOL = {"Sun": "#c2410c", "Moon": "#3f6ea8", "Mars": "#b91c1c", "Mercury": "#15803d", "Jupiter": "#a16207",
        "Venus": "#be185d", "Saturn": "#1e3a8a", "Rahu": "#4b5563", "Ketu": "#7c4a1e", "Lagna": "#a97c2f", "BB": "#111111"}
R_POLY = {1: "200,0 300,100 200,200 100,100", 2: "0,0 200,0 100,100", 3: "0,0 100,100 0,200", 4: "0,200 100,100 200,200 100,300",
          5: "0,200 100,300 0,400", 6: "0,400 100,300 200,400", 7: "200,400 100,300 200,200 300,300", 8: "200,400 300,300 400,400",
          9: "400,400 300,300 400,200", 10: "400,200 300,300 200,200 300,100", 11: "400,200 300,100 400,0", 12: "400,0 300,100 200,0"}
R_NUM = {1: (200, 182), 2: (100, 86), 3: (84, 104), 4: (182, 204), 5: (84, 304), 6: (100, 324), 7: (200, 226), 8: (300, 324),
         9: (316, 304), 10: (218, 204), 11: (316, 104), 12: (300, 86)}
R_BOX = {1: (135, 22, 265, 144), 2: (30, 6, 170, 68), 3: (4, 42, 78, 158), 4: (35, 132, 165, 258), 5: (4, 242, 78, 358),
         6: (30, 332, 170, 394), 7: (135, 232, 265, 356), 8: (230, 332, 370, 394), 9: (322, 242, 396, 358), 10: (235, 132, 365, 258),
         11: (322, 42, 396, 158), 12: (230, 6, 370, 68)}
R_AB = dict(ABBR, Lagna="As", BB="BB")


def _degnum(d):
    import re
    m = re.match(r"(\d+)°(\d+)'(\d+)?", str(d or ""))
    return int(m[1]) + int(m[2]) / 60 + int(m[3] or 0) / 3600 if m else 0


# ------------------------------------------------------------------ Jaimini marks on the Rashi chart, as on the website:
# each graha's chara karaka (7-karaka scheme) raised beside it, and the twelve Arudha padas in their houses
# (AL = A1 and UL = A12 as filled tags, the others in grey), in a band by the outer edge of each house.
KAR_AB = {"Atmakaraka": "AK", "Amatyakaraka": "AmK", "Bhratrikaraka": "BK", "Matrikaraka": "MK",
          "Putrakaraka": "PK", "Gnatikaraka": "GK", "Darakaraka": "DK"}


def jai_marks(chart):
    kar = {p: KAR_AB[k] for k, p in (chart.get("chara_karakas") or {}).items() if k in KAR_AB}
    pads = {s: [] for s in range(12)}
    ap = (chart.get("special_points") or {}).get("arudha_padas") or {}
    for n in sorted(int(k[1:]) for k in ap):
        t = "AL" if n == 1 else "UL" if n == 12 else f"A{n}"
        key = n in (1, 12)
        pads[SIGNS.index(ap[f"A{n}"])].append({"t": t, "key": key, "ul": n == 12, "w": 23 if key else len(t) * 6.8 + 1})
    for a in pads.values():
        a.sort(key=lambda x: x["key"])            # the grey padas first, AL and UL last
    return kar, pads


R_PAD = {1: ("row", 200, 33), 2: ("row", 100, 11), 12: ("row", 300, 11), 6: ("row", 100, 389), 8: ("row", 300, 389),
         7: ("row", 200, 368), 4: ("rowS", 8, 200), 10: ("rowE", 392, 200), 3: ("colS", 5, 40), 5: ("colS", 5, 360),
         9: ("colE", 395, 360), 11: ("colE", 395, 40)}


# approximate advance widths of Cinzel Bold at 9 pt, chart units
_CINZEL9 = {"A": 6.9, "m": 6.6, "K": 6.6, "B": 5.6, "M": 8.2, "P": 5.4, "G": 6.9, "D": 7.0}


def kar_w(s): return sum(_CINZEL9.get(ch, 6.5) for ch in s) if s else 0


def _pad_w(t): return sum(p["w"] for p in t) + 4 * (len(t) - 1)


def _pad_at(h, w):
    if h == 1: return ("row", 200, max(33, 14 + w / 2))     # the diamonds narrow to a point at the chart's edge
    if h == 7: return ("row", 200, min(368, 386 - w / 2))
    return R_PAD[h]


def pad_box(t, h, box):
    """The house's label box with room taken out for its pada band."""
    if not t: return box
    x0, y0, x1, y1 = box
    w = _pad_w(t)
    k, _, y = _pad_at(h, w)
    if k == "row":
        tri = h not in (1, 7)
        n, gap = (30, 6) if tri else (0, 10)
        return (x0 + n, max(y0, y + gap), x1 - n, y1) if y < 200 else (x0 + n, y0, x1 - n, min(y1, y - gap))
    if k == "rowS": return (max(x0, 14 + w), y0, x1, y1)
    if k == "rowE": return (x0, y0, min(x1, 386 - w), y1)
    span = 17 * len(t)
    return (x0, max(y0, y + span), x1, y1) if y < 200 else (x0, y0, x1, min(y1, y - span))


def pad_tags(t, h):
    if not t: return ""
    def tag(p, x, y):
        if p["key"]:
            return (f'<rect x="{x:.1f}" y="{y - 7.5:.1f}" width="{p["w"]}" height="15" rx="7.5" fill="{"#1F2940" if p["ul"] else "#A97C2F"}"/>'
                    f'<text x="{x + p["w"] / 2:.1f}" y="{y + .5:.1f}" font-family="Cinzel" font-weight="700" font-size="10" fill="#FFFFFF" '
                    f'text-anchor="middle" dominant-baseline="middle">{p["t"]}</text>')
        return (f'<text x="{x:.1f}" y="{y + .5:.1f}" font-family="Cinzel" font-weight="600" font-size="9.5" fill="#857B6C" '
                f'dominant-baseline="middle">{p["t"]}</text>')
    w = _pad_w(t)
    k, x, y = _pad_at(h, w)
    if k.startswith("row"):
        cx = x if k == "rowS" else x - w if k == "rowE" else x - w / 2
        out = []
        for p in t:
            out.append(tag(p, cx, y)); cx += p["w"] + 4
        return "".join(out)
    step = 17 if y < 200 else -17
    out, yy = [], y
    for p in (t if step > 0 else t[::-1]):
        out.append(tag(p, x - p["w"] if k == "colE" else x, yy)); yy += step
    return "".join(out)


def rashi_svg(chart, size=380):
    lag = SIGNS.index(next(p for p in chart["positions"] if p["body"] == "Ascendant")["sign"])
    bodies = [{"b": "Lagna" if p["body"] == "Ascendant" else p["body"], "sign": SIGNS.index(p["sign"]), "deg": p["degree"],
               "retro": p.get("retrograde") and p["body"] != "Ascendant", "nk": NAK_AB.get(p.get("nakshatra"), "")}
              for p in chart["positions"]]
    bb = (chart.get("special_points") or {}).get("bhrigu_bindu") or {}
    if bb.get("position"):
        sg, dg = bb["position"].split(" ", 1)
        bodies.append({"b": "BB", "sign": SIGNS.index(sg), "deg": dg, "retro": False, "nk": NAK_AB.get(bb.get("nakshatra"), "")})
    bodies.sort(key=lambda x: _degnum(x["deg"]))
    by_sign = {s: [x for x in bodies if x["sign"] == s] for s in range(12)}
    kar, pads = jai_marks(chart)
    kof = lambda x: kar.get(x["b"], "")

    def label(x):
        c = PCOL.get(x["b"], "#141B2E")
        t = f'<tspan fill="{c}" font-weight="700" font-size="21">{R_AB[x["b"]]}</tspan>'
        if x["retro"]:
            t += f'<tspan fill="{c}" font-weight="700" font-size="12" dy="-8">R</tspan><tspan dy="8"> </tspan>'
        dg = 2
        if kof(x):                                # chara karaka, raised beside the graha and set above its degree,
            t += (f'<tspan fill="#8A6223" font-family="Cinzel" font-weight="700" font-size="9" dx="2" dy="-10">'   # so it takes
                  f'{kof(x)}</tspan>')                                                                           # no extra width
            dg = f'{2 - kar_w(kof(x)):.1f}" dy="10'
        t += f'<tspan fill="#5A5F6C" font-weight="600" font-size="14.5" dx="{dg}">{x["deg"].split("°")[0]}°</tspan>'
        if x["nk"]:
            t += f'<tspan fill="#2A2A33" font-weight="600" font-size="14" dx="3">{x["nk"]}</tspan>'
        return t

    def est_w(x): return 28 + (8 if x["retro"] else 0) + max(0, kar_w(kof(x)) - 20) + 24 + (30 if x["nk"] else 0)   # PDF fonts run a little wider than the web

    # top and bottom triangles (houses 2, 12 and 6, 8) narrow away from the chart edge: rows sit against the
    # wide edge, and each row must fit the width of the triangle at its own height
    TRI = {2: ("top", 100), 12: ("top", 300), 6: ("bottom", 100), 8: ("bottom", 300)}

    def room(h, y_top, y_bot, box):
        if h not in TRI: return box[2] - box[0]
        kind, _ = TRI[h]
        return (200 - 2 * y_bot) - 10 if kind == "top" else 2 * (y_top - 300) - 10

    def place(h, box, arr):
        if not arr: return ""
        x0, y0, x1, y1 = box
        cx = TRI[h][1] if h in TRI else (x0 + x1) / 2
        kind = TRI[h][0] if h in TRI else "mid"
        ay = y0 if kind == "top" else y1 if kind == "bottom" else (y0 + y1) / 2
        n_all = len(arr)
        def comps(n, parts):                      # ways to split n grahas into rows, at most `parts` rows
            if parts == 1: yield (n,); return
            yield (n,)
            for first in range(1, n):
                for rest in comps(n - first, parts - 1): yield (first,) + rest
        if kind == "mid":
            splits = {tuple([p] * (n_all // p) + ([n_all % p] if n_all % p else [])) for p in (1, 2, 3)}
        else:                                     # wide edge first: never more grahas in a row nearer the point
            splits = {c for c in comps(n_all, 4) if max(c) <= 4 and all(c[i] >= c[i + 1] for i in range(len(c) - 1))}
            if kind == "bottom": splits = {c[::-1] for c in splits}
        best = None
        for c in sorted(splits, key=len):
            lines, i0 = [], 0
            for m in c: lines.append(arr[i0:i0 + m]); i0 += m
            n, ws = len(lines), [sum(est_w(z) for z in l) + 5 * (len(l) - 1) for l in lines]
            base = (lambda i, n=n: y0 + 12.5 + 25 * i) if kind == "top" else \
                   (lambda i, n=n: y1 - 6 - n * 25 + 12.5 + 25 * i) if kind == "bottom" else \
                   (lambda i, n=n: ay - n * 25 / 2 + 12.5 + 25 * i)
            k = min(1, (y1 - y0) / (n * 25))
            if kind == "mid": k = min(k, (x1 - x0) / max(ws))
            while k > 0.3:
                ok = all(ws[i] * k <= room(h, ay + (base(i) - 11 - ay) * k, ay + (base(i) + 11 - ay) * k, box) for i in range(n))
                if ok: break
                k *= 0.97
            if best is None or k > best[0] + 0.01: best = (k, lines, base)
        k, lines, base = best
        out = "".join(f'<text x="{cx}" y="{base(i):.1f}" font-family="Libre Caslon Text" text-anchor="middle" '
                      f'dominant-baseline="middle">{" ".join(label(z) for z in l)}</text>' for i, l in enumerate(lines))
        return out if k >= 0.999 else f'<g transform="translate({cx} {ay}) scale({k:.3f}) translate({-cx} {-ay})">{out}</g>'

    g = ['<rect x="0" y="0" width="400" height="400" fill="#FBF7EE" stroke="#2F3B55" stroke-width="2"/>']
    for h in range(1, 13):
        g.append(f'<polygon points="{R_POLY[h]}" fill="{"#F3E6C8" if h == 1 else "none"}" stroke="#B08D57" stroke-width="1.3"/>')
    for h in range(1, 13):
        sx, sy = R_NUM[h]
        g.append(f'<text x="{sx}" y="{sy}" font-family="Cinzel" font-weight="600" font-size="12.5" fill="#8A6A33" '
                 f'text-anchor="middle" dominant-baseline="middle">{(lag + h - 1) % 12 + 1}</text>')
    for h in range(1, 13):
        s = (lag + h - 1) % 12
        g.append(place(h, pad_box(pads[s], h, R_BOX[h]), by_sign[s]))
    for h in range(1, 13):                        # Arudha padas last, so no graha label covers them
        g.append(pad_tags(pads[(lag + h - 1) % 12], h))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 408 408" width="{size}" height="{size}">'
            + "".join(g) + "</svg>")


# ------------------------------------------------------------------ styles
CSS = """
@page { size: A4; margin: 22mm 18mm 20mm 18mm; background: #FFFFFF;
  @top-left { content: "GRIHA LOK"; font-family: Cinzel; font-size: 9.5pt; color: #8A6A33; letter-spacing: 2pt; }
  @top-right { content: "__CLIENT__"; font-family: 'Libre Caslon Text'; font-style: italic; font-size: 11pt; color: #1F2940; }
  @bottom-center { content: counter(page); font-family: Cinzel; font-size: 10pt; color: #2F3B55; }
  @bottom-right { content: "Vedic Birth Chart Report"; font-family: 'Inter'; font-size: 8.5pt; color: #5A5F6C; }
  @bottom-left { content: "www.grihalok.com"; font-family: 'Inter'; font-size: 8.5pt; color: #5A5F6C; }
}
@page cover { margin: 0; background: #FFFFFF;
  @top-left { content: none; } @top-right { content: none; }
  @bottom-center { content: none; } @bottom-right { content: none; } @bottom-left { content: none; } }
html { font-variant-numeric: lining-nums tabular-nums; font-family: 'Inter', 'Noto Serif Devanagari', sans-serif; font-size: 10.6pt; font-weight: 400; color: #16161D; line-height: 1.6; }
.cover { page: cover; height: 297mm; position: relative; color: #1F2940; text-align: center; }
.cover .frame { position: absolute; top: 12mm; left: 12mm; right: 12mm; bottom: 12mm; border: 1.2pt solid #B08D57; }
.cover .frame2 { position: absolute; top: 15mm; left: 15mm; right: 15mm; bottom: 15mm; border: 0.5pt solid #B08D57; }
.cover .inner { position: absolute; top: 46mm; left: 25mm; right: 25mm; }
.wordmark { font-family: Cinzel; font-weight: 700; font-size: 34pt; letter-spacing: 6pt; color: #C9A45C; }
.cover .logo { width: 95mm; }
.cover .tag { font-family: 'Libre Caslon Text'; font-style: italic; font-weight: 500; font-size: 14pt; color: #5A4A28; margin-top: 2mm; }
.cover .rule { width: 60mm; margin: 14mm auto; border-top: 0.8pt solid #B08D57; }
.cover h1 { font-family: Cinzel; font-weight: 600; font-size: 27pt; letter-spacing: 3pt; color: #1F2940; margin: 0; }
.cover .sub { font-family: Cinzel; font-size: 10pt; letter-spacing: 3pt; color: #C9A45C; margin-top: 4mm; }
.cover .name { font-family: 'Libre Caslon Text'; font-weight: 700; font-size: 28pt; color: #1F2940; margin-top: 22mm; }
.cover .birth { font-size: 15pt; font-weight: 500; color: #2A2A33; margin-top: 3mm; line-height: 1.6; }
.cover .foot { position: absolute; bottom: 26mm; left: 0; right: 0; font-size: 12.5pt; font-weight: 500; color: #2A2A33; }
.cover .foot .by { font-family: Cinzel; font-weight: 600; font-size: 10.5pt; letter-spacing: 2pt; color: #8A6A33; }
.dev { font-family: 'Noto Serif Devanagari'; }
.cover .shubh { font-family: 'Noto Serif Devanagari'; font-size: 16pt; color: #8A6A33; margin-top: 5mm; }

h2 { font-family: 'Libre Caslon Text'; font-weight: 700; font-size: 19pt; color: #1F2940; letter-spacing: 0; margin: 0 0 1mm 0; break-after: avoid; }
h2 + .h2rule { border-top: 1.2pt solid #B08D57; width: 30mm; margin: 0 0 6mm 0; }
h3 { font-family: 'Libre Caslon Text'; font-weight: 700; font-size: 13pt; color: #1F2940; letter-spacing: 0; margin: 7mm 0 2.5mm 0; break-after: avoid; }
.section { break-before: page; }
p { margin: 0 0 3mm 0; text-align: justify; hyphens: auto; }
.lead { font-size: 14.5pt; }
.muted { color: #484D5A; }
.small { font-size: 12pt; }

table { border-collapse: collapse; width: 100%; break-inside: avoid; }
th { font-family: Cinzel; font-weight: 600; font-size: 10pt; letter-spacing: 0.8pt; color: #F7F1E3; background: #2F3B55; padding: 1.6mm 2mm; text-align: left; }
td { font-variant-numeric: lining-nums; line-height: 1.3; padding: 1.15mm 2mm; border-bottom: 0.5pt solid #E2D6BC; font-size: 12.5pt; vertical-align: top; }
tr:nth-child(even) td { background: #F8F2E4; }
td.c, th.c { text-align: center; }
td.r, th.r { text-align: right; }
tr.now td { background: #F0E2C2 !important; font-weight: 600; }
table.long { break-inside: auto; }
table.long tr { break-inside: avoid; }

.pp { margin-top: 1mm; }
.pp td, .pp th { padding: 1.3mm 1.4mm; }
.pp td { font-size: 10pt; line-height: 1.25; padding-top: .9mm; padding-bottom: .9mm; }
.pp td:not(:last-child) { white-space: nowrap; }
.pp th { font-size: 8pt; letter-spacing: .3pt; padding-left: 1.5mm; padding-right: 1.5mm; }
.pp td { padding-left: 1.5mm; padding-right: 1.5mm; }
.pp .flag { font-size: 8.5pt; margin-top: .2mm; margin-bottom: .2mm; }
.flag { display: inline-block; background: #EFE3C4; color: #5A4A28; border-radius: 1.2mm; padding: 0 1.4mm; margin: .4mm 0 .4mm 1.2mm; font-size: 9.5pt; white-space: nowrap; }
.pp td:last-child .flag { margin-left: 0; margin-right: 1mm; white-space: normal; }
.pp td:first-child { white-space: normal; }
.pp th:last-child { width: 38mm; }
.pp td:nth-child(5) { white-space: normal; }
.pp td:first-child .flag { margin-left: 0; margin-right: 1mm; }
.pp td:first-child b { margin-right: 1.2mm; }
.flag.r { background: #EBD6CF; color: #6E3B2E; }
.note { font-size: 11.5pt; font-style: italic; color: #484D5A; margin-top: 2mm; }
.keygrid { width: 100%; table-layout: fixed; border-collapse: separate; border-spacing: 3mm; margin: 0 -3mm; }
.keygrid td, .keygrid td div { overflow-wrap: anywhere; white-space: normal !important; }
.keygrid td { background: #F8F2E4 !important; border: 0.6pt solid #E2D6BC; border-top: 2pt solid #B08D57; padding: 3mm 3mm; vertical-align: top; }
.keygrid .k { font-family: Cinzel; font-weight: 600; font-size: 8pt; letter-spacing: .6pt; color: #8A6A33; }
.keygrid .v { font-size: 15pt; font-weight: 600; color: #1F2940; line-height: 1.2; margin-top: 1mm; }
.keygrid .d { font-size: 10.5pt; color: #484D5A; line-height: 1.35; margin-top: .5mm; }

.charts2 { width: 100%; }
.charts2.rn td.rn1 { width: 60%; } .charts2.rn td.rn2 { width: 40%; vertical-align: middle; }
.charts2 td { border: none; background: none !important; text-align: center; width: 50%; padding: 0; }
.cap { font-family: Cinzel; font-weight: 600; font-size: 11pt; letter-spacing: 1pt; color: #1F2940; margin-top: 2mm; }
.capsub { font-size: 12.5pt; font-style: italic; color: #484D5A; }
.grid3 { width: 100%; break-inside: auto; }
.grid3 td { border: none; background: none !important; text-align: center; width: 33.3%; padding: 0 0 1.2mm 0; }
.grid3 .cap { font-size: 9.5pt; margin-top: .4mm; line-height: 1.1; }
.grid3 .capsub { font-size: 10pt; line-height: 1.1; }
.grid3 tr { page-break-inside: avoid; }
.vintro { margin-bottom: 2mm; }

.callout { background: #F8F2E4; border-left: 3pt solid #B08D57; padding: 4mm 5mm; margin: 4mm 0; break-inside: avoid; }
.callout p:last-child { margin-bottom: 0; }
.vt td, .vt th { font-size: 11.5pt; padding: 1.1mm 1mm; text-align: center; }
.vt td:first-child, .vt th:first-child { text-align: left; }
.vt td:first-child { font-family: Cinzel; font-weight: 600; font-size: 9.5pt; color: #1F2940; }
.kv td { font-size: 12pt; padding: 1.5mm 2mm; }
.kv td.k { font-family: Cinzel; font-weight: 600; font-size: 9pt; letter-spacing: 0.6pt; color: #1F2940; width: 17%; }
.nt { margin-bottom: 2mm; }
.nm td { width: 25%; padding: 1mm 2mm; font-size: 11.5pt; line-height: 1.25; vertical-align: top; background: none !important; border-bottom: .4pt solid #E2D6BC; }
.nm td.on { background: #F0E2C2 !important; }
.nm .dt { font-size: 10.5pt; color: #484D5A; }
.nm td.nat { font-size: 9.5pt; font-style: italic; color: #484D5A; background: none !important; }
.nt td, .nt th { padding: 1mm 1.6mm; font-size: 11.5pt; line-height: 1.3; }
.nt th { font-size: 8.5pt; }
.sp td { padding-top: .8mm; padding-bottom: .8mm; }
.sp td:nth-child(-n+3) { white-space: nowrap; }
.keep, .keep table { break-inside: avoid; }
.two { width: 100%; border-collapse: separate; border-spacing: 0; break-inside: auto; }
.two table { break-inside: auto; }
.two table tr { break-inside: avoid; }
.two td td, .nt td { white-space: nowrap; }
.nt.pp td { padding: .25mm 1.6mm; font-size: 9.5pt; line-height: 1.2; }
.nt.pp tr.ppy td { background: #F3EEE3; font-size: 10pt; padding-top: .8mm; }
table.kv.ppk td { padding: 1mm 2mm; }
.two > tbody > tr > td, .two > tr > td { width: 50%; border: none; background: none !important; padding: 0 2.5mm 0 0; vertical-align: top; }
.two > tbody > tr > td + td, .two > tr > td + td { padding: 0 0 0 2.5mm; }
.two td td { font-size: 11.8pt; padding: .6mm 1.5mm; line-height: 1.3; }
.two th { font-size: 9pt; padding: 1.2mm 1.5mm; }
.closing { text-align: center; margin-top: 12mm; }
.closing .shubh { font-family: 'Noto Serif Devanagari'; font-size: 16pt; color: #B08D57; }
.contact { text-align: center; font-size: 12pt; color: #484D5A; margin-top: 3mm; }
"""


# ------------------------------------------------------------------ report
def build(chart, place="", logo_b64=None, today=None):
    name = (chart.get("name") or "").strip() or "Birth Chart"
    bdate, btime = chart["birth_local"].split()[:2]
    rdate = today or date.today().isoformat()
    pos = {r["body"]: r for r in chart["positions"]}
    vcs = chart["varga_charts"]
    for vc in vcs.values():                      # carry retrograde marks into vargas
        for b, p in vc["positions"].items():
            p["retro"] = pos[b]["retrograde"]
    asc = pos["Ascendant"]; moon = pos["Moon"]; sun = pos["Sun"]
    lag_i = SIGNS.index(asc["sign"])
    lag_lord = chart["houses"][0]["lord"]
    ak = chart["chara_karakas"]["Atmakaraka"]

    md = next((d for d in chart["vimshottari"] if d["start"] <= rdate < d["end"]), chart["vimshottari"][0])
    ad = next((a for a in md["antardashas"] if a["start"] <= rdate < a["end"]), md["antardashas"][0])
    pd = next((x for x in ad.get("pratyantars", []) if x["start"] <= rdate < x["end"]), None)
    ch = next((x for x in chart.get("chara_dasha", {}).get("mahadashas", []) if x["start"] <= rdate < x["end"]), None)
    ym = next((x for x in (chart.get("yogini_dasha") or {}).get("mahadashas", []) if x["start"] <= rdate < x["end"]), None)
    ya = next((x for x in ym["antardashas"] if x["start"] <= rdate < x["end"]), None) if ym else None
    md_i = chart["vimshottari"].index(md)

    css_name = name.replace("\\", " ").replace('"', "'")
    H = [f"<html><head><meta charset='utf-8'><style>{fonts_css()}{CSS.replace('__CLIENT__', css_name)}</style></head><body>"]

    # ---------------- cover
    mark = (f'<img class="logo" src="data:image/png;base64,{logo_b64}"/>' if logo_b64
            else '<div class="wordmark">GRIHA LOK</div>')
    H.append(f"""<div class="cover"><div class="frame"></div><div class="frame2"></div>
      <div class="inner">{mark}
        <div class="tag">Vedic Astrology · Vastu Shastra · Numerology · Graphology</div>
        <div class="rule"></div>
        <h1>Janma Kundali</h1>
        <div class="name">{esc(name)}</div>
        <div class="birth">Born {nice_date(bdate)} at {nice_time(btime)}<br/>
          {esc(place) + ' · ' if place else ''}{dm(chart['lat'], 'N', 'S')}, {dm(chart['lon'], 'E', 'W')}</div>
      </div>
      <div class="foot"><div class="by">WWW.GRIHALOK.COM</div>
        Prepared on {nice_date(rdate)}
        <div class="shubh">शुभं भवतु</div></div></div>""")

    # ---------------- birth particulars and panchang
    bpx = chart["birth_particulars"]; hc = bpx["hindu_calendar"]; av = bpx["avakhada"]
    pl = bpx.get("percent_left_at_birth") or {}
    def left(v, k): return f"{v} <span class='muted'>· {pl[k]:.1f}% left</span>" if k in pl else v
    def kv(rows):
        out = ["<table class='kv'>"]
        for i in range(0, len(rows), 2):
            pair = rows[i:i + 2] + [("", "")] * (2 - len(rows[i:i + 2]))
            out.append("<tr>" + "".join(f"<td class='k'>{a}</td><td>{b}</td>" for a, b in pair) + "</tr>")
        return "".join(out) + "</table>"
    H.append("""<div class="section"><h2>Birth Particulars</h2><div class="h2rule"></div><h3>Birth Details</h3>""" + kv([
        ("Date of birth", nice_date(bdate)), ("Day", hc["hindu_weekday"]),
        ("Time of birth", t12(btime)), ("Place", esc(place) or "Not given"),
        ("Latitude", dm(chart["lat"], "N", "S")), ("Longitude", dm(chart["lon"], "E", "W")),
        ("Time zone", f"UTC +{chart['tz']}" if chart["tz"] >= 0 else f"UTC {chart['tz']}"), ("GMT at birth", t12(bpx["gmt"])),
        ("Local mean time", t12(bpx["local_mean_time"])), ("Sidereal time", bpx["sidereal_time"]),
        ("Ishtkaal", f"{bpx['ishtkaal_ghatis']} ghatis"), ("Ayanamsa", f"{chart['settings']['ayanamsa_value']} Lahiri"),
        ("Sunrise", t12(bpx["sunrise"])), ("Sunset", t12(bpx["sunset"])),
        ("Western sun sign", bpx["sunsign_western"]), ("Dasha at birth", f"{chart['dasha_at_birth']['periods']} · balance {chart['dasha_at_birth']['balance']}")])
      + "<h3>Panchang at Birth</h3>" + kv([
        ("Vikram Samvat", f"{hc['vikram_samvat_chaitradi']} (Chaitradi) · {hc['vikram_samvat_kartikadi']} (Kartikadi)"),
        ("Saka Samvat", hc["saka_samvat"]),
        ("Lunar month", f"{hc['lunar_month_purnimanta']} (Purnimanta) · {hc['lunar_month_amanta']} (Amanta)"),
        ("Ayana and gola", f"{hc['ayana']}, {hc['gola']}"),
        ("Season", hc["season"]), ("Paksha", hc["paksha"]),
        ("Tithi", left(bpx["tithi_at_birth"], "tithi")), ("Nakshatra", left(bpx["nakshatra_at_birth"], "nakshatra")),
        ("Yoga", left(bpx["yoga_at_birth"], "yoga")), ("Karana", left(bpx["karana_at_birth"], "karana")),
        ("Bhayat", f"{bpx['bhayat_ghatis']} ghatis"), ("Bhabhog", f"{bpx['bhabhog_ghatis']} ghatis")])
      + "<h3>Avakhada Chakra</h3>" + kv([
        ("Varna", av["varna"]), ("Vashya", av["vashya"]), ("Nakshatra and pada", av["nakshatra_pada"]),
        ("Yoni", av["yoni"]), ("Rashi and its lord", f"{av['rashi']}, {SIGN_LORDS[SIGNS.index(av['rashi'])]}"),
        ("Gana", av["gana"]), ("Nadi", av["nadi"]), ("Varga", av["varga"]), ("Yunja", av["yunja"]),
        ("Tatwa", av["tatwa"]), ("Naamakshar", f"<span data-hoda='{av['nakshatra_pada'].rsplit(' - ', 1)[0]},{av['nakshatra_pada'].rsplit(' - ', 1)[-1]}'>{av['naamakshar']}</span>"), ("Paya (by rashi)", av["paya_rashi"])])
      + "</div>")

    # ---------------- chart at a glance
    def card(k, v, d): return f'<td><div class="k">{k}</div><div class="v">{v}</div><div class="d">{d}</div></td>'
    vg = [b for b, r in pos.items() if r["vargottama"] and b != "Ascendant"]
    H.append(f"""<div class="section"><h2>The Chart at a Glance</h2><div class="h2rule"></div>
      <table class="keygrid"><tr>
        {card("LAGNA", asc["sign"], f'{SANSKRIT[lag_i]} · {deg_short(asc["degree"])} · {asc["nakshatra"]}')}
        {card("MOON SIGN (RASHI)", moon["sign"], f'{SANSKRIT[SIGNS.index(moon["sign"])]} · {deg_short(moon["degree"])}')}
        {card("JANMA NAKSHATRA", moon["nakshatra"], f'Pada {moon["pada"]} · lord {moon["nakshatra_lord"]}')}
        {card("SUN SIGN (SIDEREAL)", sun["sign"], f'{SANSKRIT[SIGNS.index(sun["sign"])]} · {deg_short(sun["degree"])}')}
      </tr><tr>
        {card("VIMSHOTTARI NOW", f'{md["mahadasha"]} · {ad["antardasha"]}', (f'Pratyantar {pd["pratyantar"]} · ' if pd else "") + f'until {short_date(ad["end"])}')}
        {card("YOGINI DASHA NOW", f'{ym["yogini"]} · {ya["yogini"]}' if ym and ya else "", f'{ym["lord"]} · {ya["lord"]} · until {short_date(ya["end"])}' if ym and ya else "")}
        {card("DASHA AT BIRTH", chart["dasha_at_birth"]["periods"].replace("-", " · "), f'balance {chart["dasha_at_birth"]["balance"]}')}
        {card("AYANAMSA", chart["settings"]["ayanamsa_value"], "Lahiri (Chitrapaksha)")}
      </tr></table>
      <h3>Chara Karakas</h3>
      <p>In the Jaimini system the planets take on personal roles according to their degree within a sign. The planet with the highest degree becomes the Atmakaraka, the significator of the soul, and the others follow in order.</p>
      <table><tr><th>Karaka</th><th>Planet</th><th>Signifies</th></tr>""")
    for k, p in chart["chara_karakas"].items():
        H.append(f"<tr><td><b>{k}</b></td><td>{p}</td><td>{KARAKA_MEANING.get(k, '')}</td></tr>")
    H.append("</table></div>")

    # ---------------- rasi & navamsa
    H.append(f"""<div class="section"><h2>Rashi and Navamsa</h2><div class="h2rule"></div>
      <p>The Rashi chart (D1) is the foundation of every reading: it shows the body, the personality and the overall course of life. The Navamsa (D9) is its most important companion. It reveals the inner strength of each planet, the nature of marriage and partnership, and the fruit a planet gives as life matures. A planet that is well placed in both is a dependable source of support.</p>
      <table class="charts2 rn"><tr>
        <td class="rn1">{rashi_svg(chart, 372)}<div class="cap">RASHI CHART · D1</div><div class="capsub">Lagna {vcs['D1']['lagna']}</div></td>
        <td class="rn2">{chart_svg(vcs['D9'], 236)}<div class="cap">NAVAMSA · D9</div><div class="capsub">Lagna {vcs['D9']['lagna']}</div></td>
      </tr></table>
      <p class="note">Rashi chart: each graha with its degree and nakshatra, in degree order within a house, and its Jaimini chara karaka (AK to DK). As is the Lagna and BB the Bhrigu Bindu; R marks a retrograde graha. AL is the Arudha Lagna, UL the Upapada and A2 to A11 the other Arudha padas.</p>
      <h3>Planetary Positions</h3>
      <table class="pp"><tr><th>Graha</th><th>Karaka</th><th>Sign</th><th>Degree</th><th>Nakshatra</th><th class="c">Pada</th><th>Navamsa</th><th class="c">Amsa</th><th>Hoda</th><th>Flags</th></tr>""")
    KAB = {"Atmakaraka": "AK", "Amatyakaraka": "AmK", "Bhratrikaraka": "BK", "Matrikaraka": "MK",
           "Putrakaraka": "PK", "Gnatikaraka": "GK", "Darakaraka": "DK"}
    kar = {p: KAB.get(k, k) for k, p in (chart.get("chara_karakas") or {}).items()}
    gi = (chart.get("graha_info") or {}).get("grahas", {})
    dash = '<span class="muted">–</span>'
    def tag(f):
        red = any(w in f for w in ("Mrityu", "Gandanta", "Combust", "yuddha", "shunya"))
        return f'<span class="flag{" r" if red else ""}">{esc(f)}</span>'
    for b, r in pos.items():
        x = gi.get(b, {})
        label = "Lagna" if b == "Ascendant" else b
        tags = ('<span class="flag r">R</span>' if r["retrograde"] else "") + \
               ('<span class="flag">Vargottama</span>' if r["vargottama"] and b != "Ascendant" else "")
        flags = " ".join(tag(f) for f in x.get("flags", []) if "CK replacement" not in f) or dash
        H.append(f"<tr><td><b>{label}</b>{tags}</td><td>{('<b>' + kar[b] + '</b>') if b in kar else dash}</td>"
                 f"<td>{r['sign']}</td><td>{r['degree']}</td><td>{r['nakshatra']}</td><td class='c'>{r['pada']}</td>"
                 f"<td>{r['D9']}</td><td class='c'>{x.get('amsa', '')}</td><td data-hoda='{r['nakshatra']},{r['pada']}'>{esc(x.get('hoda', ''))}</td><td>{flags}</td></tr>")
    H.append('</table><p class="note">Karaka: Jaimini chara karakas, 7-karaka scheme (AK Atma, AmK Amatya, BK Bhratri, MK Matri, PK Putra, GK Gnati, DK Dara). Amsa is the navamsa number within the sign (1 to 9); Hoda is the nakshatra-pada syllable.</p></div>')

    # ---------------- Bhava spashta with the Bhava Chalit chart (Chandra Lagna removed, Arcchit 13 Dec 2026)
    sp = chart["special_points"]
    bh = chart["bhava_sripati"]
    bh_occ = {i + 1: [ABBR[p] + ("*" if pos[p]["retrograde"] else "") for p in x["planets"]]
              for i, x in enumerate(bh["bhavas"])}
    bh_occ[1] = ["Asc"] + bh_occ[1]
    charts_cb = f"""<table class="charts2"><tr>
        <td>{draw_chart(lag_i, bh_occ, 340, True)}<div class="cap">BHAVA CHALIT · SRIPATI</div><div class="capsub">Planets by house cusp</div></td>
      </tr></table>"""
    H.append(f"""<div class="section"><h2>Bhava Spashta</h2><div class="h2rule"></div>
      <p>In the Sripati system each house is measured from the actual degree of the Lagna and of the Midheaven (here {bh['midheaven']}). The span between them is divided into equal thirds, and each house begins halfway between two house centres. A planet near the edge of a sign can therefore fall in a different house here than in the whole sign chart, and that shift is worth noting in a reading.</p>
      {charts_cb}
      <table style="margin-top:4mm"><tr><th class="c">Bhava</th><th>Begins</th><th>Middle</th><th>Ends</th><th>Planets</th></tr>""")
    for x in bh["bhavas"]:
        H.append(f"<tr><td class='c'><b>{x['bhava']}</b></td><td>{x['start']}</td><td>{x['middle']}</td><td>{x['end']}</td>"
                 f"<td>{', '.join(x['planets']) or '<span class=muted>None</span>'}</td></tr>")
    H.append("</table></div>")

    # ---------------- Jaimini
    pads = {}
    for k, v in sp["arudha_padas"].items():
        pads.setdefault(SIGNS.index(v), []).append({"A1": "AL", "A12": "UL"}.get(k, k))
    ksign = SIGNS.index(sp["karakamsha"])
    nav_by = {}
    for b, p in vcs["D9"]["positions"].items():
        nav_by.setdefault(SIGNS.index(p["sign"]), []).append(
            "Asc" if b == "Ascendant" else ABBR[b] + ("*" if pos[b]["retrograde"] else ""))
    H.append(f"""<div class="section"><h2>Jaimini System</h2><div class="h2rule"></div>
      <p>Maharishi Jaimini's system reads the chart through signs as much as through planets. The arudha padas show how each area of life is seen by the world, the Karakamsha (the navamsa sign of the Atmakaraka) shows the soul's direction, and sign aspects describe how the houses speak to one another.</p>
      <table class="charts2"><tr>
        <td>{sign_chart(lag_i, pads, 205)}<div class="cap">ARUDHA PADAS</div><div class="capsub">AL Arudha Lagna · UL Upapada</div></td>
        <td>{sign_chart(ksign, nav_by, 205, asc_label=False)}<div class="cap">SWAMSHA</div><div class="capsub">Navamsa read from the Karakamsha, {sp['karakamsha']}</div></td>
      </tr></table>
      <h3>Special Points</h3>
      <table class="sp"><tr><th>Point</th><th>Position</th><th>Point</th><th>Position</th></tr>""")
    rows = [("Arudha Lagna", sp["arudha_padas"].get("A1", "")), ("Upapada Lagna", sp["arudha_padas"].get("A12", "")),
            ("Karakamsha", sp["karakamsha"]), ("Hora Lagna", sp["hora_lagna"]),
            ("Varnada Lagna", sp["varnada_lagna"]), ("Pranapada Lagna", sp["pranapada_lagna"]),
            ("Yogi", sp["yogi"]), ("Avayogi", sp["avayogi"]),
            ("Maheshwara", sp["maheshwara"]), ("Dagdha Rashis", ", ".join(sp.get("dagdha_rashis") or []) or "None"),
            ("Bhava Lagna", sp["bhava_lagna"]), ("Ghati Lagna", sp["ghati_lagna"]),
            ("Sree Lagna", sp["sree_lagna"]), ("Gulika", sp["gulika"]),
            ("Mandi", sp["mandi"]), ("Bhrigu Bindu", sp["bhrigu_bindu"]["position"])]
    for i in range(0, len(rows), 2):
        (a, b), (c_, d) = rows[i], rows[i + 1]
        H.append(f"<tr><td><b>{a}</b></td><td>{b}</td><td><b>{c_}</b></td><td>{d}</td></tr>")
    asp = ", ".join(x.replace("-", " and ") for x in (sp.get("jaimini_aspects") or []))
    H.append("</table>" + (f"<h3>Sign Aspects Between Planets</h3><p>{asp}.</p>" if asp else "") + "</div>")

    # ---------------- divisional charts
    others = [k for k in vcs if k not in ("D1", "D9")]
    H.append("""<div class="section"><h2>Divisional Charts</h2><div class="h2rule"></div>""")
    for i in range(0, len(others), 12):
        if i: H.append('<div class="section">')
        H.append('<table class="grid3">')
        chunk = others[i:i + 12]
        for j in range(0, len(chunk), 3):
            H.append("<tr>")
            for k in chunk[j:j + 3]:
                vc = vcs[k]
                H.append(f"<td>{chart_svg(vc, VSIZE, big=False)}<div class='cap'>{k} · {esc(vc['name'].split(' (')[0]).upper()}</div>"
                         f"<div class='capsub'>{esc(vc.get('signifies', ''))}</div></td>")
            H.append("</tr>")
        H.append("</table></div>")

    # ---------------- ashtakavarga
    ak_ = chart["ashtakavarga"]; bav = ak_["bhinnashtakavarga"]; sav = ak_["sarvashtakavarga"]
    sav_by = {i: [str(sav["bindus"][s_])] for i, s_ in enumerate(SIGNS)}
    H.append(f"""<div class="section"><h2>Ashtakavarga</h2><div class="h2rule"></div>
      <p>Ashtakavarga measures the support each sign receives from the seven grahas and the Lagna. Every planet has its own table of benefic points (bindus), the Bhinnashtakavarga, and their sum for each sign is the Sarvashtakavarga. A sign with 28 or more points is generally supportive for the matters of its house and for transits through it, and one with fewer asks for more effort.</p>
      <table class="charts2"><tr><td>{sign_chart(lag_i, sav_by, 232, asc_label=False)}<div class="cap">SARVASHTAKAVARGA</div><div class="capsub">Total {sav['total']} bindus</div></td>
      <td style="vertical-align:middle;text-align:left;padding-left:6mm"><p class="small">Read the chart like the birth chart: the top diamond is the Lagna ({asc['sign']}) and the gold numbers are the signs. The larger figure in each house is the number of bindus that sign receives.</p></td></tr></table>
      <h3>Bindus by Sign</h3><table class="vt"><tr><th>Graha</th>""" +
             "".join(f"<th>{s_[:3]}</th>" for s_ in SIGNS) + "<th>Total</th></tr>")
    for p_ in P7 + ["Lagna"]:
        if p_ not in bav: continue
        H.append(f"<tr><td>{p_}</td>" + "".join(f"<td>{bav[p_]['bindus'][s_]}</td>" for s_ in SIGNS) + f"<td><b>{bav[p_]['total']}</b></td></tr>")
    H.append("<tr class='now'><td>SAV</td>" + "".join(f"<td>{sav['bindus'][s_]}</td>" for s_ in SIGNS) + f"<td>{sav['total']}</td></tr>")
    H.append("""</table><p class="small muted" style="margin-top:2mm">SAV is the total of the seven grahas. The Lagna row is shown for reference and is not added to it.</p></div>""")

    # ---------------- strengths
    st_ = chart.get("strengths")
    if st_:
        g = st_["graha"]
        def r2(x): return f"{x:.2f}"
        H.append("""<div class="section"><h2>Planetary Strength</h2><div class="h2rule"></div>
          <p>Shadbala, the six-fold strength of Parashara, measures how able each planet is to deliver its results: by position, direction, time, motion, nature and aspect. Values are in virupas (60 virupas make one rupa). A planet that reaches its required strength acts with confidence; one that falls short needs more support from the rest of the chart.</p>
          <h3>Shadbala</h3><table class="vt"><tr><th>Bala</th>""" + "".join(f"<th>{ABBR[p]}</th>" for p in P7) + "</tr>")
        for lab, key in [("Sthana", "sthana"), ("Dig", "dig"), ("Kala", "kala"), ("Chesta", "chesta"),
                         ("Naisargika", "naisargika"), ("Drig", "drig")]:
            H.append(f"<tr><td>{lab}</td>" + "".join(f"<td>{r2(g[p][key])}</td>" for p in P7) + "</tr>")
        H.append("<tr class='now'><td>Total</td>" + "".join(f"<td>{r2(g[p]['total'])}</td>" for p in P7) + "</tr>")
        H.append("<tr><td>Rupas</td>" + "".join(f"<td>{r2(g[p]['rupas'])}</td>" for p in P7) + "</tr>")
        H.append("<tr><td>Required</td>" + "".join(f"<td>{g[p]['required']}</td>" for p in P7) + "</tr>")
        H.append("<tr><td>% of required</td>" + "".join(f"<td>{round(g[p]['ratio'] * 100)}%</td>" for p in P7) + "</tr>")
        H.append("<tr><td>Rank</td>" + "".join(f"<td>{g[p]['rank']}</td>" for p in P7) + "</tr>")
        H.append("<tr><td>Ishta phala</td>" + "".join(f"<td>{r2(g[p]['ishta_phala'])}</td>" for p in P7) + "</tr>")
        H.append("<tr><td>Kashta phala</td>" + "".join(f"<td>{r2(g[p]['kashta_phala'])}</td>" for p in P7) + "</tr></table>")
        H.append("<div class='keep'><h3>Bhava Bala and Vimshopaka Bala</h3><table class='two' style='break-inside: avoid'><tr><td>"
                 "<table><tr><th class='c'>House</th><th>Sign</th><th class='r'>Total</th></tr>")
        for b in st_["bhava"]:
            H.append(f"<tr><td class='c'>{b['bhava']}</td><td>{SIGNS[b['sign_index']]}</td><td class='r'>{r2(b['total'])}</td></tr>")
        H.append("</table></td><td>")
        vm = st_["vimshopaka"]; P9 = P7 + ["Rahu", "Ketu"]
        H.append("<table class='vt'><tr><th>Graha</th>" + "".join(f"<th>{s[:5].title()}</th>" for s in vm) + "</tr>")
        for p in P9:
            H.append(f"<tr><td>{p}</td>" + "".join(f"<td>{vm[s][p]:.1f}</td>" for s in vm) + "</tr>")
        H.append("</table><p class='small muted' style='margin-top:2mm'>Vimshopaka bala is out of 20 in each scheme.</p></td></tr></table></div>")

    # ---------------- dashas
    H.append(f"""<div class="section"><h2>Vimshottari Dasha</h2><div class="h2rule"></div>
      <p>The Vimshottari system divides a life of 120 years into periods ruled by the nine grahas, beginning from the nakshatra of the Moon at birth. The Moon in {moon['nakshatra']} places the start of life in the period of {chart['vimshottari'][0]['mahadasha']}. Each Mahadasha brings the themes of its planet to the foreground, and the Antardashas within it bring finer shifts of emphasis. The current period is highlighted.</p>
      <h3>Mahadashas</h3>
      <table><tr><th>Mahadasha</th><th>From</th><th>To</th><th class="c">Years</th></tr>""")
    for d in chart["vimshottari"]:
        cls = ' class="now"' if d is md else ""
        yrs = round((datetime.strptime(d["end"], "%Y-%m-%d") - datetime.strptime(d["start"], "%Y-%m-%d")).days / 365.2425)
        H.append(f"<tr{cls}><td>{d['mahadasha']}</td><td>{short_date(d['start'])}</td><td>{short_date(d['end'])}</td><td class='c'>{yrs}</td></tr>")
    H.append("</table>")
    for d in chart["vimshottari"][md_i:md_i + 2]:
        H.append(f"<h3>Antardashas in the {d['mahadasha']} Mahadasha</h3><table><tr><th>Antardasha</th><th>From</th><th>To</th></tr>")
        for a in d["antardashas"]:
            cls = ' class="now"' if a is ad else ""
            H.append(f"<tr{cls}><td>{d['mahadasha']} / {a['antardasha']}</td><td>{short_date(a['start'])}</td><td>{short_date(a['end'])}</td></tr>")
        H.append("</table>")
    H.append("</div>")

    cd = (chart.get("chara_dasha") or {}).get("mahadashas") or []
    yd = (chart.get("yogini_dasha") or {}).get("mahadashas") or []
    if cd or yd:
        H.append("""<div class="section"><h2>Chara and Yogini Dasha</h2><div class="h2rule"></div>
          <p>Two further timing systems sit alongside Vimshottari. The Jaimini Chara dasha moves through the signs, counted from the Lagna, and describes the setting of each period of life. The Yogini dasha runs in cycles of 36 years through eight yoginis, each ruled by a graha, and is often used to confirm what Vimshottari shows. The current periods are highlighted.</p>
          <table class='two'><tr><td>""")
        if cd:
            H.append("<h3>Chara Dasha</h3><table><tr><th>Sign</th><th class='c'>Yrs</th><th>From</th><th>To</th></tr>")
            for d in cd:
                cls = ' class="now"' if d["start"] <= rdate < d["end"] else ""
                H.append(f"<tr{cls}><td>{d['sign']}{' (2nd)' if d.get('cycle') == 2 else ''}</td><td class='c'>{d['years']}</td>"
                         f"<td>{short_date(d['start'])}</td><td>{short_date(d['end'])}</td></tr>")
            H.append("</table>")
        H.append("</td><td>")
        if yd:
            H.append("<h3>Yogini Dasha</h3><table><tr><th>Yogini</th><th>Lord</th><th>From</th><th>To</th></tr>")
            for d in [x for x in yd if x["end"] >= chart["birth_local"][:10]][:23]:
                cls = ' class="now"' if d["start"] <= rdate < d["end"] else ""
                H.append(f"<tr{cls}><td>{d['yogini']}</td><td>{d['lord']}</td><td>{short_date(d['start'])}</td><td>{short_date(d['end'])}</td></tr>")
            H.append("</table>")
        H.append("</td></tr></table></div>")

    # ---------------- Nadi progression
    N = chart.get("nadi_progression")
    if N:
        at = rdate + "T12:00:00"
        def ndeg(row, span, direction):
            f = 1 - (datetime.fromisoformat(row["end"]) - datetime.fromisoformat(at)).total_seconds() / 86400 / span
            x = f * 30 if direction == "forward" else 30 - f * 30
            x = min(max(x, 0), 29.99999)
            d = int(x); m = int((x - d) * 60); sec = int(((x - d) * 60 - m) * 60)
            return f"{d:02d}°{m:02d}'{sec:02d}\""
        G = [g for g in ("Jupiter", "Saturn", "Rahu", "Ketu") if g in N["grahas"]]
        cur = {}
        for g in G:
            gg = N["grahas"][g]
            mj = next((m for m in gg["majors"] if m["start"] <= at < m["end"]), None)
            sb = next((x for x in mj["subs"] if x["start"] <= at < x["end"]), None) if mj else None
            cur[g] = (gg, mj, sb)
        H.append("""<div class="section"><h2>Nadi Progression</h2><div class="h2rule"></div>
          <p>In the Nadi method the slow grahas are progressed through the zodiac, one sign for each of their own orbits: about 11.86 years for Jupiter, 29.46 years for Saturn and 18.6 years for Rahu and Ketu. Each of these major steps is divided into twelve sub-steps, which begin again from the major sign with every new major. The opening balance comes from the natal degree, and Rahu and Ketu move backward through the signs.</p>
          <h3>Current Progression</h3>
          <table><tr><th>Graha</th><th>Major progression</th><th>Major until</th><th>Sub progression</th><th>Sub until</th><th>Direction</th></tr>""")
        for g in G:
            gg, mj, sb = cur[g]
            if not mj or not sb:
                H.append(f"<tr><td><b>{g}</b></td><td colspan='5' class='muted'>Outside the 120-year range</td></tr>"); continue
            H.append(f"<tr><td><b>{g}</b></td><td><b>{mj['sign']}</b> {ndeg(mj, gg['full_major_days'], mj['direction'])}</td>"
                     f"<td>{short_date(mj['end'])}</td><td><b>{sb['sign']}</b> {ndeg(sb, gg['full_sub_days'], mj['direction'])}</td>"
                     f"<td>{short_date(sb['end'])}</td><td>{'Forward' if mj['direction'] == 'forward' else 'Backward'}</td></tr>")
        H.append(f"</table><p class='note'>As on {nice_date(rdate)}. Current periods are highlighted.</p>")
        H.append("<h3>Major Progressions from Birth</h3><table class='nm'><tr>" + "".join(f"<th>{g}</th>" for g in G) + "</tr>")
        my = lambda x: datetime.fromisoformat(x).strftime("%b %Y")
        def ndir(gg):
            ds = {m["direction"] for m in gg["majors"]}
            if ds == {"forward"}: return "Forward throughout"
            if ds == {"backward"}: return "Backward throughout"
            return "Backward to 0° of the natal sign, then forward"
        for r_i in range(max(len(N["grahas"][g]["majors"]) for g in G)):
            H.append("<tr>")
            for g in G:
                ms_ = N["grahas"][g]["majors"]
                if r_i < len(ms_):
                    m = ms_[r_i]
                    on = m is cur[g][1]
                    H.append(f"<td{' class=on' if on else ''}><b>{m['sign']}</b> <span class='muted'>{'from birth' if m.get('partial') else ''}</span>"
                             f"<div class='dt'>{my(m['start'])} to {my(m['end'])}</div></td>")
                else:
                    H.append("<td></td>")
            H.append("</tr>")
        H.append("<tr>" + "".join(f"<td class='nat'>Natal {esc(N['grahas'][g]['natal'])}<br/>{ndir(N['grahas'][g])}</td>" for g in G) + "</tr></table></div>")
        H.append("""<div class="section"><h2>Nadi Sub Progressions</h2><div class="h2rule"></div>
          <p>The twelve sub-steps within each graha's current major progression.</p><table class='two'>""")
        for i in range(0, len(G), 2):
            H.append("<tr>")
            for g in G[i:i + 2]:
                gg, mj, sb = cur[g]
                H.append("<td>")
                if mj:
                    H.append(f"<table class='nt'><tr><th>{g} in {mj['sign']}</th><th>From</th><th>To</th></tr>")
                    for x in mj["subs"]:
                        cls = ' class="now"' if x is sb else ""
                        H.append(f"<tr{cls}><td>{mj['sign']} · {x['sign']}</td><td>{short_date(x['start'])}</td><td>{short_date(x['end'])}</td></tr>")
                    H.append("</table>")
                H.append("</td>")
            H.append("</tr>")
        H.append("</table></div>")

    # ---------------- Pancha Pakshi
    PP = chart.get("pancha_pakshi")
    if PP:
        B = PP["birth_day"]
        run = B.get("running") or {}
        H.append(f"""<div class="section"><h2>Pancha Pakshi</h2><div class="h2rule"></div>
          <p>Each day and night is divided into five yamas, in each of which the bird has a main activity, and each yama is divided again into five sub-periods. Ruling is the strongest activity, then Eating, Walking, Sleeping and Dying.</p>
          <table class="kv ppk"><tr><td class='k'>Birth bird</td><td><b>{PP['bird']}</b></td><td class='k'>Janma Nakshatra</td><td>{esc(list(NAK_AB)[PP['nakshatra'] - 1])}</td></tr>
          <tr><td class='k'>Paksha</td><td>{PP['paksha']} Paksha</td><td class='k'>Vedic Day</td><td>{B['weekday']}</td></tr>
          <tr><td class='k'>Friends</td><td>{' · '.join(PP['friends'])}</td><td class='k'>Enemies</td><td>{' · '.join(PP['enemies'])}</td></tr>
          <tr><td class='k'>At birth</td><td colspan="3">{run.get('activity', '')} · {run.get('sub_bird', '')} · {run.get('sub_activity', '')} <span class="muted">(highlighted)</span></td></tr></table>
          <table class='two'><tr>""")
        for half, label in ((B["day"], "Day"), (B["night"], "Night")):
            H.append(f"<td><table class='nt pp'><tr><th colspan='4'>{label} · Ruling bird {half['ruling_bird']} · Dying bird {half['dying_bird']}</th></tr>")
            for y in half["yamas"]:
                H.append(f"<tr class='ppy'><td colspan='4'><b>{y['activity']}</b> {t12(y['start'][11:16])} – {t12(y['end'][11:16])}</td></tr>")
                for x in y["subs"]:
                    cls = ' class="now"' if run and x["start"] == run.get("from") else ""
                    H.append(f"<tr{cls}><td>{x['bird']}</td><td>{x['activity']}</td><td>{x['relation']}</td><td>{t12(x['start'][11:19])}</td></tr>")
            H.append("</table></td>")
        H.append("</tr></table></div>")

    # ---------------- closing
    H.append("""<div class="section"><h2>Taking It Further</h2><div class="h2rule"></div>
      <p>These pages hold the calculations. A reading is something more: it weighs the Lagna and its lord, the Moon, the Atmakaraka and the strongest and most testing placements against one another, sets them against the dasha that is running, and turns the whole into guidance for the life the chart belongs to.</p>
      <div class="callout"><p><b>A personal consultation with Griha Lok</b> brings this chart to life. It covers temperament and health, career and wealth, marriage and family, the spiritual path and the period you are in now, with one considered recommendation rather than a list of remedies. Book at www.grihalok.com/book-online.</p></div>
      <p>If you would rather learn to read charts yourself, our courses at www.grihalok.com/courses begin from first principles. The Daily Panchang at www.grihalok.com/daily-panchang gives the tithi, nakshatra, hora and the day's timings for any town.</p>
      <h3>A Note on This Report</h3>
      <p class="small">Astrology is a framework for reflection and timing. It describes possibilities and inclinations and does not determine events. This report is not a substitute for medical, legal or financial advice, and decisions in those areas should always be taken with a qualified professional. The accuracy of the finer divisional charts depends on the accuracy of the birth time given. The details entered to prepare this report are not stored.</p>
      <div class="closing"><div class="shubh">शुभं भवतु</div></div>
      <div class="contact">www.grihalok.com · @griha.lok</div>
      </div></body></html>""")
    return "".join(H)


def clear_background(png):
    """Make the light background of a logo transparent so it sits cleanly on the navy cover."""
    try:
        import io
        from PIL import Image
        im = Image.open(io.BytesIO(png)).convert("RGBA")
        px = im.load()
        for y in range(im.height):
            for x in range(im.width):
                r, g, b, a = px[x, y]
                lo, hi = min(r, g, b), max(r, g, b)
                if lo > 225 and hi - lo < 22:                 # near-white, unsaturated: background
                    px[x, y] = (r, g, b, 0)
                elif lo > 200 and hi - lo < 30:               # soft edge
                    px[x, y] = (r, g, b, int(a * (225 - lo) / 25))
        out = io.BytesIO(); im.save(out, "PNG"); return out.getvalue()
    except Exception:
        return png


# WeasyPrint lays out SVG text one character at a time, which pulls Devanagari vowel signs and conjuncts apart
# (लग्न came out as "लग् न"). In the Hindi edition every chart label that holds Devanagari is therefore taken out
# of the SVG and set as ordinary HTML text, absolutely placed over the drawing, where Pango shapes it properly.
_DEV = re.compile(r"[ऀ-ॿ]")
_ATTR = re.compile(r'([\w-]+)="([^"]*)"')


def _svg_labels_to_html(svg):
    head = re.match(r"<svg([^>]*)>", svg)
    a = dict(_ATTR.findall(head[1]))
    vx, vy, vw, vh = (float(v) for v in a["viewBox"].split())
    w, h = float(a["width"]), float(a["height"])
    k0 = w / vw
    spans = []

    def text_html(attrs, inner, cx=0.0, cy=0.0, k=1.0):
        t = dict(_ATTR.findall(attrs))
        x, y = float(t.get("x", 0)), float(t.get("y", 0))
        x, y = cx + (x - cx) * k, cy + (y - cy) * k
        sc = k0 * k
        fs = float(t.get("font-size", 16))
        mid = t.get("dominant-baseline") == "middle"
        anchor = {"middle": "-50%", "end": "-100%"}.get(t.get("text-anchor"), "0")
        style = (f"position:absolute;left:{(x - vx) * k0:.2f}px;top:{(y - vy) * k0:.2f}px;"
                 f"transform:translate({anchor},{'-52%' if mid else '-78%'});white-space:nowrap;line-height:1;"
                 f"font-family:'Libre Caslon Text','Noto Serif Devanagari';font-size:{fs * sc:.2f}px;"
                 f"font-weight:{t.get('font-weight', '600')};color:{t.get('fill', '#141B2E')}")
        out, dy = [], 0.0
        for m in re.finditer(r"<tspan([^>]*)>(.*?)</tspan>|([^<]+)", inner, re.S):
            if m[3] is not None:
                out.append(m[3]); continue
            ta = dict(_ATTR.findall(m[1]))
            dy += float(ta.get("dy", 0))
            st = [f"position:relative;top:{dy * sc:.2f}px"]
            if "fill" in ta: st.append(f"color:{ta['fill']}")
            if "font-weight" in ta: st.append(f"font-weight:{ta['font-weight']}")
            if "font-size" in ta: st.append(f"font-size:{float(ta['font-size']) * sc:.2f}px")
            if "dx" in ta: st.append(f"margin-left:{float(ta['dx']) * sc:.2f}px")
            out.append(f'<span style="{";".join(st)}">{m[2]}</span>')
        return f'<span style="{style}">{"".join(out)}</span>'

    def take(body, cx=0.0, cy=0.0, k=1.0):
        def one(m):
            if not _DEV.search(m[2]): return m[0]
            spans.append(text_html(m[1], m[2], cx, cy, k)); return ""
        return re.sub(r"<text([^>]*)>(.*?)</text>", one, body, flags=re.S)

    def group(m):
        cx, cy, k = float(m[1]), float(m[2]), float(m[3])
        return m[0][:m.start(4) - m.start(0)] + take(m[4], cx, cy, k) + "</g>"
    svg = re.sub(r'<g transform="translate\(([-\d.]+) ([-\d.]+)\) scale\(([\d.]+)\) translate\([^)]*\)">(.*?)</g>', group, svg, flags=re.S)
    svg = take(svg)
    if not spans: return svg
    return (f'<span style="position:relative;display:inline-block;width:{w:g}px;height:{h:g}px;line-height:0;vertical-align:top">'
            + svg + "".join(spans) + "</span>")


def localise(html_text, lang):
    """Hindi edition: translate the text (engine/i18n.py) and let every font fall back to Noto Serif Devanagari."""
    if lang == "en":
        return html_text
    import i18n
    html_text = i18n.tr_html(html_text, lang)
    html_text = re.sub(r"<svg\b.*?</svg>", lambda m: _svg_labels_to_html(m[0]), html_text, flags=re.S)
    dev = "'Noto Serif Devanagari'"
    html_text = re.sub(r"font-family:\s*([^;}\"]+)", lambda m: f"font-family: {m[1].strip()}, {dev}", html_text)
    html_text = re.sub(r'font-family="([^"]+)"', lambda m: f'font-family="{m[1]}, Noto Serif Devanagari"', html_text)
    html_text = html_text.replace('content: "Vedic Birth Chart Report"', 'content: "' + i18n.tr("Vedic Birth Chart Report", lang) + '"')
    return html_text.replace('<html>', f'<html lang="{lang}">', 1)


def build_pdf(chart, place="", logo_png=None, lang="en"):
    from weasyprint import HTML
    if logo_png is None and os.path.exists(LOGO_FALLBACK):
        with open(LOGO_FALLBACK, "rb") as f: logo_png = f.read()   # transparent gold logo, used as is
    elif logo_png:
        logo_png = clear_background(logo_png)
    logo_b64 = base64.b64encode(logo_png).decode() if logo_png else None
    return HTML(string=localise(build(chart, place, logo_b64), lang), base_url=HERE).write_pdf()
