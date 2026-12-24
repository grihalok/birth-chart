"""UAT on the phone app's screens (the app's web build, with the phone's native parts stood in for)."""
import json

import pytest

from conftest import make_page, done, pj_sheet, pj_go, pj_date
from test_web import explore, panchang_journey, panchang_failure

PHONE = "phone"


def open_app(browser, coverage, app_url, viewport=PHONE, platform="android", launch_url=None, prefs=None, saved=None, lang=None):
    page = make_page(browser, coverage, viewport, native=True, platform=platform, launch_url=launch_url)
    if prefs:
        page.add_init_script(f"Object.assign(window.__gl.prefs, {json.dumps(prefs)});")
    if saved is not None:
        page.add_init_script(f"try {{ localStorage.setItem('gl-saved', {json.dumps(json.dumps(saved))}) }} catch (e) {{}}")
    if lang:
        page.add_init_script(f"try {{ localStorage.setItem('gl-lang', {json.dumps(lang)}) }} catch (e) {{}}")
    page.goto(app_url + "index.html")
    page.wait_for_selector("#scr-panchang.on #pj-out .card", timeout=30000)
    return page


def tab(page, name):
    page.click(f'.appnav button[data-scr="{name}"]')
    page.wait_for_selector(f"#scr-{name}.on")


def fire(page, event, data=None):
    page.evaluate("([ev, d]) => (window.__gl.listeners[ev] || []).forEach(f => f(d))", [event, data])


def every_tab(page, each=None):
    """The chart's five grouped tabs and every sub-tab under them (app, 16 Dec 2026)."""
    for g in ("chart", "timing", "strength", "jaimini", "kp"):
        page.click(f'#gnav [data-g="{g}"]')
        subs = page.locator("#gnav [data-gs]").count()
        for i in range(max(subs, 1)):
            if subs:
                page.click(f'#gnav [data-gs="{i}"]')
            if each:
                each()


# ---------------------------------------------------------------- no English left in Hindi mode (Arcchit, 18 Dec 2026)
# Every visible word on every screen is read in Hindi mode. A word in Latin letters fails the test unless it is a
# name that stays as it is: the brand, outside products and standards, the test chart's place, and KP's cusp numbers.
HINDI_OK = {
    "NavGraha", "Griha", "Lok", "GrihaLok", "YouTube", "Instagram", "iCloud", "Google", "Drive", "Files", "xml", "jhd", "PDF",
    "UTC", "IST", "GMT", "BPHS", "Astrodienst", "AG", "GNU", "AGPL", "JHora", "Edit", "Add", "Widget",  # iPhone's own buttons
    "New", "Delhi", "NCT", "India",                                                                      # the test chart's place
    "II", "III", "IV", "VI", "VII", "VIII", "IX", "XI", "XII",                                          # KP cusp numbers
}
LATIN_TEXT = r"""(root) => { const out = []; const el = document.querySelector(root); if (!el) return out;
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const n = w.currentNode, p = n.parentElement;
    if (!p || p.closest('script,style,[data-noi18n],.apphead,.print-only,[hidden]')) continue;
    const r = p.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(p).visibility === 'hidden') continue;
    const t = n.data.trim(); if (/[A-Za-z]{2,}/.test(t)) out.push(t); }
  return out; }"""


def english_left(page, root, where, found):
    import re
    for t in page.evaluate(LATIN_TEXT, root):
        words = [w for w in re.findall(r"[A-Za-z][A-Za-z'’.-]*[A-Za-z]|[A-Za-z]{2,}", t) if w.strip(".") not in HINDI_OK]
        if words:
            found.setdefault(t, where)


def no_english_in_hindi(found):
    assert not found, "English left on the Hindi screens:\n" + "\n".join(f"  [{w}] {t}" for t, w in list(found.items())[:40])


def cast(page, name="Sample", date="01/01/2000", time="09:30", ap="am", place="delhi"):
    """The app's own date and time boxes: DD/MM/YYYY and HH:MM with am or pm, typed as on a phone keypad."""
    tab(page, "chart")
    page.fill("#f-name", name)
    page.click("#f-dd"); page.keyboard.type(date.replace("/", ""))
    page.click("#f-hh"); page.keyboard.type(time.replace(":", ""))
    page.click(f'.ampm button[data-ap="{ap}"]')
    page.fill("#f-place", place); page.wait_for_selector("#suggest.open button"); page.click("#suggest button")
    page.click("#go")
    page.wait_for_selector("#result:not([hidden])", timeout=30000)



def test_app_date_and_time_pasted_into_one_box(browser, coverage, app_url):
    """A whole date or time pasted into one box (14/02/1975, 7:45:10 pm, 12:05 am) fills the boxes; the form resets."""
    page = open_app(browser, coverage, app_url)
    tab(page, "chart")
    page.click("#f-dd"); page.evaluate("() => { const e = document.querySelector('#f-dd'); e.value = '14/02/1975'; e.dispatchEvent(new Event('input', {bubbles: true})); }")
    assert page.input_value("#f-date") == "1975-02-14"
    page.evaluate("() => { const e = document.querySelector('#f-hh'); e.value = '7:45:10 pm'; e.dispatchEvent(new Event('input', {bubbles: true})); }")
    assert page.input_value("#f-time") == "19:45:10"
    page.evaluate("() => { const e = document.querySelector('#f-hh'); e.value = '12:05 am'; e.dispatchEvent(new Event('input', {bubbles: true})); }")
    assert page.input_value("#f-time") == "00:05"
    page.evaluate("document.querySelector('#birth').reset()")
    done(page, coverage)

SAMPLES = [  # public sample charts, never a client's
    {"id": "1990-03-21 06:10 51.507 -0.128", "name": "London Sample", "date": "1990-03-21", "time": "06:10", "place": "London, England, United Kingdom",
     "lat": 51.5074, "lon": -0.1278, "timezone": "Europe/London", "utc_offset": None, "saved": "2026-12-01T10:00:00Z", "lagna": "Pisces", "moon": "Leo"},
] + [{"id": f"2000-01-0{i} 12:00 28.614 77.209", "name": f"Sample {i}", "date": f"2000-01-0{i}", "time": "12:00", "place": "New Delhi, Delhi, India",
      "lat": 28.6139, "lon": 77.209, "timezone": "Asia/Kolkata", "utc_offset": None, "saved": "2026-12-01T10:00:00Z", "lagna": "", "moon": "", "source": "pl9"}
     for i in range(1, 7)]

# Jagannatha Hora .jhd: month, day, year, h.mm time, h.mm zone (east negative), d.mm longitude (east negative), d.mm latitude
JHD = "8\n15\n1994\n6.450000\n-5.300000\n-77.130000\n28.400000\n0.000000\n-5.500000\n-5.500000\n0\n105\nDelhi\nIndia\n1\n1013.250000\n20.000000\n1\n"

PL9 = """<?xml version="1.0"?><!DOCTYPE x><BirthData><BirthInfo><FirstName>Public</FirstName><LastName>Sample</LastName>
<BirthDate>2451545.0</BirthDate><TimeZone>-5.5</TimeZone><DST>0</DST><Latitude>28.6139</Latitude><Longitude>-77.209</Longitude>
<City>New Delhi</City><State>Delhi</State><Country>India</Country></BirthInfo>
<BirthInfo><FirstName>Bad</FirstName><BirthDate>x</BirthDate></BirthInfo>
<BirthInfo><FirstName>Second</FirstName><BirthDate>2440000.25</BirthDate><Latitude>51.5</Latitude><Longitude>0.12</Longitude></BirthInfo></BirthData>"""


def test_app_opens_on_panchang_and_every_screen(browser, coverage, app_url):
    page = open_app(browser, coverage, app_url, prefs={"widget-style": "clear-light", "widget-bird": "Owl"})
    explore(page, "#scr-panchang", skip=("a[href]",))
    pj_go(page, "next"); pj_go(page, "prev"); pj_go(page, "next"); pj_go(page, "today")
    pj_date(page, "2026-12-15")
    page.wait_for_function("document.querySelector('#pj-out').innerText.includes('15 Dec 2026')")
    pj_sheet(page); page.click(".pj-calh [data-n='1']"); page.click(".pj-calh [data-n='-1']"); page.keyboard.press("Escape")
    pj_sheet(page); page.click(".pj-shbg", position={"x": 20, "y": 20}) if page.is_visible(".pj-shbg") else None
    pj_sheet(page); page.click("#pj-place"); page.fill("#pj-place", "londo"); page.wait_for_selector("#pj-suggest.open button")
    page.keyboard.press("ArrowDown"); page.keyboard.press("Enter") if False else page.click("#pj-suggest button")
    page.wait_for_function("document.querySelector('#pj-place').value.includes('London')")
    pj_sheet(page); page.fill("#pj-place", "zzqqxx"); page.wait_for_selector("#pj-suggest.open")
    page.click(".pj-calk") if page.is_visible(".pj-calk") else None; page.click("#pj-here"); page.click(".pj-foot [data-pj=close]") if page.is_visible(".pj-foot") else None
    page.click(".apphead")
    for s in ("ephemeris", "saved", "more", "chart", "panchang"):
        tab(page, s)
    tab(page, "ephemeris"); page.wait_for_selector("#eph-scroll table"); explore(page, "#scr-ephemeris", skip=("a[href]",)); tab(page, "panchang"); tab(page, "ephemeris")
    tab(page, "more")
    # links open in the in-app browser
    page.click("#scr-more a[href*='book-online']")
    assert any("book-online" in u for u in page.evaluate("window.__gl.opened"))
    page.click("#share-app")
    assert page.evaluate("window.__gl.shared.length") == 1
    page.click('#widget-style button[data-w="card"]'); page.select_option("#widget-bird", "Crow")
    assert page.evaluate("window.__gl.prefs['widget-bird']") == "Crow"
    # reminders
    for b in page.query_selector_all("#remind-card [data-rm]"):
        b.check()
    page.fill("#rm-time", "19:30"); page.dispatch_event("#rm-time", "change")
    page.wait_for_function("window.__gl.notes.length > 0", timeout=20000)
    page.uncheck('#remind-card [data-rm="rahu"]')
    assert "Version 1.2.1 (106)" in page.text_content("#app-ver")
    done(page, coverage)


def test_app_chart_saved_backup_and_import(browser, coverage, app_url, tmp_path):
    page = open_app(browser, coverage, app_url, saved=SAMPLES)
    cast(page)
    every_tab(page, lambda: explore(page, "#panes"))
    page.click("#dl-pdf"); page.wait_for_function("window.__gl.files.length > 0", timeout=60000)
    page.click(".btn.edit"); page.click('.ampm button[data-ap="pm"]'); page.click("#go"); page.wait_for_selector("#result:not([hidden])")
    tab(page, "more"); page.click('#style-seg [data-cs="south"]'); page.click('#style-seg [data-cs="north"]')
    tab(page, "chart"); page.select_option("#panes [data-style-sel] >> nth=0", "east")
    page.click(".another")
    assert page.locator(".ampm.need").count() == 0
    page.click("#f-hh"); page.keyboard.type("0930"); assert page.locator("#birth .ampm.need").count() == 1
    tab(page, "saved")
    assert page.locator(".svlist li").count() == len(SAMPLES) + 1
    page.fill("#sv-q", "london"); page.dispatch_event("#sv-q", "input")
    page.wait_for_function("document.querySelectorAll('.svlist li').length === 1")
    page.fill("#sv-q", ""); page.dispatch_event("#sv-q", "input")
    page.click("#sv-backup"); page.wait_for_selector("text=Charts backed up")
    backup = tmp_path / "backup.json"
    backup.write_text(json.dumps({"app": "NavGraha", "charts": SAMPLES[:2] + [{"date": "bad"}, {**SAMPLES[0], "id": "x", "date": "1991-01-01", "timezone": None, "utc_offset": 0}]}))
    (tmp_path / "pl9.xml").write_text(PL9)
    (tmp_path / "junk.txt").write_text("not a chart")
    (tmp_path / "JHora_Sample.jhd").write_text(JHD)
    (tmp_path / "bad.jhd").write_text("13\n40\n2000\n")
    (tmp_path / "list.json").write_text(json.dumps([SAMPLES[1]]))
    page.set_input_files("#sv-file", [str(backup), str(tmp_path / "pl9.xml"), str(tmp_path / "junk.txt"), str(tmp_path / "list.json"),
                                     str(tmp_path / "JHora_Sample.jhd"), str(tmp_path / "bad.jhd")])
    page.wait_for_selector("text=Charts added")
    jh = page.evaluate("JSON.parse(localStorage.getItem('gl-saved')).find(x => x.name === 'JHora Sample')")
    assert jh and jh["date"] == "1994-08-15" and jh["time"] == "06:45" and jh["utc_offset"] == 5.5 and jh["source"] == "jhora"
    assert abs(jh["lat"] - 28.6667) < 1e-3 and abs(jh["lon"] - 77.2167) < 1e-3 and jh["place"] == "Delhi, India"
    assert "could not be read" in page.inner_text("#sv-msg")
    page.click(".svlist li:has-text('London Sample') .sv-del")       # removed at once, with Undo
    page.click("#gl-toast button"); page.wait_for_selector(".svlist li:has-text('London Sample')")
    page.click(".svlist li:has-text('London Sample') .sv-del")
    page.click(".svlist li .sv-open")
    page.wait_for_selector("#scr-chart.on #result:not([hidden])", timeout=30000)
    tab(page, "saved")
    page.click("#sv-restore")
    done(page, coverage)


def test_app_in_hindi_on_iphone(browser, coverage, app_url):
    page = open_app(browser, coverage, app_url, platform="ios", lang="hi", launch_url="navgraha://panchang?date=2027-01-15")
    page.wait_for_function("document.querySelector('#pj-day').value === '2027-01-15'")
    found = {}
    english_left(page, "#scr-panchang", "panchang", found)
    explore(page, "#scr-panchang", skip=("a[href]",))
    tab(page, "saved"); english_left(page, "#scr-saved", "saved", found)
    tab(page, "more")
    page.click('#lang-seg button[data-l="en"]'); page.click('#lang-seg button[data-l="hi"]')
    english_left(page, "#scr-more", "more", found)
    page.click("#share-app")
    cast(page)

    def each_hindi():
        g = page.evaluate("document.querySelector('#gnav [data-g].on')?.dataset.g || ''")
        english_left(page, "#result", g, found)
        for b in page.locator("#result .it-bar button:visible").all():
            b.click(); page.wait_for_timeout(300); english_left(page, "#result", g, found)
    every_tab(page, each_hindi)
    page.click("#dl-pdf"); page.wait_for_function("window.__gl.files.length > 0", timeout=60000)
    # the Transit tab in Hindi (23 Dec 2026): the sky, the coming transits and On My Natal Chart
    tab(page, "transit"); page.wait_for_selector("#tx-root .ev-list .ev"); english_left(page, "#scr-transit", "transit", found)
    page.click('#tx-root [data-tx="all"]') if page.locator('#tx-root [data-tx="all"]').count() else None
    page.click('[data-tx="natal"]'); page.wait_for_selector(".yd-shade [data-txp], .yd-shade [data-txp-cast]")
    english_left(page, ".yd-shade", "transit chooser", found)
    if page.locator(".yd-shade [data-txp-ok]").count():
        page.click(".yd-shade [data-txp-ok]"); page.wait_for_selector("#tx-root svg.trring"); english_left(page, "#scr-transit", "transit natal", found)
    else:
        page.click(".yd-shade [data-txp-no]")
    tab(page, "ephemeris"); page.wait_for_selector("#eph-scroll table"); english_left(page, "#scr-ephemeris", "ephemeris", found)
    explore(page, "#scr-ephemeris", skip=("a[href]",))
    page.click('#lang-seg button[data-l="en"]') if page.is_visible("#lang-seg") else None
    done(page, coverage)
    no_english_in_hindi(found)


def test_hindi_word_list_is_built_from_its_source(tmp_path):
    """static/i18n/hi.js is generated by i18n/build_i18n.py: a hand edit to it is lost at the next build, so the two must agree."""
    import os, shutil, subprocess, sys
    from conftest import APP_DIR
    if not APP_DIR:
        pytest.skip("GL_APP_DIR not set")
    for d in ("i18n", "static/i18n", "engine"):
        os.makedirs(tmp_path / d, exist_ok=True)
    for f in os.listdir(os.path.join(APP_DIR, "i18n")):
        if f.endswith(".py"):
            shutil.copy(os.path.join(APP_DIR, "i18n", f), tmp_path / "i18n" / f)
    subprocess.run([sys.executable, str(tmp_path / "i18n" / "build_i18n.py")], check=True, capture_output=True)
    built = (tmp_path / "static" / "i18n" / "hi.js").read_text(encoding="utf-8")
    shipped = open(os.path.join(APP_DIR, "static", "i18n", "hi.js"), encoding="utf-8").read()
    assert built == shipped, "static/i18n/hi.js differs from what i18n/build_i18n.py builds: put the change in i18n/ and rebuild"


def test_app_links_back_button_resume_and_rating(browser, coverage, app_url):
    old = 1_000_000_000_000
    review = {"first": old, "days": ["2026-1-1", "2026-1-2", "2026-1-3", "2026-1-4", "2026-1-5"], "asked": 0}
    page = make_page(browser, coverage, PHONE, native=True)
    page.clock.install()
    page.add_init_script(f"window.__gl.prefs['gl-review'] = {json.dumps(json.dumps(review))};"
                         f"window.__gl.prefs['gl-remind'] = {json.dumps(json.dumps({'ekadashi': True, 'rahu': True, 'time': '18:00'}))};")
    page.goto(app_url + "index.html")
    page.wait_for_selector("#scr-panchang.on #pj-out .card", timeout=30000)
    page.clock.run_for(45_000)
    page.wait_for_function("window.__gl.reviews === 1")
    for url in ("navgraha://chart", "navgraha://saved", "navgraha://ephemeris", "navgraha://more", "navgraha://nothing", "https://x"):
        fire(page, "appUrlOpen", {"url": url})
    fire(page, "backButton")                                    # back to the Panchang
    assert page.is_visible("#scr-panchang.on")
    pj_sheet(page); page.fill("#pj-place", "delh"); page.clock.run_for(400); page.wait_for_selector("#pj-suggest.open")
    fire(page, "backButton")                                    # closes the list
    page.evaluate("window.scrollTo(0, 2000)"); fire(page, "backButton")
    page.evaluate("window.scrollTo(0, 0)"); fire(page, "backButton")
    assert page.evaluate("window.__gl.exited") is True
    page.clock.run_for(31 * 60 * 1000)
    fire(page, "resume")
    done(page, coverage)


def test_app_follows_the_phone_location(browser, coverage, app_url):
    page = make_page(browser, coverage, PHONE, native=True)
    page.context.grant_permissions(["geolocation"])
    page.context.set_geolocation({"latitude": 19.076, "longitude": 72.8777})
    page.goto(app_url + "index.html")
    page.wait_for_function("document.querySelector('#pj-place').value.includes('Mumbai')", timeout=30000)
    done(page, coverage)


def test_app_preview_in_a_plain_browser(browser, coverage, app_url):
    page = make_page(browser, coverage, "computer")                 # no native parts: downloads, no widgets or reminders
    page.goto(app_url + "index.html")
    page.wait_for_selector("#scr-panchang.on #pj-out .card", timeout=30000)
    tab(page, "more")
    assert page.is_hidden("#widget-card") and page.is_hidden("#remind-card")
    page.evaluate("() => { navigator.share = async () => {}; }")
    page.click("#share-app")
    cast(page)
    with page.expect_download(timeout=60000):
        page.click("#dl-pdf")
    done(page, coverage)


def test_app_when_the_server_fails(browser, coverage, app_url):
    page = make_page(browser, coverage, PHONE, native=True)
    page.route("**/api/**", lambda r: r.fulfill(status=500, body="{}"))
    page.goto(app_url + "index.html")
    page.wait_for_selector("#scr-panchang.on")
    page.wait_for_timeout(1500)
    tab(page, "ephemeris"); page.wait_for_timeout(800)
    tab(page, "more")
    page.check('#remind-card [data-rm="festival"]')
    done(page, coverage)


# ------------------------------------------------------------------ the app branch's website pages (next website release)
def site_page(browser, coverage, app_site_url, viewport, path="index.html"):
    page = make_page(browser, coverage, viewport)
    origin = app_site_url["url"].split("/__site__/")[0]
    eng = app_site_url["engine"]
    page.route(f"{origin}/api/**", lambda r: r.fulfill(response=r.fetch(url=eng + r.request.url[len(origin):])))
    page.goto(app_site_url["url"] + path)
    return page


def site_cast(page, ap="pm", place="delhi"):
    page.fill("#f-name", "Sample")
    if page.query_selector("#f-dd"):          # the app's typed boxes
        page.click("#f-dd"); page.keyboard.type("21031990")
        page.click("#f-hh"); page.keyboard.type("0610")
        page.click(f'.ampm button[data-ap="{ap}"]')
    else:                                     # the website's own date and time fields (one code base, 23 Dec 2026)
        page.fill("#f-date", "1990-03-21"); page.fill("#f-time", "18:10" if ap == "pm" else "06:10")
    page.fill("#f-place", place); page.wait_for_selector("#suggest.open button")
    page.keyboard.press("ArrowDown"); page.keyboard.press("ArrowUp"); page.keyboard.press("ArrowDown"); page.keyboard.press("Enter")
    page.click("#go")


@pytest.mark.parametrize("viewport", ["computer", "phone"])
def test_next_site_chart_every_style_and_download(browser, coverage, app_site_url, viewport):
    page = site_page(browser, coverage, app_site_url, viewport)
    site_cast(page)
    page.wait_for_selector("#result:not([hidden])", timeout=30000)
    for style in ("south", "east", "north", "east"):
        page.click('#tabs button[data-p="overview"]')
        page.locator(f'[data-style-switch] button[data-s="{style}"]:visible').first.click()
        for t in page.query_selector_all("#tabs button"):
            t.click(); explore(page, "#panes")
    with page.expect_download() as d:
        page.click("#dl-json")
    with page.expect_download(timeout=60000) as d2:
        page.click("#dl-pdf")
    assert d2.value.suggested_filename == "Griha Lok - Sample.pdf"
    page.click(".btn.edit"); page.click("#edit-cancel")
    page.click(".another")
    done(page, coverage)


def test_next_site_transit_chart_from_here(browser, coverage, app_site_url):
    page = site_page(browser, coverage, app_site_url, "phone")
    if page.query_selector("#tc-go"):
        page.evaluate("() => { navigator.geolocation.getCurrentPosition = (ok, bad) => bad({code: 1}); }")
        page.click("#tc-go"); assert "blocked in this browser" in page.text_content("#tc-err")
        page.evaluate("() => { navigator.geolocation.getCurrentPosition = (ok, bad) => bad({code: 2}); }")
        page.click("#tc-go"); assert "could not be found" in page.text_content("#tc-err")
        page.evaluate("() => { navigator.geolocation.getCurrentPosition = (ok) => ok({coords: {latitude: 28.61, longitude: 77.21}}); }")
        page.click("#tc-go"); page.wait_for_selector("#result:not([hidden])", timeout=30000)
    done(page, coverage)


def test_next_site_embedded_and_handoff(browser, coverage, app_site_url):
    import base64
    page = site_page(browser, coverage, app_site_url, "computer", "index.html?embed=1&look=site")
    page.add_init_script("")
    page.evaluate("() => { window.__opened = []; window.open = u => { window.__opened.push(u); return {}; }; }")
    site_cast(page)
    page.wait_for_function("window.__opened.length > 0")
    page.evaluate("() => { window.open = () => { throw new Error('blocked'); }; }")
    page.click("#go"); page.wait_for_selector("text=Click here to open your chart")
    done(page, coverage)
    body = {"name": "Sample", "date": "2000-01-01", "time": "12:00", "lat": 28.6139, "lon": 77.209, "timezone": "Asia/Kolkata", "place": "New Delhi"}
    h = base64.b64encode(json.dumps(body).encode()).decode()
    page = site_page(browser, coverage, app_site_url, "phone", f"index.html#c={h}")
    page.wait_for_selector("#result:not([hidden])", timeout=30000)
    page.click(".another") if page.is_visible(".another") else None
    done(page, coverage)
    page = site_page(browser, coverage, app_site_url, "computer", "index.html?demo")
    page.wait_for_selector("#result:not([hidden])", timeout=30000)
    done(page, coverage)


def test_app_ephemeris_screen(browser, coverage, app_url):
    page = open_app(browser, coverage, app_url, viewport="computer")
    tab(page, "ephemeris"); page.wait_for_selector("#eph-scroll table")
    for v in page.query_selector_all("#scr-ephemeris [data-view]"):
        v.click()
    page.click("#eph-scroll thead th[data-col='2']"); page.click("#eph-scroll thead th[data-col='2']")
    page.click("#eph-scroll tbody tr[data-row='5'] td[data-col='1']"); page.click(".eph-x")
    page.click("#eph-scroll tbody tr[data-row='9'] td[data-col='7']"); page.click("#eph-sheet", position={"x": 5, "y": 5})
    page.click(".eph-gear"); page.click("#eph-time"); page.fill("#eph-time", "21:15"); page.check("#eph-outer"); page.click("#eph-apply")
    page.wait_for_function("document.querySelectorAll('#eph-scroll thead th').length > 10")
    page.click(".eph-gear"); page.check('input[name="eph-at"][value="sunrise"]'); page.click("#eph-apply")
    page.click(".eph-nav[data-go='1']"); page.click(".eph-nav[data-go='-1']"); page.click(".eph-nav[data-go='-1']")
    for _ in range(12):
        page.click(".eph-nav[data-go='1']")
    page.click(".eph-today")
    page.click(".eph-title")
    tab(page, "panchang"); pj_sheet(page); page.fill("#pj-place", "londo"); page.wait_for_selector("#pj-suggest.open button")
    page.locator("#pj-suggest button").first.dispatch_event("click")
    tab(page, "ephemeris"); page.wait_for_function("document.querySelector('#eph-events').innerText.includes('London')")
    tab(page, "chart"); tab(page, "ephemeris")
    done(page, coverage)


@pytest.mark.parametrize("viewport", ["computer", "phone"])
def test_next_site_daily_panchang(browser, coverage, app_site_url, viewport):
    page = make_page(browser, coverage, viewport)
    origin = app_site_url["url"].split("/__site__/")[0]
    eng = app_site_url["engine"]
    page.route(f"{origin}/api/**", lambda r: r.fulfill(response=r.fetch(url=eng + r.request.url[len(origin):])))
    panchang_journey(page, coverage, app_site_url["url"] + "panchang.html?gl-owner=1")


def test_next_site_panchang_failures_and_frames(browser, coverage, app_site_url):
    page = make_page(browser, coverage, "phone")
    panchang_failure(page, coverage, app_site_url["url"] + "panchang.html?embed=1&gl-owner=0")
    page = make_page(browser, coverage, "computer")
    origin = app_site_url["url"].split("/__site__/")[0]
    page.goto(app_site_url["url"] + "panchang.html")
    page.set_content(f'<iframe src="{app_site_url["url"]}panchang.html" width="900" height="600"></iframe><iframe src="{app_site_url["url"]}index.html" width="900" height="600"></iframe>')
    page.wait_for_timeout(2000)
    done(page, coverage)


def test_app_kundli_milan(browser, coverage, app_url):
    """Kundli Milan: both from Saved, then one typed; the result, Dashkoota, the booking link and the share card."""
    page = open_app(browser, coverage, app_url, saved=SAMPLES)
    tab(page, "chart")
    page.click("#scr-chart [data-km=milan]"); page.wait_for_selector("#scr-milan.on")
    page.click(".km-go"); assert "Please give both" in page.inner_text(".km-err")
    page.click("[data-pick=boy]"); page.fill(".km-sq", "london"); page.dispatch_event(".km-sq", "input")
    page.click(".km-list li:not([hidden]) button"); assert "London Sample" in page.inner_text('.km-person[data-who=boy] .km-chosen')
    page.click('.km-person[data-who=boy] .km-change'); page.click("[data-pick=boy]"); page.click(".km-x")
    page.click("[data-pick=boy]"); page.click('.km-list button[data-i="1"]')
    girl = '.km-person[data-who=girl]'
    page.fill(f"{girl} .km-name", "Typed Sample")
    page.click(f"{girl} .km-dd"); page.keyboard.type("17052001"); page.keyboard.type("0745")     # typed boxes, as in the Birth Chart form
    page.click(f"{girl} [data-ap=pm]"); page.click(f"{girl} [data-ap=am]")
    assert page.input_value(f"{girl} .km-date") == "2001-05-17" and page.input_value(f"{girl} .km-time") == "07:45"
    page.fill(f"{girl} .km-place", "j"); page.fill(f"{girl} .km-place", "jaipur")
    page.wait_for_selector(f"{girl} .km-suggest button"); page.click(f"{girl} .km-suggest button")
    page.click(".km-go"); page.wait_for_selector(".km-res", timeout=30000)
    assert page.locator(".km-t tbody tr").first.is_visible() and "of 36" in page.inner_text(".km-ring")
    page.click(".km-dk-tog"); assert page.locator(".km-dk.open").count() == 1
    page.click(".km-share"); page.wait_for_function("window.__gl.files.length > 0", timeout=30000)
    page.click(".km-book")
    # the other verdicts and Mangal dosha outcomes, drawn from a stored result
    page.evaluate("""() => { const V = window.GLMilan.verdict; return [V(34)[1], V(26)[1], V(20)[1], V(10)[1]]; }""")
    page.evaluate("""async () => { const d = JSON.parse(JSON.stringify(document.getElementById('km-root')._last));
        d.mangal.result = 'present'; d.mangal.cancelled_by = []; d.total = 12; document.querySelector('.km-out').innerHTML = window.GLMilan._result(d, {});
        d.mangal.result = 'none'; d.total = 34; d.kootas[7].dosha = true; document.querySelector('.km-out').innerHTML = window.GLMilan._result(d, {});
        d.mangal.boy = { lagna: false, moon: false }; await window.GLShareCards.match(d); d.mangal.result = 'present'; await window.GLShareCards.match(d);
        d.total = 20; await window.GLShareCards.match(d); }""")
    page.click('#scr-milan [data-km=chart]'); page.wait_for_selector("#scr-chart.on")
    page.click("#scr-chart [data-km=milan]"); tab(page, "saved"); page.click('.appnav button[data-scr="chart"]')
    page.wait_for_selector("#scr-milan.on")
    done(page, coverage)


def test_app_kundli_milan_failures_and_empty_saved(browser, coverage, app_url):
    page = open_app(browser, coverage, app_url, saved=[])
    page.route("**/api/milan?*", lambda r: r.fulfill(status=422, content_type="application/json", body='{"detail": "Please check both dates, times and places."}'))
    tab(page, "chart"); page.click("#scr-chart [data-km=milan]")
    page.click("[data-pick=boy]"); assert "Charts you cast" in page.inner_text(".km-sheet"); page.click(".km-sheet", position={"x": 5, "y": 5})
    for who, place in (("boy", "delhi"), ("girl", "mumbai")):
        p = f'.km-person[data-who={who}]'
        page.evaluate(f"""() => {{ const b = document.querySelector('{p}'); b.querySelector('.km-date').value = '1990-01-01';
            b.querySelector('.km-time').value = '12:00:30'; }}""")
        page.fill(f"{p} .km-place", place); page.wait_for_selector(f"{p} .km-suggest button"); page.click(f"{p} .km-suggest button")
    page.click(".km-go"); page.wait_for_function("document.querySelector('.km-err').textContent.includes('Please check')")
    page.unroute("**/api/milan?*"); page.route("**/api/milan?*", lambda r: r.abort())
    page.click(".km-go"); page.wait_for_function("document.querySelector('.km-err').textContent.includes('could not be calculated')")
    page.route("**/api/places*", lambda r: r.abort())
    page.fill('.km-person[data-who=boy] .km-place', "pune"); page.wait_for_timeout(500)
    done(page, coverage)


def test_app_share_the_day_as_a_picture(browser, coverage, app_url):
    page = open_app(browser, coverage, app_url)
    page.wait_for_selector("[data-dh-share]", timeout=30000)
    page.click("[data-dh-share]"); page.wait_for_function("window.__gl.files.length > 0", timeout=30000)
    # in Hindi, and when the picture cannot be made the text is shared instead
    page.evaluate("async () => { window.GL_I18N && window.GL_I18N.set && window.GL_I18N.set('hi'); }")
    page.click("[data-dh-share]"); page.wait_for_timeout(1500)
    page.evaluate("() => { window.GLShareCards.day = async () => null; }")
    page.click("[data-dh-share]"); page.wait_for_timeout(800)
    done(page, coverage)


def test_app_share_the_chart(browser, coverage, app_url):
    """The share chip on the Rashi card opens Share Your Chart: Rashi, Navamsa and Bhava Chalit, name and birth details (17 Dec 2026)."""
    page = open_app(browser, coverage, app_url)
    tab(page, "chart"); cast(page)
    page.click("[data-chshare]"); page.wait_for_selector(".csh.in")
    page.wait_for_function("document.querySelector('.csh-prev img').naturalWidth === 1080")
    assert page.evaluate("document.querySelector('.csh-prev img').naturalHeight") == 1350
    page.click('[data-cp="d1"]')                                          # the last chart cannot be taken away
    assert page.locator('.csh-pick .on').count() == 1
    page.click('[data-cp="d9"]'); page.click('[data-cp="bh"]')
    page.wait_for_function("document.querySelector('.csh-prev img').naturalHeight === 1960")
    page.locator(".csh-opt").nth(1).click(); page.locator(".csh-opt").nth(0).click()
    page.click('[data-cp="d9"]'); page.wait_for_timeout(600)
    page.evaluate("() => { window.GL_SAVE_FILE = async () => {}; }")
    page.click(".csh-save"); page.click(".csh-share")
    page.click(".csh-x"); page.wait_for_function("!document.querySelector('.csh')")
    page.click("[data-chshare]"); page.wait_for_selector(".csh.in"); page.keyboard.press("Escape")
    page.wait_for_function("!document.querySelector('.csh')")
    page.click("[data-chshare]"); page.wait_for_selector(".csh.in"); page.wait_for_timeout(400); page.mouse.click(8, 8)   # tap outside the sheet
    page.wait_for_function("!document.querySelector('.csh')")
    done(page, coverage)


def test_app_transit_tab_and_transits_on_the_rashi_chart(browser, coverage, app_url):
    """The Transit tab with no chart and with a chart, and the saffron transits on the Rashi chart (16 Dec 2026)."""
    page = open_app(browser, coverage, app_url)
    tab(page, "transit"); page.wait_for_selector("#tx-root .tx-card")
    assert "Over My Chart" not in page.inner_text("#tx-root")          # no chart open yet
    page.select_option("#tx-filter", "Saturn")
    tab(page, "chart"); cast(page)
    page.click('[data-jt="trn"]'); page.wait_for_selector(".ov-main .trkey b")
    # North: the transits in the outer ring around the birth chart, none inside the houses (19 Dec 2026)
    page.wait_for_selector(".ov-main svg.trring")
    assert page.locator(".ov-main svg.trring text.rg").count() > 0 and page.locator(".ov-main text.nt.tr").count() == 0
    page.select_option(".ov-main ~ * [data-style-sel], [data-style-sel]", "south")
    page.wait_for_function("document.querySelectorAll('.ov-main text.nt.tr').length > 0")   # South: inside the houses
    assert page.locator(".ov-main svg.trring").count() == 0
    page.select_option("[data-style-sel]", "north"); page.wait_for_selector(".ov-main svg.trring")
    page.click('[data-jt="trn"]'); page.wait_for_function("!document.querySelector('.ov-main .trkey')")
    page.click('#gnav [data-g="timing"]'); assert "Transits" not in page.inner_text("#gnav .g-sub")
    page.click('#gnav [data-g="chart"]'); assert "Pancha Pakshi" in page.inner_text("#gnav .g-sub")
    tab(page, "transit"); page.wait_for_selector("#tx-root .tx-card")
    assert "Over My Chart" not in page.inner_text("#tx-root")          # not with a chart open either (Arcchit, 17 Dec 2026)
    page.select_option("#tx-root [data-style-sel]", "south")
    page.click('[data-tx="change"]'); page.fill("#tx-at", "2027-03-01T10:00"); page.dispatch_event("#tx-at", "change")
    page.wait_for_function("document.querySelector('#tx-root .tx-top h2').textContent.includes('2027')")
    page.select_option("#tx-filter", "all")
    if page.locator('[data-tx="all"]').count(): page.click('[data-tx="all"]')
    page.click('[data-tx="now"]')
    page.wait_for_function("!document.querySelector('#tx-root .tx-top h2').textContent.includes('2027')")
    page.select_option("#tx-root [data-style-sel]", "north")
    done(page, coverage)


SAMPLE_SAVED = [{"id": "2000-01-01 12:00 28.614 77.209", "name": "Sample", "date": "2000-01-01", "time": "12:00", "place": "New Delhi, Delhi, India",
                 "lat": 28.6139, "lon": 77.209, "timezone": "Asia/Kolkata", "utc_offset": None, "lagna": "Pisces", "moon": "Libra"},
                {"id": "1994-08-14 06:45 28.614 77.209", "name": "Aarav", "date": "1994-08-14", "time": "06:45", "place": "Delhi, India",
                 "lat": 28.6139, "lon": 77.209, "timezone": "Asia/Kolkata", "utc_offset": None, "lagna": "", "moon": ""}]


def test_app_transits_on_my_natal_chart(browser, coverage, app_url):
    """Transit tab, On My Natal Chart (23 Dec 2026): choose a saved chart, the birth chart inside and the transits
    around it with degrees; remembered, changed with the name chip, South inside the houses, back to the sky."""
    page = open_app(browser, coverage, app_url, saved=SAMPLE_SAVED)
    tab(page, "transit"); page.wait_for_selector("#tx-root .tx-card")
    page.click('[data-tx="natal"]'); page.wait_for_selector(".yd-shade [data-txp]")
    page.click(".yd-shade [data-txp-no]"); page.wait_for_function("!document.querySelector('.yd-shade')")
    assert page.locator('#tx-root [data-tx="sky"].on').count() == 1                    # still the sky
    page.click('[data-tx="natal"]'); page.wait_for_selector(".yd-shade [data-txp]")
    page.click('.yd-shade [data-txp="1994-08-14 06:45 28.614 77.209"]'); page.click(".yd-shade [data-txp-ok]")
    page.wait_for_selector("#tx-root svg.trring")
    assert page.locator("#tx-root svg.trring text.rd").count() >= 9                    # every transiting graha has its degree
    assert "Aarav" in page.inner_text("#tx-root [data-tx='who']")
    page.click('[data-tx="who"]'); page.wait_for_selector(".yd-shade [data-txp]")
    page.click(".yd-shade", position={"x": 20, "y": 20}); page.wait_for_function("!document.querySelector('.yd-shade')")
    page.select_option("#tx-root [data-style-sel]", "south")
    page.wait_for_function("document.querySelectorAll('#tx-root text.nt.tr').length > 0 && !document.querySelector('#tx-root svg.trring')")
    page.select_option("#tx-root [data-style-sel]", "north"); page.wait_for_selector("#tx-root svg.trring")
    page.click('[data-tx="sky"]'); page.wait_for_function("!document.querySelector('#tx-root svg.trring')")
    # a chart that cannot be opened says so, and choosing it again tries again
    page.route("**/api/chart?*", lambda r: r.abort())
    page.click('[data-tx="who"]') if page.locator('[data-tx="who"]').count() else None
    page.evaluate("localStorage.removeItem('gl-tx-natal')")
    page.click('[data-tx="natal"]'); page.wait_for_selector(".yd-shade [data-txp]")
    page.click('.yd-shade [data-txp="2000-01-01 12:00 28.614 77.209"]'); page.click(".yd-shade [data-txp-ok]")
    page.wait_for_function("document.querySelector('#tx-root').textContent.includes('could not be opened')")
    page.unroute("**/api/chart?*")
    page.click('[data-tx="who"]'); page.click(".yd-shade [data-txp-ok]"); page.wait_for_selector("#tx-root svg.trring")
    page.click('[data-tx="sky"]'); page.wait_for_function("!document.querySelector('#tx-root svg.trring')")
    page.evaluate("localStorage.setItem('gl-tx-natal', '1994-08-14 06:45 28.614 77.209')")
    page.click('[data-tx="natal"]'); page.wait_for_selector("#tx-root svg.trring")    # remembered: no sheet this time
    assert page.locator(".yd-shade").count() == 0
    page.click('[data-tx="who"]'); page.click('.yd-shade [data-txp="2000-01-01 12:00 28.614 77.209"]'); page.click(".yd-shade [data-txp-ok]")
    page.wait_for_function("document.querySelector('#tx-root [data-tx=\"who\"]').textContent.includes('Sample')")
    page.wait_for_selector("#tx-root svg.trring")
    # the Chart tab: the transits in the outer ring carry their degrees too
    tab(page, "chart"); cast(page)
    page.click('[data-jt="trn"]'); page.wait_for_selector(".ov-main svg.trring text.rd")
    done(page, coverage)


def test_app_transits_on_my_natal_chart_with_no_saved_chart(browser, coverage, app_url):
    """With nothing in Saved, On My Natal Chart offers to cast a chart first."""
    page = open_app(browser, coverage, app_url, saved=[])
    tab(page, "transit"); page.wait_for_selector("#tx-root .tx-card")
    page.click('[data-tx="natal"]'); page.wait_for_selector(".yd-shade [data-txp-cast]")
    page.click(".yd-shade [data-txp-cast]"); page.wait_for_selector("#scr-chart.on")
    done(page, coverage)

def test_app_jaimini_readings_and_language_switch(browser, coverage, app_url):
    """Jaimini readings from The Jaimini Code (17 Dec 2026): Karakamsha, Raja Yogas, Argala, Chara Dasha reading,
    Career Periods, Periods Needing Care, Upapada and the course tile; redrawn in Hindi when the language changes."""
    page = open_app(browser, coverage, app_url, platform="ios")
    cast(page, time="12:00", ap="pm", place="new delhi")
    page.click('#gnav [data-g="jaimini"]')
    page.wait_for_selector("#jread .card.jr", state="attached")
    # six sub-tabs (18 Dec 2026), Karakas first
    assert page.locator("#gnav [data-gs]").all_inner_texts() == ["Karakas", "Karakamsha", "Raja Yogas", "Argala", "Chara Dasha", "Arudhas"]
    assert page.is_visible('[data-js="jk"]') and not page.is_visible('[data-js="jy"]')
    page.click('#gnav [data-gs="1"]')                       # Karakamsha
    heads = page.locator("#jread .card.jr h2").all_inner_texts()
    for h in ("Karakamsha", "Jaimini Raja Yogas", "Argala", "Career Periods", "Periods Needing Care", "Upapada and Marriage"):
        assert h in heads, h
    assert page.locator("#jread .ag").count() == 12
    assert page.get_attribute("#jread a.jcourse", "href").endswith("/courses/jaimini-astrology")
    # phones: the Karakamsha | Swamsha switch shows one chart at a time
    assert page.is_visible("#jread .kk-k") and not page.is_visible("#jread .kk-s")
    page.click('#jread .kk-sw [data-kk="s"]')
    assert page.is_visible("#jread .kk-s") and not page.is_visible("#jread .kk-k")
    page.evaluate("window.GL_I18N.set('hi')")
    page.wait_for_function("document.querySelector('#jread .card.jr h2').textContent.includes('कारकांश')")
    assert "अर्गला" in page.locator("#jread").inner_text()
    page.evaluate("window.GL_I18N.set('en')")
    page.wait_for_function("document.querySelector('#jread .card.jr h2').textContent === 'Karakamsha'")
    done(page, coverage)


def test_chart_labels_two_lines(browser, coverage, app_url):
    """Graha labels (Arcchit, 20 Dec 2026): name and degree with minutes on one line, the nakshatra in Cinzel capitals
    beneath with the chara karaka (7-karaka scheme) after it; one size for every graha; karakas off removes only the
    karaka; a crowded North Indian house keeps every graha inside the house and only that house is drawn smaller."""
    page = open_app(browser, coverage, app_url)
    cast(page, name="Aarav", date="14/08/1994", time="06:45", ap="am", place="delhi")
    svg = page.locator('#result svg[viewBox="-2 -2 404 404"]').first
    svg.scroll_into_view_if_needed()
    info = svg.evaluate("""s => ({
      deg: [...s.querySelectorAll('text.dg')].map(t => t.textContent),
      nk: [...s.querySelectorAll('text.nkc')].map(t => [t.textContent, getComputedStyle(t).fontFamily]),
      kar: [...s.querySelectorAll('text.kk.kt')].map(t => t.textContent.replace(/[\\u00a0·]/g, '')),
      size: [...s.querySelectorAll('text.pn')].map(t => Math.round(t.getBoundingClientRect().height)),
      boxes: [...s.querySelectorAll('text.pn, text.dg, text.nkc, text.kk.kt')].map(t => { const r = t.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, t.textContent]; })
    })""")
    import re as _re
    assert info["deg"] and all(_re.fullmatch(r"\d{1,2}°\d\d′", d) for d in info["deg"]), info["deg"]
    assert len(info["nk"]) >= 9 and all("Cinzel" in f for _, f in info["nk"]), info["nk"]
    assert sorted(info["kar"]) == sorted(["AK", "AmK", "BK", "MK", "PK", "GK", "DK"]), info["kar"]   # 7 chara karakas
    assert max(info["size"]) - min(info["size"]) <= 1, info["size"]                                 # one size throughout
    b = info["boxes"]
    for i in range(len(b)):
        for j in range(i + 1, len(b)):
            x0, y0, x1, y1, ta = b[i]; u0, v0, u1, v1, tb = b[j]
            assert min(x1, u1) - max(x0, u0) <= 1.5 or min(y1, v1) - max(y0, v0) <= 3, (ta, tb)   # text boxes include line spacing
    # karakas off: only the karakas go
    off = page.evaluate("""() => { localStorage.setItem('gl-kar', '0'); const d = document.createElement('div'); d.innerHTML = vargaSVG('D1');
      return [d.querySelectorAll('text.kk.kt').length, d.querySelectorAll('text.nkc').length]; }""")
    assert off[0] == 0 and off[1] == len(info["nk"]), off
    # five grahas in the 2nd: every label inside the house's triangle, the other houses at full size
    crowd = page.evaluate("""() => {
      const b = [{b:"Lagna",sign:0,deg:"8°22'",nk:"Ash"},{b:"Moon",sign:6,deg:"13°35'",nk:"Swa"}];
      [["Sun","4°12'","Kri"],["Mercury","11°48'","Roh"],["Venus","17°05'","Roh"],["Mars","24°36'","Mri"],["Saturn","28°51'","Mri"]].forEach(([p,d,n]) => b.push({b:p,sign:1,deg:d,nk:n}));
      const kar = {Sun:"AK",Mercury:"AmK",Venus:"BK",Mars:"MK",Saturn:"PK",Moon:"GK"}, old = STYLE; STYLE = "north";
      const host = document.createElement('div'); host.style.cssText = "position:absolute;left:0;top:0;width:400px"; document.body.appendChild(host);
      host.innerHTML = chartSVG(0, b, "Test", true, null, null, {kar, pads: Array.from({length:12}, () => [])}); STYLE = old;
      const s = host.querySelector('svg'), m = s.getScreenCTM().inverse(), pt = s.createSVGPoint(), out = [];
      s.querySelectorAll('text.pn, text.dg, text.nkc, text.kk.kt').forEach(t => { const r = t.getBoundingClientRect();
        for (const [x, y] of [[r.left, r.top], [r.right, r.top], [r.left, r.bottom], [r.right, r.bottom]]) { pt.x = x; pt.y = y; const q = pt.matrixTransform(m); out.push([t.textContent, q.x, q.y]); } });
      const moon = [...s.querySelectorAll('text.pn')].find(t => t.textContent === 'Mo').getBoundingClientRect().height,
            sun = [...s.querySelectorAll('text.pn')].find(t => t.textContent === 'Su').getBoundingClientRect().height;
      host.remove(); return {pts: out, moon, sun}; }""")
    for t, x, y in crowd["pts"]:
        if t.replace("\xa0", "").replace("·", "").strip() in ("Mo", "13°35′", "Swa", "GK", "As", "8°22′", "Ash"):
            continue
        # house 2 is the triangle (0,0) (200,0) (100,100): inside means y >= 0, y <= x and y <= 200 - x (2 units of slack)
        assert y >= -2 and y <= x + 2 and y <= 202 - x, (t, round(x), round(y))
    assert crowd["sun"] < crowd["moon"] - 1, crowd       # only the crowded house is smaller
    done(page, coverage)


def test_app_your_day(browser, coverage, app_url):
    """Your Day (22 Dec 2026): choose your chart, the card and its screen, other days, Hindi, Saved's star, no chart yet."""
    me = SAMPLES[1]["id"]                                # Sample 1: 1 Jan 2000, 12:00, New Delhi
    page = open_app(browser, coverage, app_url, saved=SAMPLES)
    page.evaluate("document.getElementById('pj-day').value = '2026-12-22'; document.getElementById('pj-day').dispatchEvent(new Event('change'))")
    page.wait_for_selector("#yd-slot .yd-invite")
    page.click("#yd-slot .yd-invite"); page.wait_for_selector(".yd-sheet")
    assert "Not now" in page.inner_text(".yd-sheet")
    page.click(f'.yd-pick[data-me="{me}"]'); page.click(".yd-sheet [data-yd=ok]")
    page.wait_for_selector("#yd-card", timeout=30000)
    card = page.inner_text("#yd-card")
    assert "A day to go gently" in card and "Chandrashtama" in card and "1:35 – 2:24 pm" in card and "Sample 1" in card
    page.click("#yd-card [data-yd=open]"); page.wait_for_selector("#scr-yourday.on")
    scr = page.inner_text("#scr-yourday")
    assert "Naidhana until 10:45 am, then Mitra" in scr and "Saturn Mahadasha" in scr and "Antardasha: Venus begins" in scr
    assert page.locator(".yd-bx").count() == 1
    page.click("#scr-yourday [data-yd=back]"); page.wait_for_selector("#scr-panchang.on")
    # another day: the Moon leaves the 8th, Tara Mitra then Parama Mitra
    page.evaluate("document.getElementById('pj-next').click()")
    page.wait_for_function("document.querySelector('#yd-card') && document.querySelector('#yd-card').innerText.includes('Parama Mitra')", timeout=30000)
    for d in ("2026-12-27", "2027-01-15"):
        page.evaluate(f"document.getElementById('pj-day').value = '{d}'; document.getElementById('pj-day').dispatchEvent(new Event('change'))")
        page.wait_for_function(f"document.querySelector('#yd-card') && !document.querySelector('.yd-wait')", timeout=30000)
        page.click("#yd-card [data-yd=open]"); page.wait_for_selector("#scr-yourday.on"); page.click("#scr-yourday [data-yd=back]")
    # Hindi
    page.evaluate("window.GL_I18N.set('hi')"); page.wait_for_function("document.querySelector('#yd-card .yd-k').innerText.includes('आपके लिए')")
    page.click("#yd-card [data-yd=open]"); page.wait_for_function("document.querySelector('#scr-yourday').innerText.includes('आपका दिन')")
    page.evaluate("window.GL_I18N.set('en')"); page.wait_for_function("document.querySelector('#scr-yourday').innerText.includes('Your Day')")
    page.click("#scr-yourday [data-yd=back]")
    # Saved: the star shows the chart, another star moves it, the same star clears it
    tab(page, "saved"); assert "MY CHART" in page.inner_text(f'li[data-id="{me}"]')
    other = SAMPLES[2]["id"]
    page.click(f'li[data-id="{other}"] .sv-me'); assert "MY CHART" in page.inner_text(f'li[data-id="{other}"]')
    page.click(f'li[data-id="{other}"] .sv-me'); assert page.locator(".sv-mine").count() == 0
    tab(page, "panchang"); page.wait_for_selector("#yd-slot .yd-invite")
    # choose again, then stop from the sheet; "Not now" hides the invitation
    page.click("#yd-slot .yd-invite"); page.click(".yd-sheet [data-yd=ok]"); page.wait_for_selector("#yd-card", timeout=30000)
    page.click("#yd-card [data-yd=who]"); assert "Stop reading" in page.inner_text(".yd-sheet")
    page.click(".yd-shade", position={"x": 5, "y": 5}); page.wait_for_selector(".yd-sheet", state="detached")
    page.click("#yd-card [data-yd=open]"); page.click("#scr-yourday [data-yd=who]"); page.click(".yd-sheet [data-yd=not]")
    page.wait_for_selector("#scr-panchang.on"); page.wait_for_selector("#yd-slot .yd-invite")
    page.click("#yd-slot .yd-invite"); page.click(".yd-sheet [data-yd=not]")
    page.wait_for_function("document.getElementById('yd-slot').innerHTML === ''")
    done(page, coverage)


def test_app_your_day_edge_cases(browser, coverage, app_url):
    """No saved chart yet, a chart typed with an offset, a server failure, a day with no best hour; and editing your chart keeps it yours."""
    page = open_app(browser, coverage, app_url, saved=[])
    page.click("#yd-slot .yd-invite"); assert "Cast your own chart first" in page.inner_text(".yd-sheet")
    page.click(".yd-sheet [data-yd=cast]"); page.wait_for_selector("#scr-chart.on")
    page.close()
    typed = [{**SAMPLES[1], "timezone": None, "utc_offset": 5.5, "name": ""}]
    page = open_app(browser, coverage, app_url, saved=typed)
    page.evaluate(f"localStorage.setItem('gl-me', {json.dumps(typed[0]['id'])})")
    page.route("**/api/yourday?*", lambda r: r.abort())
    page.evaluate("document.getElementById('pj-day').value = '2026-12-22'; document.getElementById('pj-day').dispatchEvent(new Event('change'))")
    page.wait_for_timeout(1500); assert page.locator("#yd-card").count() == 0
    page.unroute("**/api/yourday?*")
    page.evaluate("document.getElementById('pj-day').value = '2026-12-23'; document.getElementById('pj-day').dispatchEvent(new Event('change'))")
    page.wait_for_selector("#yd-card", timeout=30000); assert "My Chart" in page.inner_text("#yd-card")
    # draw the card and the screen for a day with no best hour, a single Tara and a mixed Moon, in both languages
    page.evaluate("""() => { const Y = window.GLYourDay;
        const base = { date: '2027-01-05', sunrise: '2027-01-05T07:15', sunset: '2027-01-05T17:40',
          natal: { moon_sign: 'Libra', nakshatra: 'Swati', lagna: 'Pisces', bird: 'Crow' }, verdict: 'ordinary',
          headline: 'An ordinary day for you', headline_hi: 'आज आपके लिए सामान्य दिन', why: 'Janma Tara and the Moon 2nd from yours.', why_hi: 'जन्म तारा।',
          chandra: [{ sign: 'Scorpio', house: 2, nature: 'mixed', start: '2027-01-05T07:15', end: '2027-01-05T17:40' }], chandrashtama: null,
          tara: [{ tara: 'Janma', tara_no: 1, count: 1, meaning: 'Birth', nature: 'mixed', nakshatra: 'Swati', start: '2027-01-04T20:00', end: '2027-01-05T22:00' }],
          dasha: null, bird: { name: 'Crow', yamas: [{ activity: 'Dying', start: '2027-01-05T07:15', end: '2027-01-05T17:40' }] },
          best: null, keep_clear: [], coming: [] };
        const out = [];
        for (const HI of [false, true]) { out.push(Y.card(base, 'X', HI, '')); out.push(Y.screen(base, 'X', 'Delhi', HI, '2027-01-05T09:00'));
          const fav = JSON.parse(JSON.stringify(base)); fav.chandra[0].nature = 'favourable'; fav.chandra[0].house = 3; out.push(Y.screen(fav, 'X', 'Delhi', HI, ''));
          const bad = JSON.parse(JSON.stringify(base)); bad.chandra[0].nature = 'unfavourable'; bad.chandra[0].house = 4; out.push(Y.screen(bad, 'X', 'Delhi', HI, ''));
          out.push(Y.sheet([{ id: 'a', name: '', date: '2000-01-01', place: '' }], 'a', HI, true)); }
        document.getElementById('scr-yourday').innerHTML = out.join(''); return out.length; }""")
    assert "No hour today" in page.inner_text("#scr-yourday")
    # the widgets get My Chart: Android through Preferences, iPhone through the app's own plugin (App Group)
    page.evaluate("window.GL_SHARE_ME()"); page.wait_for_timeout(100)
    prefs = page.evaluate("window.__gl.prefs['widget-me']")
    assert json.loads(prefs)["me"] == "2000-01-01|12:00|5.5|28.6139|77.2090"
    done(page, coverage)
    page = open_app(browser, coverage, app_url, platform="ios", saved=SAMPLES)
    page.evaluate("""() => { window.__gl.groupSets = []; window.Capacitor.registerPlugin = () => ({ set: async o => { window.__gl.groupSets.push(o); } }); }""")
    page.evaluate(f"localStorage.setItem('gl-me', {json.dumps(SAMPLES[1]['id'])})")
    tab(page, "saved"); page.click(f'li[data-id="{SAMPLES[2]["id"]}"] .sv-me'); page.click(f'li[data-id="{SAMPLES[2]["id"]}"] .sv-me')
    sets = page.evaluate("window.__gl.groupSets")
    assert sets[0]["key"] == "widget-me" and "Asia/Kolkata" in sets[0]["value"] and sets[-1]["value"] == ""
    assert "widget-me" not in page.evaluate("Object.keys(window.__gl.prefs)")
    done(page, coverage)


def test_app_says_its_version_on_every_engine_call(browser, coverage, app_url):
    """Step 4 (24 Dec 2026): every call from the app to the engine carries ?app=<version> <platform>, so the engine
    knows which versions are still in use before it drops an old field."""
    import urllib.parse
    ver = json.load(open(__import__("os").path.join(__import__("conftest").APP_DIR, "app", "package.json")))["version"]
    for platform in ("ios", "android"):
        page = open_app(browser, coverage, app_url, platform=platform)
        urls = []
        page.on("request", lambda r: urls.append(r.url) if "/api/" in r.url else None)
        tab(page, "ephemeris"); page.wait_for_selector("#eph-scroll table")
        cast(page)
        tags = {urllib.parse.parse_qs(urllib.parse.urlsplit(u).query).get("app", [None])[0] for u in urls}
        assert urls and tags == {f"{ver} {platform}"}, (tags, urls[:4])
        done(page, coverage)


def test_app_update_card(browser, coverage, app_url):
    """Update card (1.4.1, option A, 24 Dec 2026): a newer store version brings a card once, a few seconds after
    opening; Later keeps it away for 3 days; the button opens the store page; no card when the app is up to date."""
    import os
    ver = json.load(open(os.path.join(__import__("conftest").APP_DIR, "app", "package.json")))["version"]
    newer = ver.split(".")[0] + "." + ver.split(".")[1] + "." + str(int(ver.split(".")[2]) + 1)
    feed = lambda v: json.dumps({"engine": 1, "apps": {
        "ios": {"version": v, "url": "https://apps.apple.com/app/id6843372918", "new": {"en": ["Transits over your chart"], "hi": ["आपकी कुंडली पर गोचर"]}},
        "android": {"version": v, "url": "https://play.google.com/store/apps/details?id=com.grihalok.app", "new": {"en": ["Transits over your chart"], "hi": ["आपकी कुंडली पर गोचर"]}}}})
    def opened(platform, v, lang=None):
        page = make_page(browser, coverage, PHONE, native=True, platform=platform)
        page.route("**/api/version*", lambda r: r.fulfill(status=200, content_type="application/json", body=feed(v)))
        if lang:
            page.add_init_script(f"try {{ localStorage.setItem('gl-lang', {json.dumps(lang)}) }} catch (e) {{}}")
        page.goto(app_url + "index.html"); page.wait_for_selector("#scr-panchang.on #pj-out .card", timeout=30000)
        page.wait_for_timeout(3600)
        return page
    # iPhone, a newer version: the card, then Later
    page = opened("ios", newer)
    card = page.locator(".upd-sheet")
    assert card.count() == 1 and f"NavGraha {newer} Is Here" in card.inner_text()
    assert "Update on the App Store" in card.inner_text() and f"You have {ver}." in card.inner_text() and "Transits over your chart" in card.inner_text()
    page.click('[data-upd="later"]'); assert page.locator(".upd-shade").count() == 0
    snooze = json.loads(page.evaluate("localStorage.getItem('gl-upd')")); assert snooze["v"] == newer
    page.reload(); page.wait_for_selector("#scr-panchang.on #pj-out .card", timeout=30000); page.wait_for_timeout(3600)
    assert page.locator(".upd-sheet").count() == 0                                 # Later: not again for 3 days
    page.evaluate("localStorage.setItem('gl-upd', JSON.stringify({v: 'x', until: 0}))")
    page.reload(); page.wait_for_selector("#scr-panchang.on #pj-out .card", timeout=30000); page.wait_for_timeout(3600)
    page.click('[data-upd="go"]')                                                   # Update: the App Store page
    assert page.evaluate("window.__gl.opened").pop() == "https://apps.apple.com/app/id6843372918"
    done(page, coverage)
    # Android in Hindi; a tap outside the card closes it like Later
    page = opened("android", newer, lang="hi")
    t = page.locator(".upd-sheet.and").inner_text()
    assert "Google Play पर अपडेट करें" in t and "आपकी कुंडली पर गोचर" in t and "बाद में" in t
    page.mouse.click(200, 40); assert page.locator(".upd-shade").count() == 0
    done(page, coverage)
    # up to date, or the engine has an older one: no card
    for v in (ver, "1.0.0"):
        page = opened("android", v); assert page.locator(".upd-shade").count() == 0; done(page, coverage)
    # the engine cannot be reached, or the person has already moved on from the Panchang: no card
    page = make_page(browser, coverage, PHONE, native=True, platform="ios")
    page.route("**/api/version*", lambda r: r.fulfill(status=500, body="{}"))
    page.goto(app_url + "index.html"); page.wait_for_selector("#scr-panchang.on #pj-out .card", timeout=30000)
    page.wait_for_timeout(3600); assert page.locator(".upd-shade").count() == 0; done(page, coverage)
    page = make_page(browser, coverage, PHONE, native=True, platform="ios")
    page.route("**/api/version*", lambda r: r.fulfill(status=200, content_type="application/json", body=feed(newer)))
    page.goto(app_url + "index.html"); page.wait_for_selector("#scr-panchang.on #pj-out .card", timeout=30000)
    tab(page, "chart"); page.wait_for_timeout(3600); assert page.locator(".upd-shade").count() == 0; done(page, coverage)
    page = make_page(browser, coverage, PHONE, native=True, platform="ios")
    page.route("**/api/version*", lambda r: r.fulfill(status=200, content_type="application/json", body="{\"engine\": 1}"))
    page.goto(app_url + "index.html"); page.wait_for_selector("#scr-panchang.on #pj-out .card", timeout=30000)
    page.wait_for_timeout(3600); assert page.locator(".upd-shade").count() == 0; done(page, coverage)


def test_app_shared_pictures_carry_the_get_link(browser, coverage, app_url):
    """Shared pictures (24 Dec 2026, Arcchit): the Panchang picture, the chart picture and Share NavGraha all send
    navgraha.grihalok.com/get, which opens the right store; in Hindi the caption is in Hindi."""
    page = open_app(browser, coverage, app_url, platform="ios")
    page.click("[data-dh-share]")
    page.wait_for_function("window.__gl.shared.some(o => (o.files || []).length)")
    day = page.evaluate("window.__gl.shared.find(o => (o.files || []).length)")
    assert day["text"] == "From NavGraha by Griha Lok. Get the app: https://navgraha.grihalok.com/get"
    cast(page)
    page.click("[data-chshare]"); page.wait_for_selector(".csh-share"); page.wait_for_timeout(1200)
    page.evaluate("window.__gl.shared = []"); page.click(".csh-share")
    page.wait_for_function("window.__gl.shared.length > 0")
    assert "navgraha.grihalok.com/get" in page.evaluate("window.__gl.shared[0].text")
    page.evaluate("window.__gl.shared = []"); page.click(".csh-save"); page.wait_for_timeout(800)
    assert "text" not in page.evaluate("window.__gl.shared[0] || {}")          # Save Image: no caption
    if page.locator(".csh-x").count(): page.click(".csh-x")
    tab(page, "more"); page.evaluate("window.__gl.shared = []"); page.click("#share-app")
    page.wait_for_function("window.__gl.shared.length > 0")
    assert page.evaluate("window.__gl.shared[0].url") == "https://navgraha.grihalok.com/get"
    done(page, coverage)
    page = open_app(browser, coverage, app_url, platform="android", lang="hi")
    page.click("[data-dh-share]"); page.wait_for_function("window.__gl.shared.some(o => (o.files || []).length)")
    assert page.evaluate("window.__gl.shared.find(o => (o.files || []).length).text") == "गृह लोक का NavGraha। ऐप पाएँ: https://navgraha.grihalok.com/get"
    done(page, coverage)
