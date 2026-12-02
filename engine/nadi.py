"""Nadi (Naadi) progression of Jupiter, Saturn, Rahu and Ketu.

Rules as the reference software prints them (Naadi progression breakdown, 2 Dec 2026):
- Major progression: one sign per full period T (Jupiter 4332.339825 d, Saturn 10759.0962 d, Rahu/Ketu 6793.5 d).
- Sub progression: one sign per T / 12; it restarts from the Major's sign whenever a new Major begins.
- Opening balance: direct planet T x (30 - natal degree) / 30, forward;
  natal-retrograde planet and the nodes T x natal degree / 30, backward through the natal sign.
- Natal-retrograde Jupiter/Saturn: backward to 0 deg of the natal sign, then the natal sign and all later
  signs forward ("special retrogression rules" off). Rahu and Ketu go backward throughout (Ketu = Rahu + 180).
- In the opening (part) period the Sub position follows from the natal degree, as if the Major had started
  T x (elapsed fraction) before birth.
- Runs 120 years after birth; no progression before birth.
"""
from datetime import timedelta

T = {"Jupiter": 4332.339825, "Saturn": 10759.0962, "Rahu": 6793.5, "Ketu": 6793.5}
SPAN_YEARS = 120
SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra",
         "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"]
FMT = "%Y-%m-%dT%H:%M:%S"


def _subs(sign, step, t0, full, first_from=0.0, birth=None):
    """12 sub periods of a Major starting at instant t0 (virtual start for the opening Major)."""
    out, sub = [], full / 12
    for k in range(12):
        a, b = t0 + timedelta(days=k * sub), t0 + timedelta(days=(k + 1) * sub)
        if birth and b <= birth: continue
        out.append({"sign": SIGNS[(sign + step * k) % 12], "start": max(a, birth or a).strftime(FMT),
                    "end": b.strftime(FMT), "partial": bool(birth and a < birth)})
    return out


def progress(name, lon, retro, birth):
    full = T[name]
    s, d = int(lon // 30), lon % 30
    end_all = birth + timedelta(days=SPAN_YEARS * 365.25)
    majors = []
    if name in ("Rahu", "Ketu"):
        steps = [(s, -1, d / 30)]          # backward: natal sign first, part already gone = 30 - d
        rule = "Rahu and Ketu progress backward throughout life."
    elif retro:
        steps = [(s, -1, d / 30)]
        rule = "Natal retrograde: backward to 0 deg of the natal sign, then natal sign and later signs forward."
    else:
        steps = [(s, +1, (30 - d) / 30)]
        rule = "Natal direct planet progresses forward throughout."
    sign, step, frac = steps[0]
    t = birth
    first = True
    while t < end_all:
        length = full * frac if first else full
        virt = t - timedelta(days=full - length)            # where the Major would have begun
        end = t + timedelta(days=length)
        majors.append({"sign": SIGNS[sign], "direction": "forward" if step > 0 else "backward",
                       "start": t.strftime(FMT), "end": end.strftime(FMT), "partial": first,
                       "subs": _subs(sign, step, virt, full, birth=birth if first else None)})
        t, first = end, False
        if name not in ("Rahu", "Ketu") and retro and step < 0:
            step = +1                                        # natal sign again, now forward
        else:
            sign = (sign + step) % 12
    return {"natal": f"{SIGNS[s]} {int(d):02d}°{int(d % 1 * 60):02d}'", "full_major_days": full,
            "full_sub_days": full / 12, "rule": rule, "majors": majors}


def nadi_progression(bodies, birth):
    """bodies: name -> (sidereal longitude, retrograde). birth: local naive datetime."""
    return {"method": "Major: 1 sign per T; Sub: 1 sign per T/12, restarting with each Major; opening balance "
                      "by natal degree; 120 years from birth",
            "grahas": {p: progress(p, bodies[p][0], bodies[p][1] and p not in ("Rahu", "Ketu"), birth)
                       for p in ("Jupiter", "Saturn", "Rahu", "Ketu")}}


def position_at(g, when):
    """Progressed Major and Sub sign/degree at a local datetime (for checks and the summary)."""
    from datetime import datetime
    w = when.strftime(FMT)
    mj = next(m for m in g["majors"] if m["start"] <= w < m["end"])
    def deg(row, span):
        a = datetime.strptime(row["start"], FMT); b = datetime.strptime(row["end"], FMT)
        f = 1 - (b - when).total_seconds() / 86400 / span          # fraction of a full span done
        x = f * 30 if row.get("direction", mj["direction"]) == "forward" else 30 - f * 30
        return x
    sb = next(x for x in mj["subs"] if x["start"] <= w < x["end"])
    full = g["full_major_days"]
    return {"major": (mj["sign"], deg(mj, full), mj["direction"], mj["start"], mj["end"]),
            "sub": (sb["sign"], deg(sb, full / 12), mj["direction"], sb["start"], sb["end"])}
