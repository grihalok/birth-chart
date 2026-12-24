"""The home screen widgets of the app versions in the stores, read against this engine (Step 4, 24 Dec 2026).

A widget on a phone keeps calling /api/widget long after its app was built, and it cannot be changed until the
person updates the app. So for every version in tests/store/store-versions.json, the widgets' own data readers, as they were
built (copied into tests/store/<version>/), are checked against what the engine sends today:

- iPhone: Model.swift decodes the feed with Swift's Codable, which drops the whole feed (an empty widget) if one
  required field is missing, null or of another type. The structs are read from the file and every rule of that
  decoding is applied here: a field without "?" must be present and not null; Int must be a whole number.
- Android: the widgets read fields leniently (optString and the like), so a missing field shows as a blank. Every
  field name they read must still be in the feed.
"""
import json
import os
import re

import pytest

import api

HERE = os.path.dirname(os.path.abspath(__file__))
STORE = json.load(open(os.path.join(HERE, "store", "store-versions.json")))
VERSIONS = [s["version"] for s in STORE]
ME = "2000-01-01|12:00|Asia/Kolkata|28.6139|77.209"      # the public Sample chart, as the app shares My Chart


# ---------------------------------------------------------------- Swift's Codable, as far as Model.swift uses it
def swift_structs(src):
    """{name: (generic parameters, [(field, type)])} for every struct in the file, nested ones included."""
    out = {}
    for m in re.finditer(r"\bstruct\s+(\w+)\s*(?:<([^>]*)>)?\s*:[^{]*\{", src):
        i, depth = m.end(), 1
        while depth:
            depth += {"{": 1, "}": -1}.get(src[i], 0)
            i += 1
        body = src[m.end():i - 1]
        flat, d = [], 0                       # the struct's own lines, without the bodies of nested structs
        for ch in body:
            if ch == "{": d += 1
            elif ch == "}": d -= 1; continue
            if d == 0: flat.append(ch)
        flat = re.sub(r"//[^\n]*", "", "".join(flat))
        fields = re.findall(r"\b(?:let|var)\s+(\w+)\s*:\s*([^=;\n]+?)\s*(?:=[^;\n]*)?(?:;|\n|$)", flat)
        gen = [g.split(":")[0].strip() for g in (m.group(2) or "").split(",") if g.strip()]
        out[m.group(1)] = (gen, fields)
    return out


def split_args(s):
    parts, d, cur = [], 0, ""
    for ch in s:
        if ch == "<": d += 1
        if ch == ">": d -= 1
        if ch == "," and d == 0:
            parts.append(cur.strip()); cur = ""
        else:
            cur += ch
    return parts + [cur.strip()] if cur.strip() else parts


def decode(value, typ, structs, path, env=None):
    """Raises AssertionError where Swift's JSONDecoder would fail."""
    env = env or {}
    typ = typ.strip()
    if typ.endswith("?"):
        if value is None:
            return
        return decode(value, typ[:-1], structs, path, env)
    assert value is not None, f"{path}: missing or null, but required ({typ})"
    if typ in env:
        return decode(value, env[typ], structs, path)
    if typ.startswith("[") and typ.endswith("]"):
        assert isinstance(value, list), f"{path}: not a list"
        for k, v in enumerate(value):
            decode(v, typ[1:-1], structs, f"{path}[{k}]", env)
        return
    if typ == "String":
        assert isinstance(value, str), f"{path}: not text"; return
    if typ == "Int":
        assert isinstance(value, int) and not isinstance(value, bool), f"{path}: not a whole number ({value!r})"; return
    if typ == "Double":
        assert isinstance(value, (int, float)) and not isinstance(value, bool), f"{path}: not a number"; return
    if typ == "Bool":
        assert isinstance(value, bool), f"{path}: not true/false"; return
    name, args = (typ.split("<", 1)[0], split_args(typ.split("<", 1)[1][:-1])) if "<" in typ else (typ, [])
    assert name in structs, f"{path}: Model.swift type {name} not understood by this test"
    gen, fields = structs[name]
    inner = {g: env.get(a, a) for g, a in zip(gen, args)}
    assert isinstance(value, dict), f"{path}: not an object ({name})"
    for field, ftyp in fields:
        decode(value.get(field), ftyp, structs, f"{path}.{field}", inner)


@pytest.fixture(scope="module")
def feeds():
    from fastapi.testclient import TestClient
    c = TestClient(api.app)
    q = "/api/widget?lat=28.6139&lon=77.209&timezone=Asia/Kolkata"
    out = {}
    for name, extra in {"plain": "", "hindi": "&lang=hi", "bird": "&bird=Owl", "your day": "&bird=Owl&me=" + ME,
                        "tagged": "&app=1.4.2+ios+widget"}.items():
        r = c.get(q + extra)
        assert r.status_code == 200, (name, r.text[:200])
        out[name] = r.json()
    return out


def test_swift_reader_understands_the_model_files():
    """The struct reader above finds what it should (a check on the check)."""
    s = swift_structs(open(os.path.join(HERE, "store", VERSIONS[-1], "Model.swift")).read())
    assert dict(s["WData"][1])["days"] == "[WDay]" and dict(s["WDay"][1])["karana"] == "[Span]?"
    assert s["Halves"][0] == ["T"] and "Part" in s and dict(s["Part"][1])["house"] == "Int?"
    with pytest.raises(AssertionError, match="required"):
        decode({"timezone": "x", "days": [], "upcoming": None}, "WData", s, "feed")
    with pytest.raises(AssertionError, match="whole number"):
        decode({"start": "a", "end": "b", "nature": "good", "house": 2.5}, "Part", s, "part")


@pytest.mark.parametrize("version", VERSIONS)
def test_iphone_widgets_of_store_versions_read_todays_feed(version, feeds):
    structs = swift_structs(open(os.path.join(HERE, "store", version, "Model.swift")).read())
    for name, feed in feeds.items():
        decode(feed, "WData", structs, f"{version} feed ({name})")


ANDROID_LOCAL = {"CapacitorStorage", "feed", "feedAt", "feedPlace", "page", "at", "label", "place", "me", "lat", "lon"}   # the phone's own settings


def keys_in(v, out):
    if isinstance(v, dict):
        for k, x in v.items():
            out.add(k); keys_in(x, out)
    elif isinstance(v, list):
        for x in v:
            keys_in(x, out)
    return out


@pytest.mark.parametrize("version", VERSIONS)
def test_android_widgets_of_store_versions_find_their_fields(version, feeds):
    src = open(os.path.join(HERE, "store", version, "widget-java.txt")).read()
    read = set(re.findall(r'\.(?:opt|get|has)\w*\("([A-Za-z_]\w*)"', src)) - ANDROID_LOCAL
    sent = set()
    for f in feeds.values():
        keys_in(f, sent)
    assert read, "no field names found in the widget code"
    assert not read - sent, f"{version}: fields its Android widgets read that the engine no longer sends: {sorted(read - sent)}"


def test_engine_says_its_interface_version_and_counts_app_versions():
    from fastapi.testclient import TestClient
    c = TestClient(api.app)
    api.STATS["apps"].clear()
    r = c.get("/api/version")
    assert r.json()["engine"] == api.ENGINE_API and r.headers["x-navgraha-engine"] == str(api.ENGINE_API)
    apps = r.json()["apps"]                     # the update card's source: each store's live version and its link
    assert set(apps) == {"ios", "android"}
    for a in apps.values():
        assert re.match(r"^\d+\.\d+\.\d+$", a["version"]) and a["url"].startswith("https://") and a["new"]["en"] and len(a["new"]["hi"]) == len(a["new"]["en"])
    q = "/api/panchang?lat=28.6139&lon=77.209&timezone=Asia/Kolkata"
    c.get(q + "&app=1.4.2+ios")
    c.get(q, headers={"x-navgraha-app": "1.4.2 android"})
    c.get(q + "&app=1.4.2+ios")
    c.get(q + "&app=nonsense")                                                    # counted, but not by its text
    c.get(q, headers={"origin": "capacitor://localhost"})                         # an app before 1.4.2
    c.get("/api/widget?lat=28.6139&lon=77.209&timezone=Asia/Kolkata", headers={"user-agent": "Dalvik/2.1.0 (Linux; U; Android 14)"})
    c.get(q)                                                                       # the website: not an app
    c.get(q + "&app=1.4.2+ios", headers={"x-gl-test": "1"})                       # Arcchit's own tests: not counted
    c.get("/api/panchang?lat=28.6139&lon=77.209&timezone=Mars/Olympus&app=1.4.2+ios")   # refused: not counted
    (day, apps), = c.get("/api/stats").json()["apps"].items()
    assert apps == {"1.4.2 ios": 2, "1.4.2 android": 1, "other": 1, "older app": 1, "older widget": 1}


def test_test_copy_of_the_server_is_kept_out_of_search(monkeypatch):
    from fastapi.testclient import TestClient
    c = TestClient(api.app)
    assert "x-robots-tag" not in c.get("/api/version").headers
    monkeypatch.setattr(api, "STAGING", True)
    assert c.get("/api/version").headers["x-robots-tag"] == "noindex, nofollow"
    assert c.get("/").headers["x-robots-tag"] == "noindex, nofollow"


def test_one_link_opens_the_right_store():
    """navgraha.grihalok.com/get (24 Dec 2026), on every shared picture: iPhone to the App Store, Android to Google Play."""
    from fastapi.testclient import TestClient
    c = TestClient(api.app)
    go = lambda ua: c.get("/get", headers={"user-agent": ua}, follow_redirects=False)
    r = go("Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15")
    assert r.status_code == 302 and r.headers["location"].startswith("https://apps.apple.com/") and "id6843372918" in r.headers["location"]
    assert go("Mozilla/5.0 (iPad; CPU OS 19_0 like Mac OS X)").headers["location"].startswith("https://apps.apple.com/")
    assert go("Mozilla/5.0 (Linux; Android 15; SM-S938B) AppleWebKit/537.36").headers["location"].startswith("https://play.google.com/store/apps/details?id=com.grihalok.app")
    assert go("Mozilla/5.0 (Windows NT 10.0; Win64; x64)").headers["location"] == "https://www.grihalok.com/navgraha"
