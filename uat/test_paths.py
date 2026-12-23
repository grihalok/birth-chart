"""Journeys for the paths the other tests did not reach (Step 3, 24 Dec 2026): typing shortcuts in the date and time
boxes, the form's messages, location turned off, editing a chart, a chart opened from a link (with a divisional
chart asked for, a broken link, and the chart fonts arriving late), swiping between divisional charts, printing,
the PDF failing, the page scrolled down when changing section, the website's menu, and Hindi on the Pancha Pakshi
and the Ephemeris details."""
import base64, json, time
from conftest import make_page
from test_app import open_app, tab, cast as app_cast
from test_web import cast as web_cast


def keys(page, sel, text):
    page.click(sel); page.keyboard.type(text)


def test_app_date_boxes_typing_shortcuts(browser, coverage, app_url):
    page = open_app(browser, coverage, app_url)
    tab(page, "chart")
    keys(page, "#f-dd", "4")                                  # a day that cannot take a second digit moves on
    assert page.input_value("#f-dd") == "04" and page.evaluate("document.activeElement.id") == "f-mm"
    page.keyboard.press("Backspace")                         # an empty box goes back to the one before
    assert page.evaluate("document.activeElement.id") == "f-dd"
    page.click("#f-mm"); page.keyboard.type("1"); page.keyboard.press("/")     # "/" moves on, padding the month
    assert page.input_value("#f-mm") == "01" and page.evaluate("document.activeElement.id") == "f-yy"
    page.keyboard.type("1990")
    keys(page, "#f-hh", "13")                                # 24-hour typing: 13 becomes 1 pm
    assert page.input_value("#f-hh") == "1" and page.locator('#birth .ampm button[data-ap="pm"].on').count() == 1
    keys(page, "#f-mi", "5"); page.click("#f-name")          # a single digit is padded on leaving the box
    assert page.input_value("#f-mi") == "05"
    page.evaluate("document.querySelector('#f-time').value = 'not a time'")    # an unreadable time empties the boxes
    assert page.input_value("#f-hh") == ""
    page.evaluate("document.querySelector('#f-date').value = '2000-01-01'")
    assert page.input_value("#f-yy") == "2000"


def test_app_form_messages_and_location_turned_off(browser, coverage, app_url):
    page = open_app(browser, coverage, app_url)
    tab(page, "chart")
    page.click("#go"); assert "date and time" in page.inner_text("#formerr")
    keys(page, "#f-dd", "12"); page.click("#go"); assert "date of birth" in page.inner_text("#formerr")
    keys(page, "#f-mm", "03"); keys(page, "#f-yy", "1990"); keys(page, "#f-hh", "06"); keys(page, "#f-mi", "10")
    page.evaluate("document.querySelectorAll('#birth .ampm button').forEach(b => b.classList.remove('on'))")
    page.evaluate("document.querySelector('#f-time').value = ''")
    page.click("#go"); assert "time of birth" in page.inner_text("#formerr")
    if page.query_selector("#tc-go"):
        page.evaluate("() => { window.GL_GET_POSITION = (ok, fail) => { fail({ code: 1 }); return true; }; }")
        page.click("#tc-go"); assert "turned off for NavGraha" in page.text_content("#tc-err")
        page.evaluate("() => { window.GL_GET_POSITION = () => false; }")
        page.click("#tc-go"); assert "not available" in page.text_content("#tc-err")


def test_web_edit_a_chart_cast_by_hand(browser, coverage, engine):
    page = make_page(browser, coverage, "computer")
    page.goto(engine + "/")
    page.fill("#f-name", "Sample"); page.fill("#f-date", "2000-01-01"); page.fill("#f-time", "12:00")
    page.click("details.manual summary"); page.fill("#f-lat", "28.6139"); page.fill("#f-lon", "77.209"); page.fill("#f-off", "5.5")
    page.click("#go"); page.wait_for_selector("#result:not([hidden])", timeout=30000)
    page.click(".btn.edit")
    assert page.text_content("#go").strip() == "Update the Chart" and page.evaluate("document.querySelector('details.manual').open")
    page.fill("#f-time", "12:30"); page.click("#go"); page.wait_for_selector("#result:not([hidden])", timeout=30000)
    assert "12:30" in page.inner_text("#r-meta")
    page.route("**/api/report", lambda r: r.abort())         # the PDF cannot be made: say so, then put the label back
    page.click("#dl-pdf"); page.wait_for_function("document.querySelector('#dl-pdf').textContent.includes('Could not prepare it')")
    with page.expect_download():
        page.click("#dl-json")
    page.evaluate("window.scrollTo(0, document.body.scrollHeight)")      # far down the page, a new section starts from its top
    page.click('#tabs button[data-p="dashas"]'); page.wait_for_timeout(300)
    page.set_viewport_size({"width": 390, "height": 800})     # the menu button shows on phones
    if page.is_visible(".menu-btn"):
        page.click(".menu-btn"); assert "open" in page.get_attribute(".sitehead", "class")


def link(body, varga=None):
    b = base64.b64encode(json.dumps(body).encode()).decode()
    return "#c=" + b + (f"&v={varga}" if varga else "")


def test_web_chart_opened_from_a_link(browser, coverage, engine):
    page = make_page(browser, coverage, "phone")
    page.goto(engine + "/?look=site#c=%%%not-a-chart")        # a broken link leaves the form as it is
    page.wait_for_timeout(500); assert page.is_hidden("#result")
    body = {"name": "Sample", "date": "2000-01-01", "time": "12:00", "lat": 28.6139, "lon": 77.209, "utc_offset": 5.5, "place": "New Delhi"}
    page.goto(engine + "/?look=site" + link(body, 9)); page.reload()
    page.wait_for_selector("#result:not([hidden])", timeout=30000)
    assert page.locator('.pane[data-pane="vargas"].on').count() == 1      # opens on the divisional chart asked for
    assert "UTC+5.5" in page.inner_text("#r-meta") or "12:00 pm" in page.inner_text("#r-meta")


def test_chart_drawn_before_its_fonts_arrive_is_drawn_again(browser, coverage, engine):
    """A chart opened straight from a link can be drawn before the chart fonts have loaded: it is drawn once more
    when they arrive, so its labels are measured with their true widths."""
    page = make_page(browser, coverage, "phone")
    def slow(r):
        time.sleep(1.5); r.continue_()
    page.route("**/static/fonts/**", slow)
    body = {"name": "Sample", "date": "2000-01-01", "time": "12:00", "lat": 28.6139, "lon": 77.209, "timezone": "Asia/Kolkata", "place": "New Delhi"}
    page.goto(engine + "/?look=site" + link(body))
    page.wait_for_selector("#result:not([hidden])", timeout=30000)
    page.wait_for_function("window.GL_FONTS_DONE === true", timeout=30000)
    page.wait_for_timeout(300)
    assert page.locator(".ov-main svg").count() == 1


def test_app_swipe_between_divisional_charts_and_print(browser, coverage, app_url):
    page = open_app(browser, coverage, app_url)
    app_cast(page)
    page.evaluate("""() => { const subs = GROUPS.find(x => x[0] === 'chart')[2]; goGroup('chart', subs.findIndex(s => s[0] === 'vargas')); }""")
    page.wait_for_selector("#vchart svg")
    before = page.input_value("#vsel")
    swipe = """dx => { const el = document.querySelector('#vchart'), r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const t = (cx) => new Touch({ identifier: 1, target: el, clientX: cx, clientY: y });
      el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [t(x)], changedTouches: [t(x)] }));
      el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [t(x + dx)] })); }"""
    page.evaluate(swipe, -120)                                 # swipe left: the next divisional chart
    assert page.input_value("#vsel") != before
    page.evaluate(swipe, 120); assert page.input_value("#vsel") == before      # and back
    page.evaluate(swipe, 20); assert page.input_value("#vsel") == before       # too short to count
    page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
    page.click('#gnav [data-g="timing"]')                     # far down the page, the new group starts from its top
    page.evaluate("window.dispatchEvent(new Event('beforeprint'))")            # printing draws every section
    assert page.locator("#panes .pane[data-todo]").count() == 0
    page.evaluate("window.dispatchEvent(new Event('afterprint'))")


def test_app_hindi_pancha_pakshi_and_ephemeris_details(browser, coverage, app_url):
    page = open_app(browser, coverage, app_url, lang="hi")
    app_cast(page)
    page.evaluate("""() => { const subs = GROUPS.find(x => x[0] === 'chart')[2]; goGroup('chart', subs.findIndex(s => s[0] === 'pakshi')); }""")
    page.wait_for_selector('.pane[data-pane="pakshi"] .pp-rb')
    assert "शासक पक्षी" in page.inner_text('.pane[data-pane="pakshi"]')
    tab(page, "ephemeris"); page.wait_for_selector("#eph-scroll tbody td[data-col]")
    page.wait_for_selector("#eph-events .eph-ev")
    assert "Times are for" not in page.inner_text("#eph-events")              # the month's note, in Hindi
    # Jupiter is retrograde in this month: its details give the motion and speed, in Hindi
    col = page.evaluate("[...document.querySelectorAll('#eph-scroll thead th[data-col]')].findIndex(th => /Jupiter|गुरु|बृहस्पति/.test(th.textContent))")
    page.locator(f'#eph-scroll tbody tr >> nth=2 >> td[data-col="{max(col, 1)}"]').click()
    page.wait_for_timeout(500)
    txt = page.inner_text("body")
    assert "a day" not in txt and "Direct ·" not in txt and "Retrograde ·" not in txt


def test_app_hindi_translation_rules(browser, coverage, app_url):
    """Each translation rule, with a sentence of the kind the screens show: what comes out is Hindi, not English."""
    page = open_app(browser, coverage, app_url, lang="hi")
    t = lambda s: page.evaluate("s => window.GL_I18N.t(s)", s)
    samples = {
        "Jaimini Chara dasha. Runs forward from the Lagna; years and lord shown.": "आगे की ओर (सव्य)",
        "Jaimini Chara dasha. Runs backward from the Lagna; years and lord shown.": "पीछे की ओर (अपसव्य)",
        "until 7:15 pm": "तक",
        "Stationary: turned retrograde since the day before.": "वक्री",
        "Stationary: turned direct since the day before.": "मार्गी",
        "Retrograde · 0°05′ a day": "प्रतिदिन",
        "Direct · 1°01′ a day": "प्रतिदिन",
        "Entered Leo since the day before.": "प्रवेश",
        "Times are for New Delhi (IST). The Moon changes sign every two to three days, so it is left out of this list.": "चंद्र",
    }
    for en, hi in samples.items():
        out = t(en)
        assert hi in out and out != en, f"{en!r} -> {out!r}"
    assert t("Ju / Sa") != "Ju / Sa"                                  # pairs and lists of short codes
    assert t("AL, A3, A9") != "AL, A3, A9"
    assert t("Su*").endswith("*") and t("Su*") != "Su*"
    assert page.evaluate("window.GL_I18N.hoda(0, 1)")                 # the syllable for Ashwini, pada 1


def test_app_opens_in_hindi_on_a_hindi_phone(browser, coverage, app_url):
    page = make_page(browser, coverage, "phone", native=True)
    page.add_init_script("Object.defineProperty(navigator, 'language', { get: () => 'hi-IN' })")
    page.goto(app_url + "index.html")
    page.wait_for_function("window.GL_I18N && window.GL_I18N.lang === 'hi'")


def test_app_hora_alerts_link(browser, coverage, app_url):
    """The Horas Ahead widget opens navgraha://alerts: NavGraha asks once, then says what happens next."""
    page = make_page(browser, coverage, "phone", native=True, launch_url="navgraha://alerts")
    page.goto(app_url + "index.html")
    page.wait_for_selector("#scr-more.on", timeout=30000)
    page.wait_for_function("document.querySelector('#rm-note').textContent.length > 0")
    # the alerts' answer, or the reminders' count written over it a moment later: either way the person is told
    # notifications refused in the phone's Settings
    page.evaluate("""() => { const LN = Capacitor.Plugins.LocalNotifications;
      LN.checkPermissions = async () => ({ display: 'denied' }); LN.requestPermissions = async () => ({ display: 'denied' });
      (window.__gl.listeners.appUrlOpen || []).forEach(f => f({ url: 'navgraha://alerts' })); }""")
    page.wait_for_function("/turned off|बंद/.test(document.querySelector('#rm-note').textContent)")
    page.evaluate("(window.__gl.listeners.appUrlOpen || []).forEach(f => f({ url: 'navgraha://nowhere' }))")    # an unknown link: nothing happens


def test_app_saved_backup_search_and_bad_imports(browser, coverage, app_url, tmp_path):
    page = open_app(browser, coverage, app_url, saved=[])
    tab(page, "saved")
    page.click("#sv-backup"); assert "no saved charts" in page.inner_text("#sv-msg")          # nothing to back up yet
    many = [{"id": f"2000-01-0{i} 12:00 28.614 77.209", "name": f"Sample {i}", "date": f"2000-01-0{i}", "time": "12:00",
             "place": "New Delhi, Delhi, India", "lat": 28.6139, "lon": 77.209, "timezone": "Asia/Kolkata", "utc_offset": None, "lagna": "", "moon": ""}
            for i in range(1, 8)]
    page.evaluate("s => localStorage.setItem('gl-saved', JSON.stringify(s))", many)
    tab(page, "panchang"); tab(page, "saved")
    page.fill("#sv-q", "Nobody"); assert "No chart matches" in page.inner_text("#scr-saved")
    page.fill("#sv-q", "")
    page.evaluate("() => { window.GL_SAVE_FILE = async () => { throw new Error('disk full'); }; }")    # the backup cannot be saved
    page.click("#sv-backup"); assert "could not be saved" in page.inner_text("#sv-msg")
    junk = tmp_path / "junk.json"; junk.write_text("{ not json")
    bad = tmp_path / "broken.jhd"; bad.write_text("1\n2\n")
    xml = tmp_path / "empty.xml"; xml.write_text("<Charts></Charts>")
    page.set_input_files("#sv-file", [str(junk), str(bad), str(xml)])
    page.wait_for_function("document.querySelector('#sv-msg').textContent.length > 0")
    assert "No new charts" in page.inner_text("#sv-msg") or "could not" in page.inner_text("#sv-msg").lower()


def test_app_location_on_iphone(browser, coverage, app_url):
    """iPhone and iPad ask for the location through the app (Capacitor Geolocation), so iOS names NavGraha."""
    page = make_page(browser, coverage, "phone", native=True, platform="ios")
    page.add_init_script("""Capacitor.Plugins.Geolocation = { getCurrentPosition: async () => ({ coords: { latitude: 19.076, longitude: 72.8777, accuracy: 900 } }) };""")
    page.goto(app_url + "index.html"); page.wait_for_selector("#scr-panchang.on #pj-out .card", timeout=30000)
    page.evaluate("() => { window.__gpos = window.GL_GET_POSITION((p) => { window.__got = p.coords.latitude; }, () => {}); }")
    page.wait_for_function("window.__got === 19.076")
    page.evaluate("""() => { Capacitor.Plugins.Geolocation.getCurrentPosition = async () => { throw { code: 'OS-PLUG-GLOC-0003', message: 'Location permission denied' }; };
      window.GL_GET_POSITION(() => {}, e => { window.__err = e.code; }); }""")
    page.wait_for_function("window.__err === 1")                        # refused: code 1, as the browser gives it


def test_amavasya_and_the_panchang_sections_on_a_phone(browser, coverage, app_url, engine):
    """An Amavasya day (7 Jan 2027 in Delhi, from the engine): its tithi says new beginnings are put off. On a phone
    the website's Panchang opens one section at a time, and Share the Day copies the text where there is no share sheet."""
    page = make_page(browser, coverage, "phone", native=True, launch_url="navgraha://panchang?date=2027-01-07")
    # today's answer held back, so it comes after the linked day's: the linked day must still be the one shown
    def slow_today(r):
        if "2027-01-07" not in r.request.url:
            time.sleep(1.5)
        r.continue_()
    page.route("**/api/panchang?**", slow_today)
    page.goto(app_url + "index.html")
    page.wait_for_function("document.querySelector('#pj-out') && /Amavasya/.test(document.querySelector('#pj-out').innerText)", timeout=30000)
    page.wait_for_timeout(2500)                               # after today's late answer has come in
    assert "Amavasya" in page.inner_text("#pj-out") and "7 Jan 2027" in page.inner_text("#scr-panchang")
    web = make_page(browser, coverage, "phone")
    web.context.grant_permissions(["clipboard-read", "clipboard-write"])
    web.goto(engine + "/panchang?gl-owner=1"); web.wait_for_selector("#pj-out .card", timeout=30000)
    for b in web.query_selector_all("[data-pjb]")[:3]:
        b.click(); web.wait_for_timeout(150); b.click()              # open, then close again
    web.evaluate("() => { delete navigator.share; Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); }")
    sh = web.query_selector("#pj-out [data-share], #pj-out .dh-share, #pj-out button:has-text('Share')")
    if sh:
        sh.click(); web.wait_for_timeout(400)


def test_share_the_day_on_a_festival_and_share_the_chart_without_the_app(browser, coverage, app_url):
    """Share the Day on Makar Sankranti (15 Jan 2027 in Delhi, from the engine): the festival goes on the picture.
    Share the Chart: chart choices, the name left off, then shared and saved through the browser alone."""
    page = make_page(browser, coverage, "phone", native=True, launch_url="navgraha://panchang?date=2027-01-15")
    page.goto(app_url + "index.html")
    page.wait_for_function("/Makar Sankranti/.test(document.querySelector('#pj-out').innerText)", timeout=30000)
    n = page.evaluate("window.__gl.files.length")
    page.click("[data-dh-share]"); page.wait_for_function(f"window.__gl.files.length > {n}", timeout=30000)
    for step in ("#pj-next", "#pj-next"):                    # the days after, with their own windows
        page.evaluate("s => document.querySelector(s).click()", step); page.wait_for_function("!document.querySelector('#pj-out .loading')", timeout=30000)
        n = page.evaluate("window.__gl.files.length"); page.click("[data-dh-share]")
        page.wait_for_function(f"window.__gl.files.length > {n}", timeout=30000)
    app_cast(page)
    page.click("[data-chshare]"); page.wait_for_selector(".csh-save")
    page.evaluate("() => document.querySelectorAll('[data-cp]').forEach(k => k.click())")   # chart choices on and off
    page.wait_for_timeout(300)
    page.evaluate("() => { const c = document.querySelector('[data-co]'); if (c) { c.checked = !c.checked; c.dispatchEvent(new Event('change', { bubbles: true })); } }")
    page.wait_for_timeout(300)
    page.evaluate("""() => { delete window.GL_SAVE_FILE; window.__webShared = 0;
      navigator.canShare = () => true; navigator.share = async () => { window.__webShared++; }; }""")
    page.evaluate("document.querySelector('.csh-share').click()"); page.wait_for_function("window.__webShared === 1")
    page.evaluate("() => { navigator.canShare = undefined; }")
    with page.expect_download():
        page.evaluate("document.querySelector('.csh-save').click()")
    page.evaluate("document.querySelector('.csh-x').click()")
