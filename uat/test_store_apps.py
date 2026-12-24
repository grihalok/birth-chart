"""The app versions in the stores, driven against this engine (Step 4, 24 Dec 2026).

People keep an app version for weeks after a new one comes out, and those versions call the engine as it is today.
For every version in store-versions.json, its own app is built from the commit it was built from (a git worktree,
pointed at this engine) and a person's first visit is played through: the Panchang, every screen in the tab bar,
a chart cast and every chart tab under it. It fails if any call to the engine is refused, if the page throws an
error, or if a screen shows "undefined", "NaN" or "Invalid Date" (a field the old screen reads that is no longer sent).

The engine's own checks of the store versions' widgets are in tests/test_store_widgets.py.
"""
import json
import os
import subprocess
import sys

import pytest

from conftest import ENGINE_DIR, free_port, make_page, done, wait_up

HERE = os.path.dirname(os.path.abspath(__file__))
STORE = json.load(open(os.path.join(HERE, "..", "tests", "store", "store-versions.json")))
BROKEN = ("undefined", "NaN", "Invalid Date")


@pytest.fixture(scope="session")
def store_root():
    root = os.path.join(ENGINE_DIR, ".store")       # in .gitignore
    os.makedirs(os.path.join(root, "serve"), exist_ok=True)
    port = free_port()
    p = subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1"], cwd=os.path.join(root, "serve"),
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    url = f"http://127.0.0.1:{port}/"
    wait_up(url)
    yield root, url
    p.terminate()


def store_app(store_root, engine, s):
    """That version's app, built from its own commit and pointed at this engine."""
    root, url = store_root
    tree = os.path.join(root, s["version"])
    if not os.path.isdir(tree):
        r = subprocess.run(["git", "-C", ENGINE_DIR, "worktree", "add", "--force", "--detach", tree, s["commit"]], capture_output=True, text=True)
        if r.returncode:
            pytest.fail(f"{s['version']}: commit {s['commit'][:7]} not found (the build server needs the full history): {r.stderr[-300:]}")
    subprocess.run(["node", "build-www.mjs"], cwd=os.path.join(tree, "app"), env={**os.environ, "GL_API": engine}, check=True,
                   stdout=subprocess.DEVNULL)
    link = os.path.join(root, "serve", s["version"])
    if not os.path.exists(link):
        os.symlink(os.path.join(tree, "app", "www"), link)
    return f"{url}{s['version']}/"


def broken_text(page):
    return page.evaluate("""(words) => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) { const n = w.currentNode, p = n.parentElement;
        if (!p || p.closest('script,style,template')) continue;   // folded sections too: they open with a tap
        for (const x of words) if (new RegExp('\\\\b' + x + '\\\\b').test(n.data)) out.push(n.data.trim().slice(0, 80)); }
      return out; }""", list(BROKEN))


@pytest.mark.parametrize("platform", ["android", "ios"])
@pytest.mark.parametrize("s", STORE, ids=[s["version"] for s in STORE])
def test_store_version_works_with_this_engine(browser, coverage, store_root, engine, s, platform):
    url = store_app(store_root, engine, s)
    page = make_page(browser, coverage, "phone", native=True, platform=platform)
    calls, seen = [], {}
    page.on("response", lambda r: calls.append((r.status, r.request.method, r.url.split("?")[0])) if "/api/" in r.url else None)

    def look(where):
        page.wait_for_timeout(600)
        page.wait_for_load_state("networkidle")
        for t in broken_text(page):
            seen.setdefault(t, where)

    page.goto(url + "index.html")
    page.wait_for_selector("#scr-panchang.on #pj-out .card", timeout=30000)
    look("Panchang")
    screens = page.eval_on_selector_all(".appnav button[data-scr]", "bs => bs.map(b => b.dataset.scr)")
    assert "chart" in screens and "panchang" in screens, screens
    for name in screens:
        page.click(f'.appnav button[data-scr="{name}"]')
        page.wait_for_selector(f"#scr-{name}.on")
        look(f"{name} screen")
    # a chart cast on the phone's keypad, then every chart tab and sub-tab
    page.click('.appnav button[data-scr="chart"]')
    page.fill("#f-name", "Sample")
    page.click("#f-dd"); page.keyboard.type("01012000")
    page.click("#f-hh"); page.keyboard.type("1200")
    page.click('.ampm button[data-ap="pm"]')
    page.fill("#f-place", "delhi"); page.wait_for_selector("#suggest.open button"); page.click("#suggest button")
    page.click("#go")
    page.wait_for_selector("#result:not([hidden])", timeout=30000)
    look("chart")
    for g in page.eval_on_selector_all("#gnav [data-g]", "bs => bs.map(b => b.dataset.g)"):
        page.click(f'#gnav [data-g="{g}"]')
        subs = page.locator("#gnav [data-gs]").count()
        for i in range(max(subs, 1)):
            if subs:
                page.click(f'#gnav [data-gs="{i}"]')
            look(f"chart › {g} {i + 1}")
    # the Transit screen after a chart is cast (On My Natal Chart where the version has it)
    if "transit" in screens:
        page.click('.appnav button[data-scr="transit"]'); look("transit screen with a chart")
    done(page, coverage)

    refused = [c for c in calls if c[0] >= 400]
    assert calls, "no calls to the engine were seen"
    assert not refused, f"{s['version']} ({s['where']}): the engine refused {refused[:5]}"
    assert not seen, f"{s['version']} ({s['where']}): broken values on screen:\n" + "\n".join(f"  {w}: {t}" for t, w in list(seen.items())[:20])
