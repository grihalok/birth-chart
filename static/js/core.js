/* Griha Lok chart page, part 1 of 8: The page set-up, place search, the date and time of birth, Cast Current Transit Chart and casting a chart.
   One of the files that together were app.js (split 23 Dec 2026); they load in this order and share their names:
   core, charts, panes, jaimini, kp, transits, pakshi, render. */
window.GL_T12 = window.GL_T12 || function (x) {   // "19:04" or "2026-12-06T19:04[:ss]" -> "7:04 pm" (12-hour clock, Arcchit, 6 Dec 2026)
  const m = String(x ?? "").match(/(?:T| |^)(\d{1,2}):(\d{2})(?::(\d{2}))?/); if (!m) return x;
  const h = +m[1]; return `${h % 12 || 12}:${m[2]}${m[3] !== undefined ? ":" + m[3] : ""} ${h < 12 ? "am" : "pm"}`;
};
const t12 = window.GL_T12;
// the chart fonts, loaded now rather than when the first chart needs them, so labels are measured with their true widths
window.GL_FONTS = document.fonts && document.fonts.load ? Promise.all(["700 26px 'EB Garamond'", "600 13px 'EB Garamond'", "italic 600 13px 'EB Garamond'",
  "600 11.5px Cinzel", "700 11.5px Cinzel", "600 11px Inter", "700 11.5px Inter", "800 11.5px Inter"].map(f => document.fonts.load(f).catch(() => null)))
  .then(() => { window.GL_FONTS_DONE = true; }) : null;
// embed mode: inside grihalok.com the site's own header and footer are shown, so hide ours
(function () {
  const q = new URLSearchParams(location.search);
  if (q.get("embed") === "1" || window.self !== window.top) document.body.classList.add("embed");
  if (q.get("look") === "site") document.body.classList.add("site-look");
  // ?varga=150 (the site's divisional chart calculator pages, 15 Dec 2026): the chart opens on that divisional chart
  const vg = q.get("varga"); if (vg && /^\d{1,3}$/.test(vg)) window._openVarga = "D" + vg;
  const mb = document.querySelector(".menu-btn");
  if (mb) mb.addEventListener("click", () => document.querySelector(".sitehead").classList.toggle("open"));
  // tell a host page how tall we are, so it can size the frame
  if (window.self !== window.top && "ResizeObserver" in window) {
    new ResizeObserver(() => parent.postMessage({ type: "gl-chart-height", height: document.documentElement.scrollHeight }, "*"))
      .observe(document.body);
  }
})();
/* Griha Lok birth chart front end. Plain JavaScript, no build step (the same files go into the phone app).
   API base: same site by default; the app build sets window.GL_API = "https://navgraha.grihalok.com". */
"use strict";
const API = (window.GL_API || "").replace(/\/$/, "");
/* the phone app's Chart section layout (Arcchit, 16 Dec 2026): grouped tabs, slim header, one chart at a time, compact lists */
// the website (grihalok.com, look=site) takes the same chart layout as the app (Arcchit, 16 Dec 2026)
const APPUI = !!window.GL_APP || new URLSearchParams(location.search).get("look") === "site";
if (APPUI) document.addEventListener("DOMContentLoaded", () => document.body.classList.add("newui"));
if (APPUI && document.body) document.body.classList.add("newui");
/* Owner's own browser: open the page once with ?gl-owner=1 and its charts and PDFs are left out of the
   usage counter (/stats). ?gl-owner=0 undoes it. Kept only in this browser. */
const GL_OWNER = (() => {
  try {
    const q = new URLSearchParams(location.search);
    if (q.has("gl-owner")) { if (q.get("gl-owner") === "0") localStorage.removeItem("glOwner"); else localStorage.setItem("glOwner", "1"); }
    return localStorage.getItem("glOwner") === "1";
  } catch { return false; }
})();
const POST_HEADERS = Object.assign({ "content-type": "application/json" }, GL_OWNER ? { "x-gl-test": "1" } : {});
const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const SAB = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
const SANSKRIT = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya", "Tula", "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena"];
const PAB = { Ascendant: "As", Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju", Venus: "Ve", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke" };
// nakshatra abbreviations for the Rasi chart (JHora style)
const NAK_AB = { "Ashwini": "Ash", "Bharani": "Bha", "Krittika": "Kri", "Rohini": "Roh", "Mrigashira": "Mri", "Ardra": "Ard", "Punarvasu": "Pun",
  "Pushya": "Pus", "Ashlesha": "Asl", "Magha": "Mag", "Purva Phalguni": "PPh", "Uttara Phalguni": "UPh", "Hasta": "Has", "Chitra": "Chi",
  "Swati": "Swa", "Vishakha": "Vis", "Anuradha": "Anu", "Jyeshtha": "Jye", "Mula": "Mul", "Purva Ashadha": "PSh", "Uttara Ashadha": "USh",
  "Shravana": "Shr", "Dhanishta": "Dha", "Shatabhisha": "Sha", "Purva Bhadrapada": "PBh", "Uttara Bhadrapada": "UBh", "Revati": "Rev" };
PAB.Lagna = "As"; PAB.BB = "BB";
const P7 = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
const VARGA_NAMES = { D1: "Rashi", D2: "Hora", D3: "Drekkana", D4: "Chaturthamsa", D5: "Panchamsa", D6: "Shashthamsa", D7: "Saptamsa",
  D8: "Ashtamsa", D9: "Navamsa", D10: "Dasamsa", D11: "Rudramsa", D12: "Dwadasamsa", D16: "Shodasamsa", D20: "Vimsamsa",
  D24: "Chaturvimsamsa", D27: "Bhamsa", D30: "Trimsamsa", D40: "Khavedamsa", D45: "Akshavedamsa", D60: "Shashtyamsa",
  D81: "Navanavamsa", D108: "Ashtottaramsa", D144: "Dwadas-dwadasamsa", D150: "Nadiamsa" };

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const si = name => SIGNS.indexOf(name);
const fmtDate = iso => { if (!iso) return ""; const [y, m, d] = iso.split("-"); return `${d} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][+m - 1]} ${y}`; };
const todayISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const r2 = x => (x == null ? "" : (+x).toFixed(2));
const shortDeg = d => (d || "").replace(/"$/, "").replace(/'\d\d$/, "'");   // 21°00'10" -> 21°00'

const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
let STYLE = store.get("gl-style") || "north";
window.GL_SET_STYLE = v => { STYLE = v; store.set("gl-style", v); if (C) renderAll(currentTab()); if (typeof TX !== "undefined" && TX.data) txDraw(); };
let C = null;   // current chart
let place = null;

/* ================================================================ place search */
const fPlace = $("#f-place"), box = $("#suggest");
let timer = null, items = [], active = -1;
fPlace.addEventListener("input", () => {
  place = null; $("#placeinfo").textContent = "";
  clearTimeout(timer);
  const q = fPlace.value.trim();
  if (q.length < 2) { box.classList.remove("open"); return; }
  timer = setTimeout(async () => {
    try {
      const r = await fetch(`${API}/api/places?q=${encodeURIComponent(q)}&limit=8`);
      items = r.ok ? await r.json() : [];
    } catch { items = []; }
    active = -1;
    box.innerHTML = items.length ? items.map((p, i) =>
      `<button type="button" data-i="${i}">${esc(p.name)}<br><small>${esc([p.state, p.country].filter(Boolean).join(", "))} · ${p.lat.toFixed(2)}, ${p.lon.toFixed(2)}</small></button>`).join("")
      : `<div class="loading" style="padding:.6rem">No match. Try another spelling, or enter coordinates by hand.</div>`;
    box.classList.add("open");
  }, 180);
});
fPlace.addEventListener("keydown", e => {
  if (!box.classList.contains("open") || !items.length) return;
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault(); active = (active + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    box.querySelectorAll("button").forEach((b, i) => b.classList.toggle("active", i === active));
  } else if (e.key === "Enter" && active >= 0) { e.preventDefault(); choose(items[active]); }
});
box.addEventListener("click", e => { const b = e.target.closest("button"); if (b) choose(items[+b.dataset.i]); });
document.addEventListener("click", e => { if (!e.target.closest(".place")) box.classList.remove("open"); });
function choose(p) {
  place = p; fPlace.value = p.label; box.classList.remove("open");
  $("#f-lat").value = p.lat; $("#f-lon").value = p.lon; $("#f-off").value = "";
  $("#placeinfo").textContent = `${p.lat.toFixed(4)}°, ${p.lon.toFixed(4)}° · ${p.timezone}`;
}

/* ================================================================ typed date and time of birth
   Day / month / year and hours : minutes : seconds (optional) with am / pm, typed rather than picked from a wheel.
   The hidden #f-date (YYYY-MM-DD) and #f-time (HH:MM or HH:MM:SS, 24-hour) keep the old values, so the rest of the
   code reads and writes them as before; writing them fills the typed boxes. */
// Also used by Kundli Milan (milan-view.js) through window.GL_TYPED_DT, so both forms take dates the same way (15 Dec 2026).
function typedDateTime(E) {
  const { fd, ft, dd, mm, yy, hh, mi, ss } = E;
  if (!dd) return;
  const P = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
  const pad = (v, n) => String(v).padStart(n, "0");
  let ap = APPUI ? "" : "am";   // app: am or pm is chosen by the person, never assumed (16 Dec 2026)
  const apBtns = E.ap || [];
  const apBox = apBtns[0] && apBtns[0].closest(".ampm");
  const setAp = v => { ap = v; apBtns.forEach(b => b.classList.toggle("on", b.dataset.ap === v)); if (apBox) apBox.classList.toggle("need", false); };
  if (APPUI) { setAp(""); const f = fd.form || fd.closest("form"); if (f) f.addEventListener("reset", () => setTimeout(() => setAp(""))); }
  function compose() {
    const d = +dd.value, m = +mm.value, y = yy.value;
    let date = "";
    if (d && m && /^\d{4}$/.test(y) && +y >= 1800 && +y <= 2399) {
      const t = new Date(Date.UTC(+y, m - 1, d));
      if (t.getUTCDate() === d && t.getUTCMonth() === m - 1) date = `${y}-${pad(m, 2)}-${pad(d, 2)}`;
    }
    P.set.call(fd, date);
    let time = "";
    const h = hh.value, n = mi.value, c = ss.value;
    if (apBox) apBox.classList.toggle("need", !ap && h !== "" && n !== "");
    if (h !== "" && n !== "" && +h >= 1 && +h <= 12 && +n <= 59 && (c === "" || +c <= 59) && ap)
      time = `${pad(+h % 12 + (ap === "pm" ? 12 : 0), 2)}:${pad(+n, 2)}` + (c !== "" ? `:${pad(+c, 2)}` : "");
    P.set.call(ft, time);
  }
  function showDate(v) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v || ""); dd.value = m ? m[3] : ""; mm.value = m ? m[2] : ""; yy.value = m ? m[1] : ""; }
  function showTime(v) {
    const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(v || "");
    if (!m) { hh.value = mi.value = ss.value = ""; setAp("am"); return; }
    const H = +m[1]; setAp(H >= 12 ? "pm" : "am"); hh.value = pad(H % 12 || 12, 2); mi.value = m[2]; ss.value = m[3] && m[3] !== "00" ? m[3] : "";
  }
  Object.defineProperty(fd, "value", { get() { return P.get.call(fd); }, set(v) { P.set.call(fd, v); showDate(v); } });
  Object.defineProperty(ft, "value", { get() { return P.get.call(ft); }, set(v) { P.set.call(ft, v); showTime(v); } });
  // a first digit that cannot start a two-digit value moves on at once (day 4-9, month 2-9, hour 2-9, minute 6-9)
  const order = [dd, mm, yy, hh, mi, ss], early = new Map([[dd, 3], [mm, 1], [hh, 1], [mi, 5], [ss, 5]]);
  order.forEach((el, i) => {
    el.addEventListener("input", () => {
      const raw = el.value;
      // a whole date or time pasted into one box: 14/02/1975, 14-2-1975, 19:45, 7:45:10 pm
      if (el === dd && /\d{1,2}\D+\d{1,2}\D+\d{4}/.test(raw)) { const [a, b, c] = raw.match(/\d+/g); dd.value = pad(a, 2); mm.value = pad(b, 2); yy.value = c; compose(); hh.focus(); return; }
      if (el === hh && /\d{1,2}\D+\d{2}/.test(raw)) { const [a, b, c] = raw.match(/\d+/g); const pm = /p/i.test(raw), am = /a/i.test(raw);
        showTime(`${pad(pm && +a < 12 ? +a + 12 : am && +a === 12 ? 0 : +a, 2)}:${b}${c ? ":" + pad(c, 2) : ""}`); compose(); return; }
      el.value = raw.replace(/\D/g, "").slice(0, +el.dataset.len);
      if (el === hh && +el.value > 12) { const H = +el.value; setAp("pm"); el.value = String(H - 12); }   // 24-hour typing: 20 becomes 8 pm
      compose();
      const full = el.value.length >= +el.dataset.len || (early.has(el) && el.value.length === 1 && +el.value > early.get(el));
      if (full && order[i + 1]) { if (el.value.length === 1) el.value = pad(el.value, 2); compose(); order[i + 1].focus(); order[i + 1].select?.(); }
    });
    el.addEventListener("keydown", e => {
      if (e.key === "Backspace" && el.value === "" && order[i - 1]) { e.preventDefault(); order[i - 1].focus(); }
      if ((e.key === "/" || e.key === ":" || e.key === "." || e.key === "-") && order[i + 1]) { e.preventDefault(); if (el.value.length === 1) el.value = pad(el.value, 2); compose(); order[i + 1].focus(); }
    });
    el.addEventListener("blur", () => { if (el !== yy && el.value.length === 1) { el.value = pad(el.value, 2); compose(); } });
  });
  apBtns.forEach(b => b.addEventListener("click", () => { setAp(b.dataset.ap); compose(); }));
  // each box is as wide as the text it shows (typed digits, or else its placeholder) (11 Dec 2026), so the gaps around "/" and ":" are even for DD / MM / YYYY and HH : MM : SS
  const cv = document.createElement("canvas").getContext("2d");
  function fit(el) {
    const cs = getComputedStyle(el);
    cv.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const w = cv.measureText(el.value || el.placeholder).width;
    if (w) el.style.width = Math.ceil(w + 2) + "px";
  }
  const fitAll = () => order.forEach(fit);
  order.forEach(el => el.addEventListener("input", () => fit(el)));
  [fd, ft].forEach(f => f.addEventListener("change", fitAll));
  const PS = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
  order.forEach(el => Object.defineProperty(el, "value", { get() { return PS.get.call(el); }, set(v) { PS.set.call(el, v); fit(el); } }));
  fitAll(); document.fonts?.ready?.then(fitAll); addEventListener("load", fitAll);
}
window.GL_TYPED_DT = typedDateTime;
typedDateTime({ fd: $("#f-date"), ft: $("#f-time"), dd: $("#f-dd"), mm: $("#f-mm"), yy: $("#f-yy"), hh: $("#f-hh"), mi: $("#f-mi"), ss: $("#f-ss"),
  ap: [...document.querySelectorAll("#birth [data-ap]")] });

/* ================================================================ current transit chart
   One button: the chart of this moment at the user's current location (device location, the device's clock and time
   zone). Cast through the same form, named "Transit Chart", and not added to Saved. */
$("#go")?.addEventListener("click", () => { window.GL_NO_SAVE = false; });   // a chart cast from the form is saved as before
$("#tc-go")?.addEventListener("click", () => {
  const btn = $("#tc-go"), err = $("#tc-err"), label = btn.textContent;
  err.textContent = "";
  const getPos = window.GL_GET_POSITION || ((ok, fail, o) => navigator.geolocation ? (navigator.geolocation.getCurrentPosition(ok, fail, o), true) : false);
  // inside grihalok.com the chart opens in a new tab: open it now, while the click still counts, so it is not blocked
  if (document.body.classList.contains("embed") && !window.GL_APP && navigator.geolocation) { try { window.GL_PRE_WIN = window.open("", "_blank"); } catch { window.GL_PRE_WIN = null; } }
  btn.disabled = true; btn.textContent = "Finding your location…";
  const asked = getPos(pos => {
    btn.disabled = false; btn.textContent = label;
    const lat = +pos.coords.latitude.toFixed(4), lon = +pos.coords.longitude.toFixed(4);
    let tz = "UTC"; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch {}
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map(x => [x.type, x.value]));
    window.GL_NO_SAVE = true;
    $("#f-name").value = "Transit Chart";
    $("#f-date").value = `${parts.year}-${parts.month}-${parts.day}`;
    $("#f-time").value = `${parts.hour}:${parts.minute}:${parts.second}`;
    choose({ label: `Current location (${lat.toFixed(2)}, ${lon.toFixed(2)})`, lat, lon, timezone: tz });
    $("#birth").requestSubmit();
  }, e => {
    btn.disabled = false; btn.textContent = label;
    if (window.GL_PRE_WIN) { try { window.GL_PRE_WIN.close(); } catch {} window.GL_PRE_WIN = null; }
    err.textContent = e && e.code === 1 ? (window.GL_APP ? "Location is turned off for NavGraha. Allow it in the phone's Settings, or cast the chart from the form above." : "Location is blocked in this browser. Allow it for this site, or cast the chart from the form above.")
      : "Your location could not be found. Please try again.";
  }, { timeout: 15000, maximumAge: 300000 });
  if (!asked) { btn.disabled = false; btn.textContent = label; err.textContent = "Location is not available on this device."; }
});

/* ================================================================ submit */
$("#birth").addEventListener("submit", async e => {
  e.preventDefault();
  const err = $("#formerr"); err.textContent = "";
  const date = $("#f-date").value, time = $("#f-time").value;
  const lat = parseFloat($("#f-lat").value), lon = parseFloat($("#f-lon").value), off = $("#f-off").value;
  // the app types the date and time into boxes (#f-dd ... #f-ss); the website uses the browser's own date and time fields
  const typed = !!$("#f-dd");
  if (!typed && (!date || !time)) { err.textContent = "Please give the date and time of birth."; return; }
  if (typed && !date && !$("#f-dd").value && !time && !$("#f-hh").value) { err.textContent = "Please give the date and time of birth."; return; }
  if (!date) { err.textContent = "Please check the date of birth: day, month and a four-digit year."; return; }
  if (!time) { err.textContent = "Please check the time of birth: hours (1 to 12) and minutes, then am or pm."; return; }
  if (isNaN(lat) || isNaN(lon)) { err.textContent = "Please choose the place from the list, or enter coordinates by hand."; return; }
  if (!place && off === "") { err.textContent = "With hand-entered coordinates, please give the UTC offset too."; return; }
  const body = { name: $("#f-name").value.trim(), date, time: time.length === 5 ? time : time.slice(0, 8), lat, lon,
    timezone: place && off === "" ? place.timezone : null, utc_offset: off === "" ? null : parseFloat(off),
    place: place ? place.label : `${lat}, ${lon}` };
  if (window.GL_PREVIEW) { err.textContent = "Preview only: new charts work once the server is running at navgraha.grihalok.com."; return; }
  // Inside grihalok.com the frame is a fixed box, so each chart opens on its own full page (styled like the site)
  // in a new tab. The form stays put, so another chart can be cast straight away. The details travel after "#",
  // which the browser never sends to the server.
  // (A chart opened from the hand-off, #c=, is drawn right here in the frame: that frame is already the chart's own page.)
  if (document.body.classList.contains("embed") && !document.body.classList.contains("handoff-view")) {
    const hash = `#c=${encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(body)))))}${window._openVarga ? "&v=" + window._openVarga.slice(1) : ""}`;
    let url = `${location.origin}${location.pathname}${hash}`;
    // On the new grihalok.com the chart opens on the site's own chart page (www.grihalok.com/chart), in the site's look (14 Dec 2026)
    if (document.body.classList.contains("site-look")) {
      const SITES = ["https://grihalok-site.pages.dev", "https://www.grihalok.com", "https://grihalok.com"];
      let host = "";
      try { host = (location.ancestorOrigins && location.ancestorOrigins[0]) || new URL(document.referrer).origin; } catch (e) { host = ""; }
      url = `${SITES.includes(host) ? host : "https://www.grihalok.com"}/chart${hash}`;
    }
    // the new grihalok.com offers "Save to My Account": hand it the details, only to Griha Lok's own sites
    if (document.body.classList.contains("site-look") && !window.GL_NO_SAVE) {   // a transit chart is not offered for saving
      for (const o of ["https://grihalok-site.pages.dev", "https://www.grihalok.com", "https://grihalok.com"]) {
        try { parent.postMessage({ type: "gl-chart-cast", chart: body }, o); } catch (e) { /* not that site */ }
      }
    }
    let w = window.GL_PRE_WIN || null; window.GL_PRE_WIN = null;
    if (w) { try { w.location.href = url; } catch { w = null; } }
    if (!w) { try { w = window.open(url, "_blank"); } catch { w = null; } }
    const old = $(".handoff"); if (old) old.remove();
    const note = document.createElement("div"); note.className = "handoff";
    note.innerHTML = w ? `Your chart has opened in a new tab. <a href="${url}" target="_blank" rel="noopener">Open it again</a>`
                       : `<a href="${url}" target="_blank" rel="noopener">Click here to open your chart</a>`;
    $(".actions").after(note);
    return;
  }
  const btn = $("#go"); btn.disabled = true; btn.textContent = "Calculating…";
  try {
    const r = await fetch(`${API}/api/chart`, { method: "POST", headers: POST_HEADERS, body: JSON.stringify(body) });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(typeof j.detail === "string" ? j.detail : "Please check the details and try again."); }
    const c = await r.json();
    document.body.classList.remove("editing");
    show(c);
  } catch (ex) { document.body.classList.remove("handoff-view"); err.textContent = ex.message || "The calculation could not be completed."; }
  finally { btn.disabled = false; btn.textContent = document.body.classList.contains("editing") ? "Update the Chart" : "Cast the chart"; }
});

/* "Cast a New Chart": an empty form again (the chart just cast is already in Saved on the phone app).
   On a hand-off page (a chart opened from the grihalok.com embed) the link goes back to grihalok.com/birth-chart instead. */
document.querySelector(".another")?.addEventListener("click", e => {
  if (document.body.classList.contains("handoff-view")) return;
  e.preventDefault();
  endEdit();
  $("#birth").reset(); place = null; $("#placeinfo").textContent = ""; $("#formerr").textContent = "";
  $("#result").hidden = true; document.body.classList.remove("chart-on");
  window.scrollTo({ top: 0, behavior: "smooth" });
});

/* "Edit Details" (7 Dec 2026): the form again, filled with this chart's details, to correct a time or a place.
   "Update the Chart" casts the corrected chart (on the phone it replaces the old one in Saved);
   "Back to the Chart" returns to the chart as it was. */
const chartId = c => `${c.birth_local.split(" ")[0]} ${c.birth_local.split(" ")[1]} ${(+c.lat).toFixed(3)} ${(+c.lon).toFixed(3)}`;
function editDetails() {
  if (!C) return;
  const [d, t] = C.birth_local.split(" "), inp = C.input || {};
  $("#f-name").value = C.name === "Chart" ? "" : C.name;
  $("#f-date").value = d; $("#f-time").value = t;
  $("#f-place").value = inp.place || ""; $("#f-lat").value = C.lat; $("#f-lon").value = C.lon;
  const byHand = !inp.timezone || inp.timezone === "entered by hand";
  $("#f-off").value = byHand ? C.tz : "";
  place = byHand ? null : { label: inp.place || "", lat: +C.lat, lon: +C.lon, timezone: inp.timezone };
  $("#placeinfo").textContent = ""; $("#formerr").textContent = "";
  if (byHand) $("details.manual").open = true;
  window.GL_EDIT_FROM = chartId(C);
  $("#go").textContent = "Update the Chart";
  document.body.classList.add("editing"); document.body.classList.remove("chart-on");
  $("#result").hidden = true;
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function endEdit() {
  window.GL_EDIT_FROM = null;
  document.body.classList.remove("editing");
  $("#go").textContent = "Cast the chart";
}
document.querySelector(".btn.edit")?.addEventListener("click", editDetails);
$("#edit-cancel")?.addEventListener("click", () => {
  endEdit(); document.body.classList.add("chart-on"); $("#result").hidden = false;
  $("#result").scrollIntoView({ block: "start" });
});
