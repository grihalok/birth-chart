"""Translation for the server's own outputs (PDF report, widget feed). Same word list and rules as the phone
app (static/i18n.js); the lists live in i18n/*.py and are built into engine/i18n_<lang>.json."""
import json, os, re
from functools import lru_cache

HERE = os.path.dirname(os.path.abspath(__file__))
LANGS = ("en", "hi")


@lru_cache(maxsize=None)
def _data(lang):
    with open(os.path.join(HERE, f"i18n_{lang}.json"), encoding="utf-8") as f:
        d = json.load(f)
    terms = dict(d["terms"])
    for k, v in d["phrases"].items():
        if len(k) <= 40 and k not in terms:
            terms[k] = v
    keys = sorted(terms, key=len, reverse=True)
    d["_lc"] = {k.lower(): v for k, v in terms.items()}
    d["_terms"] = terms
    d["_term_re"] = re.compile(r"(^|[^A-Za-z])(" + "|".join(map(re.escape, keys)) + r")(?![A-Za-z])")
    d["_month_re"] = re.compile(r"(^|[^A-Za-z])(" + "|".join(d["months"]) + r")(?= \((?:Purnimanta|Amanta)\)| Purnima| Amavasya)")
    return d


_RULES = [
    (r"^(Ruling|Dying) bird (\w+)$", lambda m, c: ("शासक पक्षी " if m[1] == "Ruling" else "मरण पक्षी ") + c(m[2])),
    (r"^(Sunrise|Sunset|Next sunrise) (\d{1,2}:\d\d(?: [ap]m)?)$", lambda m, c: c(m[1]) + " " + m[2]),
    (r"^(\d+)(?:st|nd|rd|th) hora of the day$", lambda m, c: f"दिन की {m[1]}वीं होरा"),
    (r"^(\d+)(?:st|nd|rd|th) hora$", lambda m, c: f"{m[1]}वीं होरा"),
    (r"^(\d+)(?:st|nd|rd|th) year$", lambda m, c: f"{m[1]}वाँ वर्ष"),
    (r"^(\d+)(?:st|nd|rd|th)$", lambda m, c: f"{m[1]}वाँ"),
    (r"^(\d+)y$", lambda m, c: f"{m[1]} वर्ष"),
    (r"^(?:until|till) (.+)$", lambda m, c: f"{c(m[1])} तक"),
    (r"^to (\d.*)$", lambda m, c: f"{m[1]} तक"),
    (r"^at ([A-Z].+)$", lambda m, c: f"{c(m[1])} पर"),
    (r"^in ([A-Z].+)$", lambda m, c: f"{c(m[1])} में"),
    (r"^house (\d+)$", lambda m, c: f"भाव {m[1]}"),
    (r"^lord (.+)$", lambda m, c: f"स्वामी {c(m[1])}"),
    (r"^balance (\w+) (.+)$", lambda m, c: f"शेष {c(m[1])} {c(m[2])}"),
    (r"^ruled by (.+)$", lambda m, c: f"स्वामी {c(m[1])}"),
    (r"^([\d.]+)% left$", lambda m, c: f"{m[1]}% शेष"),
    (r"^(\d\d?:\d\d) hrs$", lambda m, c: f"{m[1]} बजे"),
    (r"^Born (.+) at (\d\d?:\d\d) (am|pm)$", lambda m, c: f"जन्म: {c(m[1])}, {m[2]} {'पूर्वाह्न' if m[3] == 'am' else 'अपराह्न'}"),
    (r"^Prepared on (.+)$", lambda m, c: f"तैयार: {c(m[1])}"),
    (r"^As on (.+)\. Current periods are highlighted\.$", lambda m, c: f"{c(m[1])} के अनुसार। वर्तमान अवधियाँ चिह्नित हैं।"),
    (r"^Antardashas in the (\w+) Mahadasha$", lambda m, c: f"{c(m[1])} महादशा में अंतर्दशाएँ"),
    (r"^The chart read from the Moon in (\w+)$", lambda m, c: f"{c(m[1])} में स्थित चंद्र से पढ़ी गई कुंडली"),
    (r"^Graha yuddha with (\w+) \((won|lost)\)$", lambda m, c: f"{c(m[1])} से ग्रह युद्ध ({'विजयी' if m[2] == 'won' else 'पराजित'})"),
    (r"^(\w+ and \w+(?:, \w+ and \w+)*)\.$",
     lambda m, c: ", ".join(" और ".join(c(x) for x in pair.split(" and ")) for pair in m[1].split(", ")) + "।"),
    (r"^(\w+ \d{4}) to (\w+ \d{4})$", lambda m, c: f"{c(m[1])} से {c(m[2])} तक"),
    (r"^(Jupiter|Saturn|Rahu|Ketu) in (\w+)$", lambda m, c: f"{c(m[1])} {c(m[2])} में"),
    (r"^Navamsa read from the Karakamsha, (\w+)$", lambda m, c: f"कारकांश {c(m[1])} से पढ़ा गया नवमांश"),
    (r"^In the Sripati system each house is measured from the actual degree of the Lagna and of the Midheaven \(here (.+?)\)\. The span",
     lambda m, c: f"श्रीपति पद्धति में हर भाव लग्न और दशम (यहाँ {c(m[1])}) के वास्तविक अंश से मापा जाता है। दोनों के बीच का भाग तीन बराबर भागों में बँटता है, और हर भाव दो भाव मध्यों के बीच से आरंभ होता है। राशि की सीमा के पास का ग्रह इसलिए यहाँ पूर्ण राशि कुंडली से अलग भाव में पड़ सकता है, और यह अंतर विश्लेषण में ध्यान देने योग्य है।"),
    (r"^The Vimshottari system divides a life of 120 years into periods ruled by the nine grahas, beginning from the nakshatra of the Moon at birth\. The Moon in (.+?) places the start of life in the period of (\w+)\.",
     lambda m, c: f"विंशोत्तरी पद्धति 120 वर्ष के जीवन को नौ ग्रहों की अवधियों में बाँटती है, जन्म के समय चंद्र के नक्षत्र से आरंभ करके। {c(m[1])} में चंद्र जीवन का आरंभ {c(m[2])} की अवधि में रखता है। हर महादशा अपने ग्रह के विषयों को आगे लाती है, और उसके भीतर की अंतर्दशाएँ सूक्ष्म बदलाव लाती हैं। वर्तमान अवधि चिह्नित है।"),
    (r"^Read the chart like the birth chart: the top diamond is the Lagna \((\w+)\)",
     lambda m, c: f"इसे जन्म कुंडली की तरह पढ़ें: ऊपर का केंद्र लग्न ({c(m[1])}) है और सुनहरी संख्याएँ राशियाँ हैं। हर भाव में बड़ी संख्या उस राशि को मिले बिंदु हैं।"),
]
_RULES = [(re.compile(a), b) for a, b in _RULES]


def core(t, lang):
    if lang == "en" or not re.search(r"[A-Za-z]", t):
        return t
    D = _data(lang)
    if t in D["phrases"]:
        return D["phrases"][t]
    if t in D["abbr"]:
        return D["abbr"][t]
    if t.isupper() and len(t) > 3 and t.lower() in D["_lc"]:          # headings set in capitals
        return D["_lc"][t.lower()]
    c = lambda x: core(x, lang)
    if t.isupper() and len(t) > 3:                                   # headings in capitals: look up piece by piece
        return " · ".join(D["_lc"].get(x.lower(), x) for x in t.split(" · "))
    if t.startswith("· "):
        return "· " + core(t[2:], lang)
    for rx, fn in _RULES:
        m = rx.match(t)
        if m:
            return fn(m, c)
    if " · " in t:
        return " · ".join(c(x) for x in t.split(" · "))
    toks = t.split(" ")
    if len(toks) <= 4 and all(D["abbr"].get(x.rstrip("*")) or re.fullmatch(r"\(\d+\)", x) for x in toks):
        return " ".join(D["abbr"].get(x.rstrip("*"), x) + ("*" if x.endswith("*") else "") for x in toks)
    out = D["_month_re"].sub(lambda m: m[1] + D["months"][m[2]], t)
    out = D["_term_re"].sub(lambda m: m[1] + D["_terms"][m[2]], out)
    out = re.sub(r"\b(\d+)y\b", r"\1 वर्ष", out)
    out = re.sub(r"\b(\d+)m\b", r"\1 माह", out)
    out = re.sub(r"\b(\d+)d\b", r"\1 दिन", out)
    return re.sub(r"\b(\d+)(?:st|nd|rd|th)\b", r"\1वाँ", out)


def tr(s, lang):
    """Translate one piece of text, keeping its surrounding spaces."""
    if lang == "en" or not s or not re.search(r"[A-Za-z]", s):
        return s
    m = re.match(r"^(\s*)(.*?)(\s*)$", s, re.S)
    return m[1] + ampm(core(re.sub(r"\s+", " ", m[2]), lang)) + m[3]


def ampm(s):
    """12-hour times in Hindi: "7:04 am" -> "7:04 पूर्वाह्न", "7:19 pm" -> "7:19 अपराह्न"."""
    return re.sub(r"\b(\d{1,2}:\d{2}(?::\d{2})?) (am|pm)\b", lambda m: f"{m[1]} {'पूर्वाह्न' if m[2] == 'am' else 'अपराह्न'}", s)


_TAG_TEXT = re.compile(r">([^<>]+)<")


def tr_html(html_text, lang):
    """Translate the text between tags of an HTML document (style and script blocks untouched)."""
    if lang == "en":
        return html_text
    D = _data(lang)
    def hoda(m):
        try:
            return f'{m[1]}>{D["hoda"][D["naks"].index(m[2])][int(m[3]) - 1]}<'
        except (ValueError, IndexError):
            return m[0]
    html_text = re.sub(r'''(data-hoda=["']([^,"']+),(\d)["'])>[^<]*<''', hoda, html_text)
    parts = re.split(r"(<style.*?</style>|<script.*?</script>)", html_text, flags=re.S)
    import html as H
    for i in range(0, len(parts), 2):
        parts[i] = _TAG_TEXT.sub(lambda m: ">" + H.escape(tr(H.unescape(m[1]), lang), quote=False) + "<", parts[i])
    return "".join(parts)


def tr_obj(o, lang, keys=("name", "lord", "month_purnimanta", "month_amanta", "weekday", "paksha", "moon_sign")):
    """Translate the named string fields anywhere inside a JSON-like object."""
    if lang == "en":
        return o
    if isinstance(o, list):
        return [tr_obj(x, lang, keys) for x in o]
    if isinstance(o, dict):
        months = _data(lang)["months"]
        return {k: (months.get(v, v) if k.startswith("month_") and isinstance(v, str) else
                    tr(v, lang) if k in keys and isinstance(v, str) else tr_obj(v, lang, keys)) for k, v in o.items()}
    return o
