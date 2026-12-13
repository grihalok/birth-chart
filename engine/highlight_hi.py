"""Hindi for the Day's Highlight and the Muhurta Chintamani yogas (12 Dec 2026).

The English sentences are built in highlight.py and classics.py from a few parts (how strong the day is, what it
suits, a good yoga, what to hold back and when). This file builds the same sentences in Hindi from the same parts,
so a Hindi reader gets the full reading and not a word-by-word swap. Names (tithis, nakshatras, yogas, muhurtas)
come from engine/i18n_hi.json, the word list the app and the PDF report already use.
"""
import json, os

try:
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "i18n_hi.json"), encoding="utf-8") as f:
        _D = json.load(f)
    _TERMS = {**_D.get("terms", {}), **_D.get("phrases", {})}
except Exception:
    _TERMS = {}

# names the word list does not carry
_TERMS.update({
    "Mrityu": "मृत्यु", "Krakacha": "क्रकच", "Samvartaka": "संवर्तक", "Dagdha": "दग्ध", "Vishakhya": "विषाख्य",
    "Hutashana": "हुताशन", "Dagdha Nakshatra": "दग्ध नक्षत्र", "Yamaghanta": "यमघंट", "Nindya": "निंद्य",
    "Siddha": "सिद्ध", "Vishkumbha": "विष्कम्भ", "Shoola": "शूल", "Bhadra": "भद्रा", "Varjyam": "वर्ज्यम्",
    "Rahu Kaal": "राहुकाल", "Yamaganda": "यमगण्ड", "Gulika": "गुलिक", "Abhijit Muhurta": "अभिजित मुहूर्त", "Abhijit Muhurat": "अभिजित मुहूर्त", "Dur Muhurat": "दुर्मुहूर्त",
    "Amrit": "अमृत", "Shubh": "शुभ", "Labh": "लाभ", "Choghadiya": "चौघड़िया",
    "Nanda": "नंदा", "Bhadra": "भद्रा", "Jaya": "जया", "Rikta": "रिक्ता", "Purna": "पूर्णा",
})

# Anandadi Yogas (14 Dec 2026): names as the Hindi tika gives them, with their meanings
ANANDADI_HI = ["आनन्द", "कालदण्ड", "धूम्र", "धाता", "सौम्य", "ध्वांक्ष", "केतु", "श्रीवत्स", "वज्र", "मुद्गर", "छत्र", "मित्र",
               "मानस", "पद्म", "लुम्ब", "उत्पात", "मृत्यु", "काण", "सिद्धि", "शुभ", "अमृत", "मुसल", "गद", "मातंग", "रक्ष",
               "चर", "सुस्थिर", "प्रवर्धमान"]
ANANDADI_MEANING_HI = ["आनंद", "काल का दण्ड", "धुआँ", "सृष्टिकर्ता", "सौम्य", "कौआ", "ध्वजा", "सौभाग्य चिह्न", "वज्र",
                       "मुद्गर", "छत्र", "मित्र", "मन का", "कमल", "लटकन", "उत्पात", "मृत्यु", "एकाक्ष", "सिद्धि", "शुभ",
                       "अमृत", "मूसल", "गदा", "हाथी", "राक्षस", "चलायमान", "स्थिर", "सदा बढ़ने वाला"]
_EN28 = ["Ananda", "Kaladanda", "Dhumra", "Dhata", "Saumya", "Dhvanksha", "Ketu", "Shrivatsa", "Vajra", "Mudgara",
         "Chhatra", "Mitra", "Manasa", "Padma", "Lumba", "Utpata", "Mrityu", "Kana", "Siddhi", "Shubha", "Amrita",
         "Musala", "Gada", "Matanga", "Raksha", "Chara", "Susthira", "Pravardhamana"]
for _e, _h in zip(_EN28, ANANDADI_HI):
    _TERMS.setdefault(_e, _h)
_TERMS.setdefault("Abhijit", "अभिजित")
_TERMS.setdefault("Anandadi", "आनन्दादि")


def name(s):
    """a name, or a name made of several known words ("Krishna Chaturdashi", "Uttara Ashadha Yoga")"""
    if s in _TERMS:
        return _TERMS[s]
    if s.endswith(" Yoga") and s[:-5] in _TERMS:
        return _TERMS[s[:-5]] + " योग"
    words = s.split(" ")
    if all(w in _TERMS for w in words):
        return " ".join(_TERMS[w] for w in words)
    return s


def t12(t):
    h = t.hour % 12 or 12
    return f"{h}:{t.minute:02d} {'पूर्वाह्न' if t.hour < 12 else 'अपराह्न'}"


def span(a, b):
    sa, sb = t12(a), t12(b)
    if sa.split(" ")[1] == sb.split(" ")[1]:
        return f"{sa.split(' ')[0]}–{sb}"
    return f"{sa}–{sb}"


def listing(xs):
    if not xs: return ""
    if len(xs) == 1: return xs[0]
    return ", ".join(xs[:-1]) + " और " + xs[-1]


# what a stretch of the day suits (highlight.py NAK_ITEMS, TITHI_ITEMS, YOGA_ITEMS)
ITEM = {
    "anything meant to last": "स्थायी कार्य", "travel": "यात्रा", "buying vehicles": "वाहन खरीदना", "trade": "व्यापार",
    "learning": "विद्या", "short trips": "छोटी यात्रा", "music": "संगीत", "new clothes": "नए वस्त्र पहनना",
    "friendships": "मित्रता", "routine work": "नियमित कार्य", "new beginnings": "नए आरंभ", "sowing": "बुआई",
    "going public": "सार्वजनिक घोषणा", "family matters": "पारिवारिक कार्य", "investments": "निवेश",
    "clearing out": "निपटारा", "purification": "शुद्धि", "study": "अध्ययन", "romance": "प्रेम संबंध",
    "construction": "निर्माण", "property": "संपत्ति", "worship": "पूजा", "sadhana": "साधना", "contemplation": "चिंतन",
    "tackling obstacles": "बाधाओं का सामना", "outreach": "जनसंपर्क", "public work": "सार्वजनिक कार्य", "exams": "परीक्षा",
    "interviews": "साक्षात्कार", "charity": "दान", "fasting": "उपवास", "spiritual practice": "आध्यात्मिक साधना",
    "Pitru rites": "पितृ कर्म", "meditation": "ध्यान", "overcoming obstacles": "बाधाओं पर विजय",
    "winning goodwill": "सद्भाव पाना", "health matters": "स्वास्थ्य संबंधी कार्य", "the arts": "कला",
    "business": "व्यवसाय", "patient, steady work": "धैर्य से होने वाले कार्य", "growth": "वृद्धि",
    "lasting gains": "स्थायी लाभ", "public appearances": "सार्वजनिक उपस्थिति", "enterprise": "उद्यम",
    "marriage talks": "विवाह की बात", "specialist skills": "विशेष कौशल", "finishing tasks": "कार्य पूरे करना",
    "wealth": "धन", "public speaking": "सार्वजनिक भाषण", "scholarship": "विद्वत्ता", "negotiation": "बातचीत",
}
items = lambda xs: [ITEM.get(x, x) for x in xs]

PART = {"day": "दिन", "morning": "पूर्वाह्न", "afternoon": "अपराह्न"}

LIFT_LINE = {"Ravi Yoga": "रवि योग चल रहा है, जो दिन के छोटे दोषों को दूर करता है।",
             "Sarvartha Siddhi Yoga": "सर्वार्थ सिद्धि योग चल रहा है: इस समय आरंभ किया कार्य सफल होता है।",
             "Amrit Siddhi Yoga": "अमृत सिद्धि योग इस समय आरंभ किए कार्य को आशीर्वाद देता है।",
             "Siddha Yoga": "आज सिद्ध योग है: जो आरंभ होगा, वह पूर्ण होगा।"}

WHAT = {"new starts": "नए कार्य", "big decisions": "बड़े निर्णय", "major decisions": "महत्वपूर्ण निर्णय",
        "worldly beginnings": "सांसारिक आरंभ", "material undertakings": "भौतिक उपक्रम", "new work": "नए कार्य",
        "new beginnings": "नए आरंभ", "ceremonies, marriage and the arts": "संस्कार, विवाह और कला",
        "celebrations, Griha Pravesh or the arts": "उत्सव, गृह प्रवेश या कला", "quick-exit deals": "जल्द निकलने वाले सौदे",
        "permanent commitments": "स्थायी प्रतिबद्धताएँ", "heavy, permanent ventures": "भारी, स्थायी उपक्रम",
        "confrontation": "टकराव", "extreme actions": "अतिवादी कदम"}


def headline(best, part):
    p = PART[part]
    if best >= 5: return f"उत्तम {p}"
    if best == 4: return f"शुभ {p}"
    if best == 3: return f"मिश्रित {p}"
    if best == 2: return "संभलकर चलने का दिन"
    return "नियमित कार्यों का दिन"


def body1(best, its):
    s = listing(items(its))
    if best >= 4: return f"{s} के लिए शुभ।" if s else "अधिकांश कार्यों के लिए शुभ।"
    if best == 3: return f"फिर भी {s} के लिए ठीक।" if s else "नियमित कार्य ही करें।"
    if best == 2: return f"{s} तक ही सीमित रहें।" if s else "नियमित कार्य ही करें।"
    return f"{s} के लिए भी उपयुक्त।" if s else "महत्वपूर्ण कार्य किसी और दिन के लिए रखें।"


def scope(kind, a, b):
    if kind == "today": return "आज"
    if kind == "until": return f"{t12(b)} तक"
    if kind == "from": return f"{t12(a)} से"
    return f"{t12(a)} से {t12(b)} तक"


def hold(s2):
    """the sentence on what to hold back; s2 is the plain record highlight.py keeps of the English sentence"""
    if not s2:
        return ""
    if s2[0] == "sankranti":
        return "आज संक्रांति है, सूर्य राशि बदल रहा है, इसलिए नए आरंभ किसी और दिन के लिए रखें।"
    if s2[0] in ("kshaya", "vriddhi"):
        kind = "क्षय" if s2[0] == "kshaya" else "वृद्धि"
        return f"आज {name(s2[1])} {kind} तिथि है, इसलिए नए आरंभ किसी और दिन के लिए रखें।"
    _, kind, a, b, what, reason, vara = s2
    sc = scope(kind, a, b)
    if vara:
        w = WHAT.get(what, what)
        return f"आज {w} का दिन नहीं है।" if kind == "today" else f"{sc} {w} अलग रखें।"
    rs = f" ({'भद्रा' if reason == 'Bhadra' else name(reason)})" if reason else ""
    if what == "starting anything new":
        return f"{sc} कुछ भी नया आरंभ न करें{rs}।"
    return f"{sc} {WHAT.get(what, what)} टालें{rs}।"


def why(label):
    return " · ".join(name(x) for x in label.split(" · "))


def keep_name(w):
    if w == "Paksharandhra": return "तिथि की आरंभिक घटियाँ"
    if w.endswith(" Yoga, first half"): return name(w[:-len(" Yoga, first half")]) + " योग, पूर्वार्ध"
    if w.endswith(" Yoga, opening ghatis"): return name(w[:-len(" Yoga, opening ghatis")]) + " योग, आरंभिक घटियाँ"
    return name(w)


# ---------------------------------------------------------------- Muhurta Chintamani yogas (classics.py)
ABOUT = {
    "Siddha Yoga": "वार और तिथि का वर्ग अनुकूल हैं: आरंभ किया कार्य पूर्ण होता है।",
    "Mrityu Yoga": "वार और तिथि का ऐसा मेल जिसे ग्रंथ नए कार्य के लिए घातक कहता है। शुभ आरंभ इससे बाहर रखें।",
    "Dagdha Nakshatra": "यह वार इस नक्षत्र को शुभ कार्य के लिए दग्ध करता है।",
    "Krakacha Yoga": "आरी: शुभ कार्य के लिए वार और तिथि के सबसे बुरे मेलों में से एक।",
    "Samvartaka Yoga": "वार और तिथि का ऐसा मेल जो शुभ कार्य के लिए त्याज्य है।",
    "Dagdha Yoga": "वार और तिथि का दग्ध मेल: शुभ कार्य टाला जाता है।",
    "Vishakhya Yoga": "वार और तिथि का विष मेल: शुभ कार्य टाला जाता है।",
    "Hutashana Yoga": "वार और तिथि का अग्नि मेल: शुभ कार्य टाला जाता है।",
    "Yamaghanta Yoga": "वार और नक्षत्र का ऐसा मेल जो शुभ कार्य के लिए, और विशेषकर यात्रा के लिए, त्याज्य है।",
    "Nindya Yoga": "तिथि और नक्षत्र का ऐसा मेल जिसे ग्रंथ शुभ कार्य के लिए निंद्य कहता है।",
}


def cy_name(n):
    if " Yoga (Anandadi)" in n:
        return cy_name(n.replace(" Yoga (Anandadi)", " Yoga")).replace(" योग", " योग (आनन्दादि)", 1)
    if n.endswith(", opening ghatis"):
        base = n[:-len(", opening ghatis")]
        return (name(base[:-5]) + " योग" if base.endswith(" Yoga") else name(base)) + ", आरंभिक घटियाँ"
    if n.endswith(" Yoga, first half"):
        return name(n[:-len(" Yoga, first half")]) + " योग, पूर्वार्ध"
    return name(n)


def cy_why(rec):
    """rec: the plain record classics.py keeps of its English 'why'"""
    k = rec[0]
    if k == "vara_tithi":
        _, vara, short, g = rec
        return f"{name(vara)} और {name(short)}" + (f", {name(g)} तिथि" if g else "")
    if k == "pair":
        return f"{name(rec[1])} और {name(rec[2])}"
    if k == "randhra":
        return f"पक्षरंध्र तिथि: इसकी पहली {rec[1]} घटियाँ वर्जित, शेष ठीक"
    if k == "all":
        return "पूरा योग शुभ कार्य के लिए वर्जित; मध्याह्न के बाद ग्रंथ इसकी अनुमति देता है"
    if k == "half":
        return "इसका पूर्वार्ध वर्जित"
    if k == "ghatis":
        return f"इसकी पहली {rec[1]} घटियाँ वर्जित"
    if k in ("anandadi", "anandadi_g"):
        i = rec[3]
        t = f"{name(rec[1])} और {name(rec[2])}: आनन्दादि योग, 28 में से {i + 1}वाँ, \u201c{ANANDADI_MEANING_HI[i]}\u201d"
        if k == "anandadi_g":
            t += f"। इसकी पहली {rec[4]} घटि{'याँ' if rec[4] > 1 else ''} वर्जित, शेष ठीक"
        return t
    return ""
