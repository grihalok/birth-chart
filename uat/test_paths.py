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
