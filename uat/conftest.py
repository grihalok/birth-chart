"""UAT: user journeys in a real browser (Chromium), on computer and phone sizes, against this release's own code.

Starts the engine (api.py, which also serves the website front end in static/) and the phone app's web build
(app/build-www.mjs from the app branch, pointed at the same engine), then drives them like a person would.
Nothing outside this machine is called: other hosts are blocked. Front-end coverage is collected throughout
(jscov.py) and must reach 95% for the release to pass (90% until 24 Dec 2026).
"""
import json, os, re, socket, subprocess, sys, time, urllib.request

import pytest
from playwright.sync_api import sync_playwright

from jscov import JSCoverage

HERE = os.path.dirname(os.path.abspath(__file__))
ENGINE_DIR = os.environ.get("GL_ENGINE_DIR", os.path.dirname(HERE))
APP_DIR = os.environ.get("GL_APP_DIR", "")            # checkout of the app branch (v1.2); the app journeys need it
MIN_COVERAGE = float(os.environ.get("GL_MIN_JS_COVERAGE", "95"))   # every front-end script: 95% (Arcchit, 24 Dec 2026; 90% before)
# the app's main script holds most of the app: it must stay at 95% or above (Arcchit, 23 Dec 2026)
# The chart page (static/js/, eight parts since 23 Dec 2026; app.js before): all its parts together must reach 95%
# (Arcchit, 23 Dec 2026); each part is listed, and must reach the general minimum
PAGE = [f"js/{n}.js" for n in ("core", "charts", "panes", "jaimini", "kp", "transits", "pakshi", "render")]
PAGE_LABEL = "chart page (all parts)"
MIN_FOR = {PAGE_LABEL: 95.0, **{n: 95.0 for n in PAGE}, "app/i18n.js": 95.0}   # each part and Hindi too (Step 3, 24 Dec 2026)
# one code base (23 Dec 2026): a script the website and the app both load is one file, measured across both
SHARED = tuple(PAGE) + ("panchang-view.js", "panchang-page.js", "milan-view.js", "share-cards.js")

VIEWPORTS = {"computer": {"width": 1280, "height": 860}, "phone": {"width": 390, "height": 844}}
WEB_SCRIPTS = {f"web/{n}": rf"//127\.0\.0\.1:\d+/static/{re.escape(n)}" for n in (*PAGE, "panchang-view.js", "panchang-page.js", "web-milan.js", "milan-view.js", "share-cards.js")}
APP_SCRIPTS = {f"app/{n}": rf"/(?:__app__|__site__)/static/{re.escape(n)}" for n in
               (*PAGE, "app-shell.js", "ephemeris-view.js", "i18n.js", "panchang-view.js", "panchang-page.js",
                "milan-view.js", "share-cards.js", "yourday-view.js")}


def free_port():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p


def wait_up(url, timeout=60):
    t0 = time.time()
    while time.time() - t0 < timeout:
        try:
            urllib.request.urlopen(url, timeout=2); return
        except Exception:
            time.sleep(0.4)
    raise RuntimeError(f"{url} did not start")


@pytest.fixture(scope="session")
def engine():
    port = free_port()
    env = {**os.environ, "CORS_ORIGINS": "*"}
    p = subprocess.Popen([sys.executable, "-m", "uvicorn", "api:app", "--port", str(port)], cwd=ENGINE_DIR, env=env,
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    url = f"http://127.0.0.1:{port}"
    wait_up(url + "/")
    yield url
    p.terminate()


@pytest.fixture(scope="session")
def app_url(engine):
    if not APP_DIR:
        pytest.skip("GL_APP_DIR not set: the app journeys need the app branch checked out")
    app = os.path.join(APP_DIR, "app")
    subprocess.run(["node", "build-www.mjs"], cwd=app, env={**os.environ, "GL_API": engine}, check=True,
                   stdout=subprocess.DEVNULL)
    port = free_port()
    # served under /__app__/ so the app's scripts are told apart from the website's in the coverage
    root = os.path.join(app, ".uat-serve"); os.makedirs(root, exist_ok=True)
    link = os.path.join(root, "__app__")
    if not os.path.exists(link):
        os.symlink(os.path.join(app, "www"), link)
    # the same branch as a web page (the next website release): served beside it at /__app__/site/
    site = os.path.join(root, "__site__"); os.makedirs(site, exist_ok=True)
    for f in ("index.html", "panchang.html"):
        with open(os.path.join(APP_DIR, "static", f)) as a, open(os.path.join(site, f), "w") as b:
            b.write(a.read())
    if not os.path.exists(os.path.join(site, "static")):
        os.symlink(os.path.join(APP_DIR, "static"), os.path.join(site, "static"))
    p = subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1"], cwd=root,
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    url = f"http://127.0.0.1:{port}/__app__/"
    wait_up(url)
    yield url
    p.terminate()


@pytest.fixture(scope="session")
def app_site_url(app_url, engine):
    """The app branch's website pages; their /api calls go to the engine, as they do on navgraha.grihalok.com."""
    return {"url": app_url.replace("/__app__/", "/__site__/"), "engine": engine}


COV = JSCoverage({**WEB_SCRIPTS, **APP_SCRIPTS})


@pytest.fixture(scope="session")
def coverage():
    return COV


def pytest_sessionfinish(session, exitstatus):
    """The release gate: every front-end script must be at least 95% covered by the journeys (a missing one counts as 0)."""
    if session.config.option.collectonly or getattr(session.config.option, "keyword", ""):
        return                                  # a partial run (-k) is for working on tests, not for the gate
    if APP_DIR:
        COV.merge_same_files({n: [f"web/{n}", f"app/{n}"] for n in SHARED})
    rep = COV.report()
    page = [n if n in rep else f"web/{n}" for n in PAGE]
    if all(k in rep for k in page):
        rep[PAGE_LABEL] = COV.combined(page)
    with open(os.path.join(HERE, "js-coverage.json"), "w") as f:
        json.dump({"coverage": rep, "uncovered_lines": {k: COV.uncovered_lines(k, 400) for k in rep if k in COV.src},
                   "uncovered_spans": {k: COV.uncovered_spans(k) for k in rep if k in COV.src}}, f, indent=1)
    want = list(WEB_SCRIPTS) + (list(APP_SCRIPTS) if APP_DIR else [])
    want = [k for k in want if k in rep or k.split("/", 1)[-1] not in rep]        # merged scripts are listed once
    want += [n for n in SHARED if n in rep and n not in want]
    if PAGE_LABEL in rep: want.append(PAGE_LABEL)
    low = {k: rep.get(k, 0.0) for k in want if rep.get(k, 0.0) < (max(MIN_COVERAGE, MIN_FOR.get(k, 0)) if MIN_COVERAGE else 0)}
    tr = session.config.pluginmanager.get_plugin("terminalreporter")
    if tr:
        tr.write_sep("=", "front-end coverage (UAT)")
        for k in want:
            tr.write_line(f"{k:28s} {rep.get(k, 0.0):5.1f}%")
    if low:
        if tr:
            tr.write_line(f"FAILED: below {MIN_COVERAGE:.0f}% (each script 95%): {low}", red=True)
        session.exitstatus = 1


@pytest.fixture(scope="session")
def browser():
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        yield b
        b.close()


CAPACITOR_FAKE = """
window.__gl = {prefs: {}, shared: [], opened: [], notes: [], files: [], reviews: 0, listeners: {}};
window.Capacitor = {
  getPlatform: () => window.__gl_platform || 'android',
  isNativePlatform: () => true,
  Plugins: {
    Preferences: {
      get: async ({key}) => ({value: key in __gl.prefs ? __gl.prefs[key] : null}),
      set: async ({key, value}) => { __gl.prefs[key] = value; },
      remove: async ({key}) => { delete __gl.prefs[key]; },
      keys: async () => ({keys: Object.keys(__gl.prefs)}),
    },
    Share: { share: async (o) => { __gl.shared.push(o); } },
    Browser: { open: async (o) => { __gl.opened.push(o.url); } },
    App: {
      addListener: (ev, fn) => { (__gl.listeners[ev] = __gl.listeners[ev] || []).push(fn); return {remove(){}}; },
      getLaunchUrl: async () => (window.__gl_launch ? {url: window.__gl_launch} : null),
      getInfo: async () => ({version: '1.2.1', build: '106'}),
      exitApp: async () => { __gl.exited = true; },
    },
    LocalNotifications: {
      requestPermissions: async () => ({display: 'granted'}), checkPermissions: async () => ({display: 'granted'}),
      schedule: async (o) => { __gl.notes.push(...(o.notifications || [])); },
      cancel: async () => {}, getPending: async () => ({notifications: __gl.notes.map(n => ({id: n.id}))}),
    },
    Filesystem: { writeFile: async (o) => { __gl.files.push(o.path); return {uri: 'file:///' + o.path}; } },
    SplashScreen: { hide: async () => {} },
    InAppReview: { requestReview: async () => { __gl.reviews++; } },
  },
};
"""


def make_page(browser, coverage, viewport, native=False, platform="android", launch_url=None, lang=None):
    ctx = browser.new_context(viewport=VIEWPORTS[viewport], accept_downloads=True,
                              user_agent=None if viewport == "computer" else
                              "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36")
    # only this machine: every other host is refused, so nothing real is called
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "data:", "blob:")) else r.abort())
    if native:
        ctx.add_init_script(f"window.__gl_platform = {json.dumps(platform)}; window.__gl_launch = {json.dumps(launch_url)};" + CAPACITOR_FAKE)
    if lang:
        ctx.add_init_script(f"try {{ localStorage.setItem('gl-lang', {json.dumps(lang)}) }} catch (e) {{}}")
    page = ctx.new_page()
    page.set_default_timeout(15000)
    page.on("dialog", lambda d: d.accept())
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page._gl_errors = errors
    coverage.start(page)
    OPEN_PAGES.append((page, coverage))
    return page


# Every page a test opens hands in its coverage and its JavaScript errors when the test ends, whether or not the test
# calls done() (Step 3, 23 Dec 2026: three Transit tests had run without counting, because done() was left out).
OPEN_PAGES = []


@pytest.fixture(autouse=True)
def _hand_in_every_page():
    OPEN_PAGES.clear()
    yield
    left = [(p, c) for p, c in OPEN_PAGES if not getattr(p, "_gl_done", False)]
    OPEN_PAGES.clear()
    errs = []
    for page, cov in left:
        try:
            errs += _finish(page, cov)
        except Exception:
            pass
    assert not errs, f"JavaScript errors on the page: {errs[:3]}"


def _finish(page, coverage):
    page._gl_done = True
    coverage.collect(page)
    errs = page._gl_errors
    try:
        page.unroute_all(behavior="ignoreErrors"); page.context.unroute_all(behavior="ignoreErrors")
    except Exception:
        pass
    page.context.close()
    return errs


def done(page, coverage):
    """Ends a page now (the same happens by itself when the test ends)."""
    errs = _finish(page, coverage)
    assert not errs, f"JavaScript errors on the page: {errs[:3]}"


@pytest.fixture(params=list(VIEWPORTS))
def viewport(request):
    return request.param


# The Panchang's place and date box sits behind the compact header on phones (16 Dec 2026): these helpers use the
# header and its sheet when they are showing, and the box itself on wider screens.
def pj_ready(page):
    page.wait_for_selector("#pj-out .pj-head, #pj-out > .card > .loading")


def pj_sheet(page):
    pj_ready(page)
    if page.is_visible(".pj-bar") and not page.is_visible(".pj-tools"):
        page.click(".pj-bar .pj-mid")
        page.wait_for_selector(".pj-tools.pj-open")


def pj_go(page, which):
    pj_ready(page)
    if page.is_visible(".pj-bar"):
        if which == "today":
            if page.is_visible(".pj-tp"):
                page.click(".pj-tp")
            else:
                pj_sheet(page); page.click(".pj-foot [data-pj=today]")
        else:
            page.click(f".pj-bar [data-pj={which}]")
    else:
        page.click(f"#pj-{which}")


def pj_date(page, v):
    pj_ready(page)
    if page.is_visible(".pj-bar"):
        pj_sheet(page)
        y, m = map(int, v[:7].split("-"))
        for _ in range(24):
            if page.query_selector(f'.pj-grid button[data-v="{v}"]'):
                break
            cy, cm = page.evaluate("() => document.querySelector('.pj-grid button').dataset.v.slice(0, 7)").split("-")
            page.click(f'.pj-calh [data-n="{1 if (y, m) > (int(cy), int(cm)) else -1}"]')
        page.click(f'.pj-grid button[data-v="{v}"]')
    else:
        page.fill("#pj-day", v); page.dispatch_event("#pj-day", "change")
