"""Builds the translation files from the word lists in this folder:
static/i18n/hi.js (the phone app) and engine/i18n_hi.json (the server: PDF report and widgets).
Run from the repository root: python3 i18n/build_i18n.py"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hi_terms as T, hi_ui as U, hi_report as R

terms = {}
for d in (T.PLANETS, T.SIGNS, T.NAKSHATRAS, T.TITHIS, T.YOGAS, T.KARANAS, T.WEEKDAYS, T.CIVIL_MONTHS, T.TAMIL,
          T.SAMVATSARAS, T.RITU, T.CHOGHADIYA, T.YOGINIS, T.AVAKHADA, T.DEITIES, T.MUHURTA, T.VARGAS, T.KARAKAS,
          T.DIGNITY, T.BALA, T.DASHA, T.MISC_TERMS, U.LABELS):
    terms.update(d)
fest = dict(T.FESTIVALS)
for k, v in T.EKADASHI_NAMES.items():
    fest[f"{k} Ekadashi"] = f"{v} एकादशी"
    fest[f"Gauna {k} Ekadashi"] = f"गौण {v} एकादशी"
for k, v in T.SIGNS.items():
    fest[f"{k} Sankranti"] = f"{v} संक्रांति"
for k, v in T.MONTHS.items():
    fest[f"{k} Purnima"] = f"{v} पूर्णिमा"
    fest[f"{k} Amavasya"] = f"{v} अमावस्या"
abbr = {}
for d in (T.PLANET_ABBR, T.SIGN_ABBR, T.NAK_ABBR, T.KARAKA_ABBR):
    abbr.update(d)
abbr.update(R.ABBR)
abbr.update(U.ASPECT_ABBR)
abbr.update({f"A{i}": f"आ{i}" for i in range(1, 13)})
abbr.update({"(R)": "(व)", "R": "व", "SR": "स्त.व.", "SD": "स्त.मा.", "AL": "आल", "UL": "उल", "A2": "आ2", "Ti": "ति", "Nk": "न",
             "Yo": "यो", "Ka": "क", "Va": "वा"})
data = {"lang": "hi", "name": "हिन्दी", "phrases": {**U.PHRASES, **R.PHRASES, **fest}, "terms": terms, "abbr": abbr,
        "months": T.MONTHS, "wd": T.WEEKDAY_ABBR, "hoda": T.HODA_DEV,
        "naks": [k for k in T.NAKSHATRAS if "." not in k][:27]}
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.makedirs(os.path.join(root, "static", "i18n"), exist_ok=True)
with open(os.path.join(root, "static", "i18n", "hi.js"), "w", encoding="utf-8") as f:
    f.write("/* NavGraha Hindi word list, built by i18n/build_i18n.py; do not edit here. */\n"
            "(window.GL_I18N_DATA = window.GL_I18N_DATA || {}).hi = " + json.dumps(data, ensure_ascii=False) + ";\n")
with open(os.path.join(root, "engine", "i18n_hi.json"), "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False)
print("phrases", len(data["phrases"]), "terms", len(terms), "abbr", len(abbr))
