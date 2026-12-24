"""UAT on the website front end (navgraha.grihalok.com pages, also shown inside www.grihalok.com)."""
import base64, json

import pytest

from conftest import make_page, done, pj_sheet, pj_go, pj_date

SAMPLE = {"name": "Sample", "date": "2000-01-01", "time": "12:00", "place": "Delhi"}


def cast(page, name="Sample", date="2000-01-01", time="12:00", place="delhi"):
    page.fill("#f-name", name)
    page.fill("#f-date", date)
    page.fill("#f-time", time)
    page.fill("#f-place", place)
    page.wait_for_selector("#suggest.open button")
    page.keyboard.press("ArrowDown"); page.keyboard.press("ArrowUp"); page.keyboard.press("ArrowDown")
    page.keyboard.press("Enter")
    page.click("#go")
    page.wait_for_selector("#result:not([hidden])", timeout=30000)


EXPLORE_JS = """([scope, skip]) => {
  // every visible control in scope, used the way a curious person would: each button and expander, each option of
  // each list, a date in each date box. Parts redrawn by a click are looked at again, up to six passes.
  const vis = e => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length);
  const root = () => document.querySelector(scope) || document.body;
  const skipped = e => skip.some(s => e.closest(s));
  const sig = e => e.tagName + "|" + (e.id || "") + "|" + [...e.attributes].filter(a => a.name.startsWith("data-")).map(a => a.name + "=" + a.value).join(",") + "|" + (e.textContent || "").trim().slice(0, 40);
  const done = new Set(); let n = 0;
  const VAL = { date: "2027-01-15", "datetime-local": "2027-01-15T10:00", time: "10:00", month: "2027-01" };
  for (let pass = 0; pass < 6; pass++) {
    let acted = 0;
    for (const sel of root().querySelectorAll("select")) {
      if (!vis(sel) || skipped(sel) || done.has(sig(sel))) continue;
      done.add(sig(sel)); acted++;
      const keep = sel.value, opts = [...sel.options].map(o => o.value).slice(0, 40);
      for (const v of opts) { if (!sel.isConnected) break; sel.value = v; sel.dispatchEvent(new Event("change", {bubbles: true})); n++; }
      if (sel.isConnected) { sel.value = keep; sel.dispatchEvent(new Event("change", {bubbles: true})); }
    }
    for (const inp of root().querySelectorAll("input[type=date], input[type=datetime-local], input[type=time], input[type=month]")) {
      if (!vis(inp) || skipped(inp) || done.has(sig(inp))) continue;
      done.add(sig(inp)); acted++;
      inp.value = VAL[inp.type]; inp.dispatchEvent(new Event("input", {bubbles: true})); inp.dispatchEvent(new Event("change", {bubbles: true})); n++;
    }
    for (const b of root().querySelectorAll("button, summary, [role=tab], [data-p], [tabindex], input[type=checkbox], input[type=radio], tbody td[data-col], thead th[data-col]")) {
      if (!b.isConnected || !vis(b) || skipped(b) || done.has(sig(b))) continue;
      done.add(sig(b)); acted++; b.click(); n++;
    }
    if (!acted) break;
  }
  return n;
}"""


def explore(page, scope, skip=("#dl-pdf", "#dl-json", ".another", ".btn.edit", "a[href]", "#tabs", "[data-chshare]")):
    """Use every visible control inside `scope`, like a curious person would."""
    n = page.evaluate(EXPLORE_JS, [scope, list(skip)])
    page.wait_for_timeout(150)
    return n


def test_cast_a_chart_and_read_every_section(browser, coverage, engine, viewport):
    page = make_page(browser, coverage, viewport)
    page.goto(engine + "/")
    cast(page)
    assert page.inner_text("#r-name").strip() == "Sample"
    meta = page.inner_text("#r-meta")
    assert "01 Jan 2000" in meta and "Delhi" in meta
    tabs = page.query_selector_all("#tabs button")
    assert len(tabs) >= 8
    for t in tabs:
        t.click()
        explore(page, "#panes")
    # chart styles
    for style in ("North", "South", "East"):
        for b in page.query_selector_all(f"button:text-is('{style}')"):
            if b.is_visible():
                b.click()
    done(page, coverage)


def test_pdf_report_and_data_download(browser, coverage, engine, viewport):
    page = make_page(browser, coverage, viewport)
    page.goto(engine + "/")
    cast(page)
    with page.expect_download(timeout=60000) as d:
        page.click("#dl-pdf")
    assert d.value.suggested_filename == "Griha Lok - Sample.pdf"
    with page.expect_download() as d2:
        page.click("#dl-json")
    assert d2.value.suggested_filename.endswith(".json")
    done(page, coverage)


def test_edit_details_update_and_cast_another(browser, coverage, engine, viewport):
    page = make_page(browser, coverage, viewport)
    page.goto(engine + "/")
    cast(page)
    page.click(".btn.edit")
    assert page.input_value("#f-date") == "2000-01-01"
    assert page.text_content("#go") == "Update the Chart"
    page.click("#edit-cancel")
    assert page.is_visible("#result")
    page.click(".btn.edit")
    page.fill("#f-time", "13:30")
    page.click("#go")
    page.wait_for_selector("#result:not([hidden])")
    assert "1:30 pm" in page.inner_text("#r-meta") or "13:30" in page.inner_text("#r-meta")
    page.click(".another")
    assert page.input_value("#f-date") == ""
    done(page, coverage)


def test_coordinates_by_hand_and_form_errors(browser, coverage, engine, viewport):
    page = make_page(browser, coverage, viewport)
    page.goto(engine + "/")
    page.evaluate("document.querySelector('#birth').noValidate = true")  # the app's own messages, past the browser's
    page.click("#go")
    assert "date and time" in page.inner_text("#formerr")
    page.fill("#f-date", "1990-03-21"); page.fill("#f-time", "06:10")
    page.click("#go")
    assert "place" in page.inner_text("#formerr")
    page.click("details.manual summary")
    page.fill("#f-lat", "51.5074"); page.fill("#f-lon", "-0.1278")
    page.click("#go")
    assert "UTC offset" in page.inner_text("#formerr")
    page.fill("#f-off", "0")
    page.click("#go")
    page.wait_for_selector("#result:not([hidden])")
    # the town is not needed once the coordinates are typed in (19 Dec 2026): the coordinates stand for the place
    assert page.get_attribute("#f-place", "required") is None
    assert "51.5074" in page.inner_text("#r-meta")
    # a place that is not in the list
    page.click(".another")
    page.fill("#f-place", "zzqqxx")
    page.wait_for_selector("#suggest.open")
    assert "No match" in page.inner_text("#suggest")
    page.click("body")
    done(page, coverage)


def test_server_refusal_is_shown(browser, coverage, engine, viewport):
    page = make_page(browser, coverage, viewport)
    page.goto(engine + "/")
    page.evaluate("document.querySelector('#birth').noValidate = true")
    page.click("details.manual summary")
    page.fill("#f-date", "2000-01-01"); page.fill("#f-time", "12:00")
    page.fill("#f-lat", "80"); page.fill("#f-lon", "10"); page.fill("#f-off", "1")
    page.click("#go")
    page.wait_for_function("document.querySelector('#formerr').textContent.length > 0")
    done(page, coverage)


def test_embedded_on_grihalok_opens_chart_page(browser, coverage, engine, viewport):
    page = make_page(browser, coverage, viewport)
    page.add_init_script("window.__opened = []; window.open = (u) => { window.__opened.push(u); return {}; };")
    page.goto(engine + "/?embed=1&look=site")
    page.fill("#f-date", "2000-01-01"); page.fill("#f-time", "12:00")
    page.fill("#f-place", "delhi"); page.wait_for_selector("#suggest.open button"); page.click("#suggest button")
    page.click("#go")
    page.wait_for_function("window.__opened.length > 0")
    url = page.evaluate("window.__opened[0]")
    assert "/chart#c=" in url and url.startswith("https://www.grihalok.com")
    assert "opened in a new tab" in page.inner_text(".handoff")
    done(page, coverage)


def test_kundli_milan_on_the_website(browser, coverage, engine, viewport):
    """grihalok.com/birth-chart: the Birth Chart / Kundli Milan switch and the matching screen (15 Dec 2026)."""
    page = make_page(browser, coverage, viewport)
    page.goto(engine + "/?embed=1&look=site&gl-owner=1")
    assert page.is_visible("#birth-card") and not page.is_visible("#km-sec")
    page.click("[data-kmw=milan]")
    assert page.is_visible("#km-sec") and not page.is_visible("#birth-card") and not page.is_visible("#transit-card")
    assert page.locator(".km-pick").count() == 0                 # no saved charts on the website
    for i, (nm, d, t, pl) in enumerate([("Rahul", "1994-03-12", "10:20:00", "delhi"), ("Ananya", "1996-08-25", "06:45:00", "jaipur")]):
        f = page.locator(".km-fields").nth(i)
        f.locator(".km-name").fill(nm); f.locator(".km-date").fill(d); f.locator(".km-time").fill(t)
        f.locator(".km-place").fill(pl); f.locator(".km-suggest button").first.click()
    page.click(".km-go"); page.wait_for_selector(".km-res", timeout=30000)
    assert "Parashara" not in page.inner_text("#km-sec")
    assert page.get_attribute(".km-book", "target") == "_top"
    assert page.get_attribute(".km-book", "href").endswith("/services/marriage-matching")
    with page.expect_download() as dl:
        page.click(".km-share")
    assert dl.value.suggested_filename.endswith(".png")
    page.evaluate("() => { navigator.canShare = () => true; window.__shared = 0; navigator.share = async () => { window.__shared++; }; }")
    page.click(".km-share"); page.wait_for_function("window.__shared === 1")              # phones: the share sheet
    page.evaluate("() => { navigator.share = async () => { const e = new Error('x'); e.name = 'AbortError'; throw e; }; }")
    page.click(".km-share"); page.wait_for_timeout(300)                                   # closed by the visitor: nothing else happens
    page.click("[data-kmw=chart]")
    assert page.is_visible("#birth-card") and not page.is_visible("#km-sec")
    coverage.collect(page)                                       # the next page load starts the scripts afresh
    page.goto(engine + "/?embed=1&look=site&tab=milan")          # a link straight to Kundli Milan
    assert page.is_visible("#km-sec")
    done(page, coverage)


def test_current_transit_chart_on_the_website(browser, coverage, engine, viewport):
    page = make_page(browser, coverage, viewport)
    page.add_init_script("window.__opened = []; window.open = (u) => { const w = { location: { href: '' } }; window.__opened.push(w); return w; };")
    page.context.grant_permissions(["geolocation"]); page.context.set_geolocation({"latitude": 28.6139, "longitude": 77.209})
    page.goto(engine + "/?embed=1&look=site")
    page.click("#tc-go")
    page.wait_for_function("window.__opened.length > 0 && window.__opened[0].location.href.includes('#c=')")
    assert "/chart#c=" in page.evaluate("window.__opened[0].location.href")
    # location refused: the message, and the tab opened at the click is closed again
    page2 = make_page(browser, coverage, viewport)
    page2.add_init_script("window.__closed = 0; window.open = () => ({ close() { window.__closed++; } });"
                          "navigator.geolocation.getCurrentPosition = (ok, bad) => bad({ code: 1 });")
    page2.goto(engine + "/?embed=1&look=site")
    page2.click("#tc-go")
    assert "blocked in this browser" in page2.inner_text("#tc-err")
    assert page2.evaluate("window.__closed") == 1
    done(page2, coverage)
    done(page, coverage)


def test_transit_screen_on_the_website(browser, coverage, engine, viewport):
    """Timing › Transits on grihalok.com uses the app's Transit screen, with the transits small in saffron over the chart (16 Dec 2026)."""
    body = {"name": "Sample", "date": "2000-01-01", "time": "12:00", "lat": 28.6139, "lon": 77.209,
            "timezone": "Asia/Kolkata", "utc_offset": None, "place": "New Delhi"}
    h = base64.b64encode(json.dumps(body).encode()).decode()
    page = make_page(browser, coverage, viewport)
    page.goto(f"{engine}/?embed=1&look=site#c={h}")
    page.wait_for_selector("#result:not([hidden])", timeout=30000)
    page.click('#gnav [data-g="timing"]'); page.click('#gnav .g-sub button:has-text("Transits")')
    page.wait_for_selector("#tx-root .tx-card", timeout=30000)
    assert "From My Lagna" not in page.inner_text("#tx-root table")
    assert "place of birth" in page.inner_text("#tx-root .tx-change")
    page.click('#tx-root [data-tx="natal"]')
    # North (23 Dec 2026): the birth chart inside, the transits with their degrees in the outer band
    assert page.locator("#tx-root svg.trring text.rg").count() >= 5
    assert page.locator("#tx-root svg.trring text.rd").count() >= 5
    assert "transits around it, with degrees" in page.inner_text("#tx-root .cap")
    page.select_option("#tx-root [data-style-sel]", "south")
    page.wait_for_selector("#tx-root svg text.nt.tr")
    assert page.locator("#tx-root svg text.nt.tr").count() >= 5                     # South: the transiting grahas small, in saffron, in the houses
    assert "transits in saffron" in page.inner_text("#tx-root .cap")
    page.click('#tx-root [data-tx="sky"]')
    page.click('#tx-root [data-tx="change"]'); page.fill("#tx-at", "2027-03-01T10:00"); page.dispatch_event("#tx-at", "change")
    page.wait_for_function("document.querySelector('#tx-root .tx-top h2').textContent.includes('2027')")
    page.select_option("#tx-filter", "all")
    if page.locator('#tx-root [data-tx="all"]').count(): page.click('#tx-root [data-tx="all"]')
    page.click('#tx-root [data-tx="now"]')
    page.wait_for_function("!document.querySelector('#tx-root .tx-top h2').textContent.includes('2027')")
    page.wait_for_timeout(1500)
    page.route("**/api/transit", lambda r: r.abort())
    page.select_option("#tx-root [data-style-sel]", "north")            # redrawn for now, so fetched again: fails
    page.wait_for_function("document.querySelector('#tx-root').innerText.includes('could not be loaded')")
    done(page, coverage)


def test_chart_page_from_the_handoff_draws_in_place(browser, coverage, engine, viewport):
    body = {"name": "Sample", "date": "2000-01-01", "time": "12:00", "lat": 28.6139, "lon": 77.209,
            "timezone": "Asia/Kolkata", "utc_offset": None, "place": "New Delhi"}
    h = base64.b64encode(json.dumps(body).encode()).decode()
    for path in ("/", "/?embed=1&look=site"):
        page = make_page(browser, coverage, viewport)
        page.goto(f"{engine}{path}#c={h}")
        page.wait_for_selector("#result:not([hidden])", timeout=30000)
        assert page.inner_text("#r-name").strip() == "Sample"
        assert "#c=" not in page.url
        done(page, coverage)


def test_city_panchang_opens_on_its_city(browser, coverage, engine):
    """grihalok.com/panchang/<city> embeds the Panchang set to that city (15 Dec 2026)."""
    page = make_page(browser, coverage, "phone")
    page.goto(engine + "/panchang?embed=1&look=site&city=gurugram&gl-owner=1")
    page.wait_for_selector("#pj-out .card", timeout=30000)
    assert page.input_value("#pj-place").startswith("Gurugram")
    done(page, coverage)


def test_daily_panchang_page(browser, coverage, engine, viewport):
    page = make_page(browser, coverage, viewport)
    panchang_journey(page, coverage, engine + "/panchang?gl-owner=1")


def panchang_journey(page, coverage, url):
    page.context.grant_permissions(["geolocation"])
    page.context.set_geolocation({"latitude": 19.076, "longitude": 72.8777})
    page.clock.install()
    page.goto(url)
    page.wait_for_selector("#pj-out .card", timeout=30000)
    assert "New Delhi" in page.input_value("#pj-place")
    page.evaluate("() => { navigator.share = async () => {}; }")
    explore(page, "#pj-out", skip=("a[href]",))
    for t in page.query_selector_all("[data-nwt]"):
        t.focus(); page.keyboard.press("Enter"); page.keyboard.press(" ")
    # sub-horas: every hora in the lists opens to its 7 sub-horas
    hd = page.query_selector_all("#pj-out details.pj-hd")
    assert len(hd) >= 12 and all(len(x.query_selector_all(".pj-sr")) == 7 for x in hd)
    closed = page.query_selector("#pj-out details.pj-hd:not([open]) > summary")
    if closed and closed.is_visible():
        closed.click(); assert closed.evaluate("s => s.parentElement.open")
    # the day moves on by itself, and the page refreshes today's marks
    page.clock.run_for(6 * 60 * 1000)
    day = page.input_value("#pj-day")
    pj_go(page, "next"); page.wait_for_function(f"document.querySelector('#pj-day').value !== '{day}'")
    pj_go(page, "prev"); pj_go(page, "prev")
    pj_date(page, "2026-12-15")
    page.wait_for_function("document.querySelector('#pj-out').innerText.includes('15 Dec 2026')")
    pj_go(page, "today")
    # another place, by keyboard and by tap
    pj_sheet(page); page.click("#pj-place"); page.fill("#pj-place", "londo"); page.clock.run_for(400)
    page.wait_for_selector("#pj-suggest.open button")
    page.keyboard.press("ArrowDown"); page.keyboard.press("ArrowUp"); page.keyboard.press("ArrowDown"); page.keyboard.press("Enter")
    page.wait_for_function("document.querySelector('#pj-place').value.includes('London')")
    pj_sheet(page); page.fill("#pj-place", "mumb"); page.clock.run_for(400); page.wait_for_selector("#pj-suggest.open button"); page.click("#pj-suggest button")
    pj_sheet(page); page.fill("#pj-place", "x"); page.fill("#pj-place", "zzqqxx"); page.clock.run_for(400); page.wait_for_selector("#pj-suggest.open .loading")
    page.click("#pj-out") if not page.is_visible(".pj-tools.pj-open") else page.click(".pj-calk")
    page.click("#pj-here")
    page.wait_for_function("document.querySelector('#pj-place').value.startsWith('Your location')")
    # remembered on the next visit; menu on small screens
    coverage.collect(page)        # a reload starts the page's scripts afresh
    page.reload(); page.wait_for_selector("#pj-out .card")
    assert page.input_value("#pj-place").startswith("Your location")
    if page.is_visible(".menu-btn"):
        page.click(".menu-btn")
    page.evaluate("window.dispatchEvent(new Event('gl-lang'))")
    done(page, coverage)


def test_panchang_when_the_server_fails(browser, coverage, engine, viewport):
    page = make_page(browser, coverage, viewport)
    panchang_failure(page, coverage, engine + "/panchang?embed=1&look=site&gl-owner=0")


def panchang_failure(page, coverage, url):
    page.route("**/api/panchang?**", lambda r: r.fulfill(status=500, body="no"))
    page.route("**/api/places?**", lambda r: r.abort())
    page.goto(url)
    page.wait_for_selector("text=could not be loaded")
    page.fill("#pj-place", "delhi"); page.wait_for_selector("#pj-suggest.open")
    page.evaluate("() => { navigator.geolocation.getCurrentPosition = (ok, bad) => bad({code: 1}); }")
    page.click("#pj-here")
    assert page.text_content("#pj-here") == "Use My Location"
    done(page, coverage)


def test_pages_inside_a_frame_report_their_height(browser, coverage, engine):
    page = make_page(browser, coverage, "computer")
    page.goto(engine + "/static/../")  # any page of the engine's own origin, then two frames of ours in it
    page.set_content(f'<iframe src="{engine}/panchang" width="900" height="600"></iframe><iframe src="{engine}/" width="900" height="600"></iframe>')
    page.wait_for_function("() => [...document.querySelectorAll('iframe')].every(f => f.contentDocument && f.contentDocument.readyState === 'complete')")
    page.wait_for_timeout(1500)
    done(page, coverage)


@pytest.mark.parametrize("path", ["/panchang-card", "/home-kundli", "/home-courses", "/courses-tribute"])
def test_site_embeds_load_without_errors(browser, coverage, engine, viewport, path):
    page = make_page(browser, coverage, viewport)
    page.goto(engine + path)
    page.wait_for_load_state("networkidle")
    done(page, coverage)


def test_western_aspects_on_the_kp_page(browser, coverage, engine, viewport):
    page = make_page(browser, coverage, viewport)
    page.goto(engine + "/")
    cast(page)
    page.click("#tabs button[data-p=kp]")
    page.click("[data-itk=wa]")
    page.wait_for_selector(".asp-tr table.asp-t", state="attached", timeout=30000)
    tables = page.query_selector_all("[data-itp=wa] table.asp-t")
    assert len(tables) == 3
    # desktop KP Star One (18 Dec 2026): the Lagna row and all twelve bodies, Rahu and Ketu included
    assert page.locator("[data-itp=wa] table.asp-t").nth(0).locator("tbody tr").count() == 13
    assert page.locator("[data-itp=wa] table.asp-t").nth(0).locator("tbody tr").nth(0).inner_text().lower().startswith("lagna")
    assert page.locator("[data-itp=wa] table.asp-t").nth(1).locator("tbody tr").count() == 12
    assert "Conjunction" in page.inner_text("[data-itp=wa]")
    for k in ("pc", "tr", "pp", "tr"):
        page.click(f"[data-it=wa] [data-itk={k}]")
        assert page.locator(f"[data-it=wa] [data-itp={k}].on").count() == 1
    # wait for the Now answer itself: the table is already on the page, and a Now answer arriving after the date
    # is typed redraws the box and drops the typed date (the build server, 24 Dec 2026)
    with page.expect_response("**/api/transit*"):
        page.click("#asp-now")
    page.wait_for_selector(".asp-tr table.asp-t")
    page.fill("#asp-at", "2027-01-15T10:00"); page.dispatch_event("#asp-at", "change")
    page.wait_for_function("document.querySelector('#asp-at') && document.querySelector('#asp-at').value === '2027-01-15T10:00'")
    page.route("**/api/transit", lambda r: r.abort())
    page.click("#asp-now"); page.wait_for_selector(".asp-tr .note")
    assert "could not be loaded" in page.inner_text(".asp-tr")
    done(page, coverage)


def test_pancha_pakshi_cards(browser, coverage, engine, viewport):
    page = make_page(browser, coverage, viewport)
    page.goto(engine + "/")
    cast(page)
    page.click("#tabs button[data-p=pakshi]")
    page.wait_for_selector(".pp-birdc .pp-name")
    assert page.locator(".pp-birdc .pp-chip.fr").count() >= 1
    birth = '[data-it=pp] > [data-itp=birth]'
    assert page.locator(f"{birth} .pp-hero").count() == 1
    assert page.locator(f"{birth} details.pp-yama.cur[open]").count() == 1        # the yama of the birth opens by itself
    assert page.locator(f"{birth} .pp-sr.pp-now").count() == 1
    page.click("[data-it=pp] > .it-bar [data-itk=now]")
    page.wait_for_selector("[data-itp=now] .pp-hero .pp-bar", timeout=30000)
    assert page.locator("[data-itp=now] details.pp-yama").count() == 10
    for k in ("night", "day", "night"):
        page.click(f"[data-it=ppdn-now] > .it-bar [data-itk={k}]")
        assert page.locator(f"[data-it=ppdn-now] > [data-itp={k}].on").count() == 1
    night = "[data-it=ppdn-now] > [data-itp=night] details.pp-yama"
    before = page.locator(f"{night}[open]").count()            # at night the current yama is already open
    page.click(f"{night}:not([open]) >> nth=0 >> summary")
    assert page.locator(f"{night}[open]").count() == before + 1
    page.fill("#pp-at", "2027-01-15T23:30"); page.dispatch_event("#pp-at", "change")
    page.wait_for_function("document.querySelector('#pp-at') && document.querySelector('#pp-at').value === '2027-01-15T23:30'", timeout=30000)
    assert page.locator("[data-it=ppdn-now] > [data-itp=night].on").count() == 1     # a night moment opens on Night
    with page.expect_response(lambda r: "/api/pakshi" in r.url, timeout=30000):     # let "Now" finish loading first
        page.click("#pp-now")
    page.wait_for_selector("[data-itp=now] .pp-hero", timeout=30000)
    page.wait_for_load_state("networkidle")                  # every earlier table request has landed before the failure check
    # the failure check (16 Dec 2026): every table request now fails inside the page, after any late one has landed,
    # so a reply already on its way cannot redraw the pane in the middle of the check
    msg = page.evaluate("""async () => {
        await new Promise(r => setTimeout(r, 1500));
        const f = window.fetch; window.fetch = (u, ...a) => String(u).includes('/api/pakshi') ? Promise.reject(new Error('offline')) : f(u, ...a);
        try { delete C._pp; const p = document.querySelector('.pane[data-pane=pakshi]'); p.innerHTML = panePakshi();
          await loadPakshi(); await new Promise(r => setTimeout(r, 50));
          const l = p.querySelector('.pp-loading'); return l ? l.textContent : p.innerText.slice(0, 200); }
        finally { window.fetch = f; } }""")
    assert "could not be loaded" in msg, msg
    done(page, coverage)


def test_opens_on_the_divisional_chart_asked_for(browser, coverage, engine, viewport):
    page = make_page(browser, coverage, viewport)
    page.goto(engine + "/?varga=150")
    cast(page)
    assert page.locator("#tabs button.on").get_attribute("data-p") == "vargas"
    assert page.eval_on_selector("#vsel", "e => e.value") == "D150"
    assert "NADIAMSA" in page.inner_text("#vinfo thead").upper() and "Deva Keralam" in page.inner_text("#vinfo")
    page.select_option("#vsel", "D9")
    assert "DEITY" in page.inner_text("#vinfo thead").upper()
    done(page, coverage)


@pytest.mark.parametrize("viewport", ["computer", "phone"])
def test_jaimini_readings_on_the_website(browser, coverage, engine, viewport):
    """The Jaimini readings from The Jaimini Code (17 Dec 2026) on the website's chart page."""
    page = make_page(browser, coverage, viewport)
    page.goto(engine + "/?look=site")
    cast(page)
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
    assert page.get_attribute("#jread a.jcourse", "target") == "_top"
    if viewport == "phone":       # one chart at a time, with the switch
        page.click('#jread .kk-sw [data-kk="s"]')
        assert page.is_visible("#jread .kk-s") and not page.is_visible("#jread .kk-k")
    else:                         # both side by side, no switch
        assert page.is_visible("#jread .kk-k") and page.is_visible("#jread .kk-s") and not page.is_visible("#jread .kk-sw")
    done(page, coverage)
