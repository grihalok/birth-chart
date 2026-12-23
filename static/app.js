window.GL_T12 = window.GL_T12 || function (x) {   // "19:04" or "2026-12-06T19:04[:ss]" -> "7:04 pm" (12-hour clock, Arcchit, 6 Dec 2026)
  const m = String(x ?? "").match(/(?:T| |^)(\d{1,2}):(\d{2})(?::(\d{2}))?/); if (!m) return x;
  const h = +m[1]; return `${h % 12 || 12}:${m[2]}${m[3] !== undefined ? ":" + m[3] : ""} ${h < 12 ? "am" : "pm"}`;
};
const t12 = window.GL_T12;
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

/* ================================================================ chart drawings */
// North Indian: houses fixed, signs rotate. Box 0..400.
const N_POLY = {
  1: "200,0 300,100 200,200 100,100", 2: "0,0 200,0 100,100", 3: "0,0 100,100 0,200", 4: "0,200 100,100 200,200 100,300",
  5: "0,200 100,300 0,400", 6: "0,400 100,300 200,400", 7: "200,400 100,300 200,200 300,300", 8: "200,400 300,300 400,400",
  9: "400,400 300,300 400,200", 10: "400,200 300,300 200,200 300,100", 11: "400,200 300,100 400,0", 12: "400,0 300,100 200,0" };
const N_TXT = { 1: [200, 92], 2: [100, 38], 3: [36, 100], 4: [100, 192], 5: [36, 300], 6: [100, 362], 7: [200, 292], 8: [300, 362],
  9: [364, 300], 10: [300, 192], 11: [364, 100], 12: [300, 38] };
const N_NUM = { 1: [200, 182], 2: [100, 86], 3: [84, 104], 4: [182, 204], 5: [84, 304], 6: [100, 324], 7: [200, 226], 8: [300, 324],
  9: [316, 304], 10: [218, 204], 11: [316, 104], 12: [300, 86] };
// South Indian: signs fixed. [col,row] in a 4x4 grid of 100.
const S_CELL = [[1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0]];
// East Indian: signs fixed, Aries in the top middle box and the signs running anticlockwise; the four corner boxes are
// split by diagonals from the outer corners. Per sign: polygon, safe box for labels, and the sign name's [x, y, anchor].
const E_CELL = [
  ["133.3,0 266.7,0 266.7,133.3 133.3,133.3", [137, 20, 263, 129], [139, 14, "start"]],            // Aries
  ["0,0 133.3,0 133.3,133.3", [72, 18, 131, 70], [128, 14, "end"]],                                // Taurus
  ["0,0 133.3,133.3 0,133.3", [4, 66, 64, 116], [6, 128, "start"]],                                // Gemini
  ["0,133.3 133.3,133.3 133.3,266.7 0,266.7", [4, 153, 129, 263], [6, 147, "start"]],              // Cancer
  ["0,266.7 133.3,266.7 0,400", [4, 284, 62, 336], [6, 280, "start"]],                             // Leo
  ["133.3,266.7 133.3,400 0,400", [70, 334, 130, 384], [128, 394, "end"]],                         // Virgo
  ["133.3,266.7 266.7,266.7 266.7,400 133.3,400", [137, 286, 263, 396], [139, 280, "start"]],      // Libra
  ["266.7,266.7 400,400 266.7,400", [270, 334, 330, 384], [272, 394, "start"]],                    // Scorpio
  ["266.7,266.7 400,266.7 400,400", [336, 284, 396, 334], [394, 280, "end"]],                      // Sagittarius
  ["266.7,133.3 400,133.3 400,266.7 266.7,266.7", [271, 153, 396, 263], [273, 147, "start"]],      // Capricorn
  ["400,0 400,133.3 266.7,133.3", [336, 70, 396, 120], [394, 128, "end"]],                         // Aquarius
  ["266.7,0 400,0 266.7,133.3", [270, 18, 328, 70], [272, 14, "start"]]];                          // Pisces
// one sign's box in the South or East Indian chart: shape, sign name, label box, centre
function signCell(s, lag) {
  if (STYLE === "east") {
    const [p, box, [nx, ny, an]] = E_CELL[s];
    return { shape: `<polygon points="${p}" class="hs${s === lag ? " lg" : ""}"/>`,
      num: `<text x="${nx}" y="${ny}" class="num" text-anchor="${an}">${SAB[s]}</text>`,
      box, c: [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], nameY: ny, tri: p.split(" ").length === 3 };
  }
  const [c, r] = S_CELL[s], x = c * 100, y = r * 100;
  return { shape: `<rect x="${x}" y="${y}" width="100" height="100" class="hs${s === lag ? " lg" : ""}"/>`,
    num: `<text x="${x + 6}" y="${y + 14}" class="num">${SAB[s]}</text>` + (s === lag ? `<line x1="${x}" y1="${y + 26}" x2="${x + 26}" y2="${y}" class="ascl"/>` : ""),
    box: [x + 4, y + 20, x + 96, y + 96], c: [x + 50, y + 58] };
}

// graha colours, chosen to stay readable on the cream chart background
const PCOL = { Sun: "#c2410c", Moon: "#3f6ea8", Mars: "#b91c1c", Mercury: "#15803d", Jupiter: "#a16207",
  Venus: "#be185d", Saturn: "#1e3a8a", Rahu: "#4b5563", Ketu: "#7c4a1e", Ascendant: "#a97c2f", Lagna: "#a97c2f", BB: "#111111" };
const degDM = d => { const m = String(d || "").match(/(\d+)°\s*(\d+)?/); return m ? `${+m[1]}:${String(m[2] || 0).padStart(2, "0")}` : ""; };
/* Widths are measured, in the language shown (the Hindi words are measured, not the English), so the pieces of a
   label never overlap; without a canvas (tests outside a browser) they fall back to an estimate. */
let MSVG = null;      // a hidden SVG text, so widths come out exactly as the chart draws them (Devanagari included)
const MTXT = () => { if (MSVG && MSVG.isConnected) return MSVG; try { const ns = "http://www.w3.org/2000/svg", sv = document.createElementNS(ns, "svg");
  sv.setAttribute("style", "position:absolute;left:-9999px;top:0;width:10px;height:10px;visibility:hidden"); sv.setAttribute("aria-hidden", "true");
  MSVG = document.createElementNS(ns, "text"); sv.appendChild(MSVG); document.body.appendChild(sv); return MSVG; } catch { return null; } };
const MCTX = (() => { try { return document.createElement("canvas").getContext("2d"); } catch { return null; } })();
const F_PN = "700 26px 'EB Garamond', serif", F_RT = "700 15px 'EB Garamond', serif", F_SM = "600 10.5px Inter, sans-serif",
  F_DG = "600 11.5px Inter, sans-serif", F_DGL = "600 13px 'EB Garamond', serif", F_KT = "700 11.5px Inter, sans-serif", F_NK = "600 12.5px 'EB Garamond', serif";
const TW = (t, font, per) => { const s = window.GL_I18N && GL_I18N.lang !== "en" ? GL_I18N.t(t) : t;
  const t2 = MTXT(); if (t2) { t2.setAttribute("style", `font:${font}`); t2.textContent = s; const w = t2.getComputedTextLength(); if (w > 0) return w; }
  if (MCTX) { MCTX.font = font; const w = MCTX.measureText(s).width; if (w > 0) return w; } return s.length * per; };
/* Graha label (Arcchit, 20 Dec 2026): two lines. The name and degree (degrees and minutes) on the first; the nakshatra
   in Cinzel capitals beneath, followed by the chara karaka (7-karaka scheme) in gold when karakas are switched on, so
   the layout stays the same with karakas on or off. Returns its width, its height and a function that draws it from a
   left edge x, centred on y. */
const F_CZ = "600 11.5px Cinzel, serif";
function labelFor(b, deg, retro, showDeg, nk, kar) {
  const c = PCOL[b] || "#2F2B26", dm = showDeg && deg ? degDM(deg) : "", d2 = dm ? dm.replace(":", "°") + "′" : "";
  const nw = TW(PAB[b], F_PN, 11), rw = retro ? TW("(R)", F_RT, 7) : 0, dw = d2 ? TW(d2, F_DGL, 6.5) : 0;
  const l1 = nw + rw + (d2 ? 4 + dw : 0);
  const nkw = nk ? TW(nk, F_CZ, 7.5) + nk.length * 0.5 + 3 : 0, kw = kar ? TW((nk ? "·\u00a0" : "") + kar, F_KT, 7) + (nk ? 2 : 0) : 0, l2 = nkw + kw;
  const w = Math.max(l1, l2), two = l2 > 0;
  const at = (x, y) => {
    const cx = x + w / 2, x1 = cx - l1 / 2, y1 = two ? y - 7 : y;
    let o = `<text x="${x1.toFixed(1)}" y="${y1.toFixed(1)}" class="pn" fill="${c}" dominant-baseline="middle">${PAB[b]}${retro ? `<tspan class="rt">(R)</tspan>` : ""}</text>`;
    if (d2) o += `<text x="${(x1 + nw + rw + 4).toFixed(1)}" y="${(y1 + 1).toFixed(1)}" class="dg" dominant-baseline="middle">${d2}</text>`;
    if (two) { const x2 = cx - l2 / 2;
      if (nk) o += `<text x="${x2.toFixed(1)}" y="${(y + 13).toFixed(1)}" class="nkc" dominant-baseline="middle">${nk}</text>`;
      if (kar) o += `<text x="${(x2 + nkw + (nk ? 2 : 0)).toFixed(1)}" y="${(y + 13).toFixed(1)}" class="kk kt" dominant-baseline="middle">${nk ? "·\u00a0" : ""}${kar}</text>`; }
    return o;
  };
  return { w, h: two ? 44 : 30, at };
}
function chartSVG(lagnaSign, bodies, title, showDeg = true, bhava = null, natal = null, jai = null) {
  // jai (Rashi D1 only): {kar: {graha: "AK"…}, pads: [[{t, key}] per sign]}: karakas beside the grahas, Arudha padas in each house
  // bodies: [{b, sign, deg, retro, h?}]. bhava = {sign: [madhya sign of bhava 1..12]}: place by bhava, label by madhya sign
  // natal: optional [{b, sign}] drawn under the main grahas in small black italics (transits over the birth chart)
  const natBy = Array.from({ length: 12 }, () => []);
  // transits over the Rashi chart (16 Dec 2026): {b, sign, tr: true}, drawn in saffron with a small T above each graha
  const natTr = !!(natal && natal.some(x => x.tr));
  if (natal) natal.forEach(x => { if (x.b !== "Ascendant") natBy[x.sign].push(x.tr ? `<tspan class="tt" dy="-6">T</tspan><tspan dy="6">${PAB[x.b]}${x.retro ? "(R)" : ""}</tspan>` : PAB[x.b]); });
  const bySign = Array.from({ length: 12 }, () => []);
  const byHouse = Array.from({ length: 13 }, () => []);
  bodies.forEach(x => { bySign[bhava ? (lagnaSign + x.h - 1) % 12 : x.sign].push(x); if (x.h) byHouse[x.h].push(x); });   // South: bhava counted from the Lagna box
  /* Fit each house's labels inside a safe box: try one, two or three grahas per line, keep the layout that needs the
     least shrinking, and scale the whole stack down only if it still does not fit. Widths are estimated in chart units. */
  const kOf = b => (jai && jai.kar[b]) || "";
  /* Fit each house's labels inside its own shape (Arcchit, 19 Dec 2026): rows are stacked inside the house's safe box,
     and in the North Indian triangles each row is kept as narrow as the shape is at that height, centred on it. The
     layout (one, two or three grahas a row, widest row first) and the vertical position that allow the largest size win. */
  const polyPts = h => N_POLY[h].split(" ").map(p => p.split(",").map(Number));
  const spanAt = (pts, y) => {
    const xs = []; for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
      if ((y >= Math.min(ay, by)) && (y <= Math.max(ay, by)) && ay !== by) xs.push(ax + (y - ay) * (bx - ax) / (by - ay)); }
    return xs.length ? [Math.min(...xs), Math.max(...xs)] : null;
  };
  const place = (box, arr, nat, pref, h) => {
    const [x0, y0, x1, y1] = box;
    if (!arr.length && !(nat && nat.length)) return "";
    const pts = STYLE === "north" && h ? polyPts(h) : null, M = 5;
    const avail = (ya, yb) => {
      let l = x0, r = x1;
      if (pts) for (const y of [ya, yb]) { const sp = spanAt(pts, Math.min(Math.max(y, 0.01), 399.99)); if (!sp) return [0, -1]; l = Math.max(l, sp[0] + M); r = Math.min(r, sp[1] - M); }
      return [l, r];
    };
    const lab = arr.map(x => { const L = labelFor(x.b, x.deg, x.retro, showDeg, x.nk, kOf(x.b)); return { L, w: L.w }; });
    const natItems = []; if (nat && nat.length) { const n = nat.length > 4 ? 3 : 4; for (let i = 0; i < nat.length; i += n) natItems.push({ h: nat.slice(i, i + n).join(" "), w: Math.min(n, nat.length - i) * 18, lh: natTr ? 19 : 17, c: natTr ? "nt tr" : "nt" }); }
    // flip: the shorter row first (degree order kept), for the houses that narrow towards the top
    const rowsOf = (per, flip) => { const r = [], cut = []; let i = 0; const rem = lab.length % per;
      if (flip && rem) { cut.push([0, rem]); i = rem; } for (; i < lab.length; i += per) cut.push([i, i + per]);
      for (const [a, b] of cut) { const l = lab.slice(a, b); r.push({ parts: l.map(z => z.L), w: l.reduce((a, z) => a + z.w, 0) + 7 * (l.length - 1), lh: Math.max(...l.map(z => z.L.h)), c: "" }); } return r.concat(natItems); };
    const tryFit = (rows, k) => {     // the highest start that fits every row at size k, or null
      const tot = rows.reduce((a, r) => a + r.lh * k, 0); if (tot > y1 - y0) return null;
      const order = [];
      for (let ys = y0; ys + tot <= y1 + 0.01; ys += 1) order.push(ys);
      const mid = (y0 + y1 - tot) / 2; order.sort((p, q) => Math.abs(p - mid) - Math.abs(q - mid));
      for (const ys of order) {
        let y = ys, ok = true; const pos = [];
        for (const r of rows) { const [l, rr] = avail(y, y + r.lh * k); if (rr - l < r.w * k) { ok = false; break; } pos.push([(l + rr) / 2, y + r.lh * k / 2]); y += r.lh * k; }
        if (ok) return pos;
      }
      return null;
    };
    const fit = rows => { let lo = 0.2, hi = 1; if (tryFit(rows, 1)) return 1; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (tryFit(rows, m)) lo = m; else hi = m; } return tryFit(rows, lo) ? lo : 0.2; };
    let best = null;
    for (const per of [1, 2, 3]) for (const flip of [false, true]) {
      if (per > Math.max(1, lab.length)) continue;
      // flipped: the short last row goes first, for the houses that narrow towards the top
      const rows = rowsOf(per, flip), k = fit(rows);
      const prefBonus = per === Math.min(pref, Math.max(1, lab.length)) && !flip ? 0.005 : 0;
      if (!best || k + prefBonus > best.k + 0.01) best = { rows, k };
    }
    UNI.need = Math.min(UNI.need, best.k);
    const k = +Math.min(best.k, UNI.k).toFixed(3), pos = tryFit(best.rows, k) || best.rows.map((r, i) => [(x0 + x1) / 2, (y0 + y1) / 2 + (i - best.rows.length / 2 + 0.5) * r.lh * k]);
    return best.rows.map((r, i) => { const [rx, ry] = pos[i];
      let t; if (r.parts) { let x = rx - r.w / 2; t = r.parts.map(L => { const o = L.at(x, ry); x += L.w + 7; return o; }).join(""); }
      else t = `<text x="${rx.toFixed(1)}" y="${ry.toFixed(1)}"${r.c ? ` class="${r.c}"` : ""} text-anchor="middle" dominant-baseline="middle">${r.h}</text>`;
      return k < 1 ? `<g transform="translate(${rx.toFixed(1)} ${ry.toFixed(1)}) scale(${k}) translate(${(-rx).toFixed(1)} ${(-ry).toFixed(1)})">${t}</g>` : t; }).join("");
  };
  const prefPer = arr => (arr.some(x => x.nk) ? 1 : showDeg ? 2 : 3);
  /* One size for every graha in the chart (Arcchit, 19 Dec 2026): the houses are laid out twice, first to find the
     most any crowded house must shrink, then drawn with every house at that same size. */
  const UNI = { k: 1, need: 1 };
  const drawAll = () => {
  // safe box for the labels of each North Indian house: [x0, y0, x1, y1]
  const N_BOX = { 1: [135, 22, 265, 144], 2: [30, 6, 170, 68], 3: [4, 42, 70, 158], 4: [35, 132, 165, 258], 5: [4, 242, 70, 358],
    6: [30, 332, 170, 394], 7: [135, 232, 265, 356], 8: [230, 332, 370, 394], 9: [330, 242, 396, 358], 10: [235, 132, 365, 258],
    11: [330, 42, 396, 158], 12: [230, 6, 370, 68] };
  const SIDE = { 3: 1, 5: 1, 9: 1, 11: 1 };      // narrow side triangles of the North Indian chart
  let g = "";
  if (STYLE === "north") {
    let lab = "";
    for (let h = 1; h <= 12; h++) {
      const s = bhava ? bhava.sign[h] : (lagnaSign + h - 1) % 12;
      g += `<polygon points="${N_POLY[h]}" class="hs${h === 1 ? " lg" : ""}"/>`;
      g += `<text x="${N_NUM[h][0]}" y="${N_NUM[h][1]}" class="num" text-anchor="middle" dominant-baseline="middle">${s + 1}</text>`;
      const arr = (bhava ? byHouse[h] : bySign[s]).filter(x => x.b !== "Ascendant");
      lab += place(jai ? padBox(jai.pads[s], h, N_BOX[h]) : N_BOX[h], arr, natBy[s], SIDE[h] ? 1 : prefPer(arr), h);
    }
    g += lab;   // labels after all house shapes, so a crowded house never hides under its neighbour
    if (jai) for (let h = 1; h <= 12; h++) g += padTags(jai.pads[(lagnaSign + h - 1) % 12], "n", h);
  } else {
    let lab = "";
    for (let s = 0; s < 12; s++) {
      const cell = signCell(s, lagnaSign);
      g += cell.shape + cell.num;
      const inBox = bySign[s].filter(x => x.b !== "Ascendant");
      // East corner triangles: the padas go on the side away from the sign name, and the grahas keep clear of the name
      const nameTop = STYLE === "east" && cell.nameY < (cell.box[1] + cell.box[3]) / 2;
      let bx = cell.box.slice();
      if (STYLE === "east" && cell.tri) { if (nameTop) bx[1] += 6; else bx[3] -= 6; }
      const padTop = cell.tri && !nameTop, hasPads = jai && jai.pads[s].length;
      if (hasPads) { if (padTop) bx[1] += 16; else bx[3] -= 16; }
      lab += place(bx, inBox, natBy[s], inBox.some(z => z.nk) || inBox.length <= 3 ? 1 : 2);
      if (hasPads) lab += padTags(jai.pads[s], padTop ? "st" : "s", cell.box);
    }
    g += lab;
    g += `<text x="200" y="192" class="ttl" text-anchor="middle"${STYLE === "east" && title.length > 15 ? ' style="font-size:12.5px"' : ""}>${esc(title)}</text><text x="200" y="214" class="sub" text-anchor="middle">Lagna ${SIGNS[lagnaSign]}</text>`;
  }
  return g; };
  drawAll(); UNI.k = Math.max(UNI.need, 0.72); const g = drawAll();
  return `<svg viewBox="-2 -2 404 404" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(title)}">
  <style>.hs{fill:#ffffff;stroke:#a97c2f;stroke-width:1.2}.hs.lg{fill:#f7ecd4}text.num{font:700 16px 'EB Garamond',serif;fill:#7a5418}
  .pn{font:700 26px 'EB Garamond',serif}.rt{font:700 15px 'EB Garamond',serif}.kk{font:700 10.5px Inter,'EB Garamond',sans-serif;fill:#8a6223}.pd{font:600 11px Inter,'EB Garamond',sans-serif;fill:#8f877b}.pd.key{font:800 11.5px Inter,'EB Garamond',sans-serif;fill:#ffffff}.pdbg{fill:#a97c2f}.pdbg.ul{fill:#2E3A56}
  .dg{font:600 13px 'EB Garamond',serif;fill:#6b645a}.kk.kt{font-size:11.5px}.nkc{font:600 11.5px Cinzel,'EB Garamond',serif;letter-spacing:.04em;fill:#2F2B26}.gap{font-size:14px}.nk{font:600 12.5px 'EB Garamond',serif;fill:#2F2B26}.asc{font:700 13px 'EB Garamond',serif;fill:#a97c2f}
  .ascl{stroke:#a97c2f;stroke-width:1.2}.nt{font:italic 600 13.5px 'EB Garamond',serif;fill:#111111}.nt.tr{font:700 15px 'EB Garamond',serif;fill:#c8641a}.nt .tt{font-size:9.5px;font-weight:800}.ttl{font:800 16px 'EB Garamond',serif;fill:#2F2B26}.sub{font:italic 14px 'EB Garamond',serif;fill:#6b645a}</style>
  <rect x="0" y="0" width="400" height="400" fill="#ffffff" stroke="#2E3A56" stroke-width="2"/>${g}</svg>`;
}
// Jaimini marks for the Rashi chart: each graha's chara karaka, and the twelve Arudha padas by sign (AL = A1, UL = A12)
const KAR_AB = { Atmakaraka: "AK", Amatyakaraka: "AmK", Bhratrikaraka: "BK", Matrikaraka: "MK", Putrakaraka: "PK", Gnatikaraka: "GK", Darakaraka: "DK" };
/* app: today's transits over the Rashi chart, with the Transits toggle (16 Dec 2026) */
function trOverlay() {
  if (!APPUI || store.get("gl-trn") !== "1") return null;
  if (!C._transit) { if (!C._trLoading) { C._trLoading = true; loadTransit().then(() => { C._trLoading = false; const sec = document.querySelector('.pane[data-pane="overview"]'); if (sec) { sec.innerHTML = paneOverview(); applySub(); requestAnimationFrame(fitOv); } }); } return null; }
  return C._transit.positions.filter(p => p.body !== "Ascendant").map(p => ({ b: p.body, sign: si(p.sign), deg: p.degree, retro: p.retrograde, tr: true }));
}
/* app: the karaka and Arudha labels can be switched off (remembered) */
function jaiShown() {
  if (!APPUI) return jaiMarks();
  const k = store.get("gl-kar") !== "0", a = store.get("gl-aru") !== "0";
  if (!k && !a) return null;
  const j = jaiMarks(); return { kar: k ? j.kar : {}, pads: a ? j.pads : j.pads.map(() => []) };
}
function jaiMarks() {
  const kar = {}, pads = Array.from({ length: 12 }, () => []);
  Object.entries(C.chara_karakas || {}).forEach(([k, p]) => { if (KAR_AB[k]) kar[p] = KAR_AB[k]; });
  const ap = (C.special_points && C.special_points.arudha_padas) || {};
  Object.keys(ap).map(k => +k.slice(1)).sort((a, b) => a - b).forEach(n => {
    const t = n === 1 ? "AL" : n === 12 ? "UL" : "A" + n;
    pads[si(ap["A" + n])].push({ t, key: n === 1 || n === 12, ul: n === 12, w: n === 1 || n === 12 ? 22 : t.length * 6.6 + 1 });
  });
  pads.forEach(a => a.sort((x, y) => x.key - y.key));          // the grey padas first, AL and UL last
  return { kar, pads };
}
// where the pada tags sit in each North Indian house: a band by its outer edge, so the grahas keep the rest
const N_PAD = { 1: ["row", 200, 33], 2: ["row", 100, 15], 12: ["row", 300, 15], 6: ["row", 100, 386], 8: ["row", 300, 386], 7: ["row", 200, 368],
  4: ["rowS", 8, 200], 10: ["rowE", 392, 200], 3: ["colS", 5, 40], 5: ["colS", 5, 360], 9: ["colE", 395, 360], 11: ["colE", 395, 40] };   // side houses: a column from the outer corner
// the diamonds of houses 1 and 7 narrow to a point at the chart's edge: a wider row of padas sits further in
const padAt = (h, w) => h === 1 ? ["row", 200, Math.max(33, 14 + w / 2)] : h === 7 ? ["row", 200, Math.min(368, 386 - w / 2)] : N_PAD[h];
function padBox(t, h, box) {
  if (!t.length) return box;
  const [x0, y0, x1, y1] = box, w = t.reduce((a, p) => a + p.w, 0) + 4 * (t.length - 1), mw = Math.max(...t.map(p => p.w)), [k, , y] = padAt(h, w);
  if (k === "row") {
    const tri = h !== 1 && h !== 7, n = tri ? 30 : 0, gap = tri ? 8 : 10;   // the top and bottom triangles narrow towards the centre
    return y < 200 ? [x0 + n, Math.max(y0, y + gap), x1 - n, y1] : [x0 + n, y0, x1 - n, Math.min(y1, y - gap)];
  }
  if (k === "rowS") return [Math.max(x0, 14 + w), y0, x1, y1];
  if (k === "rowE") return [x0, y0, Math.min(x1, 386 - w), y1];
  const span = 17 * t.length;                       // side houses: the column takes the corner, the grahas keep the middle
  return y < 200 ? [x0, Math.max(y0, y + span), x1, y1] : [x0, y0, x1, Math.min(y1, y - span)];
}
function padTags(t, kind, where) {
  if (!t.length) return "";
  const tag = (p, x, y) => p.key
    ? `<rect x="${x}" y="${y - 7.5}" width="${p.w}" height="15" rx="7.5" class="pdbg${p.ul ? " ul" : ""}"/><text x="${x + p.w / 2}" y="${y + .5}" class="pd key" text-anchor="middle" dominant-baseline="middle">${p.t}</text>`
    : `<text x="${x}" y="${y + .5}" class="pd" dominant-baseline="middle">${p.t}</text>`;
  const row = (x, y, an) => { const tw = t.reduce((a, p) => a + p.w, 0) + 4 * (t.length - 1); let cx = an === "start" ? x : an === "end" ? x - tw : x - tw / 2;
    return t.map(p => { const o = tag(p, cx, y); cx += p.w + 4; return o; }).join(""); };
  if (kind === "s") return row((where[0] + where[2]) / 2, where[3] - 6, "middle");
  if (kind === "st") return row((where[0] + where[2]) / 2, where[1] + 6, "middle");
  const [k, x, y] = padAt(where, t.reduce((a, p) => a + p.w, 0) + 4 * (t.length - 1));
  if (k === "row") return row(x, y, "middle");
  if (k === "rowS") return row(x, y, "start");
  if (k === "rowE") return row(x, y, "end");
  const step = y < 200 ? 17 : -17;
  let yy = y;
  // a column read top to bottom in either corner
  return (step < 0 ? t.slice().reverse() : t).map(p => { const o = tag(p, k === "colE" ? x - p.w : x, yy); yy += step; return o; }).join("");
}
function vargaBodies(n) {
  const vc = C.varga_charts[n];
  return C.positions.map(p => ({ b: p.body, sign: si(vc.positions[p.body].sign), deg: n === "D1" ? p.degree : vc.positions[p.body].degree, retro: p.retrograde }));
}
const degNum = d => { const m = String(d || "").match(/(\d+)°(\d+)'(\d+)?/); return m ? +m[1] + m[2] / 60 + (m[3] || 0) / 3600 : 0; };
// Rasi chart (D1) in full: Lagna, grahas and Bhrigu Bindu, each with degree and nakshatra, in degree order within a house
function rasiBodies(X = C) {
  const bb = X.special_points && X.special_points.bhrigu_bindu;
  const out = X.positions.map(p => ({ b: p.body === "Ascendant" ? "Lagna" : p.body, sign: si(p.sign), deg: p.degree, retro: p.retrograde, nk: NAK_AB[p.nakshatra] || "" }));
  if (bb && bb.position) { const [sg, dg] = bb.position.split(" "); out.push({ b: "BB", sign: si(sg), deg: dg, nk: NAK_AB[bb.nakshatra] || "" }); }
  return out.sort((a, b) => degNum(a.deg) - degNum(b.deg));
}
function vargaSVG(n, showDeg = true) {
  const vc = C.varga_charts[n], L = si(vc.lagna), tr = n === "D1" && showDeg ? trOverlay() : null, ring = !!(tr && STYLE === "north");
  const svg = chartSVG(L, n === "D1" && showDeg ? rasiBodies() : vargaBodies(n), `${VARGA_NAMES[n]} · ${n}`, showDeg, null, ring ? null : tr, n === "D1" ? jaiShown() : null);
  return ring ? trRingSVG(svg, L, tr) : svg;
}
/* North Indian Rashi chart with the transits in an outer ring (Arcchit, 19 Dec 2026, from a senior astrologer's sketch):
   the birth chart inside, a band around it divided by its diagonals carried outwards, and each transiting graha in the
   band beside the house it occupies, in saffron with a small T. South and East charts keep the transits in the houses. */
function trRingSVG(inner, L, tr, label = "Rashi chart with today's transits in the outer ring") {
  // with degrees (23 Dec 2026, from users): each transiting graha with its degree and minutes beneath it, in a wider band
  const B = 68, W = 400 + 2 * B, m = 100 + B / 2, by = Array.from({ length: 13 }, () => []);
  tr.forEach(x => by[(x.sign - L + 12) % 12 + 1].push(x));
  const nm = x => `<tspan class="tt" dy="-6">T</tspan><tspan dy="6">${PAB[x.b]}</tspan>${x.retro ? "<tspan>(R)</tspan>" : ""}`;   // (R) on its own, so Hindi shows (व)
  const dg = x => shortDeg(x.deg || "").replace(/'$/, "′");
  // [x, y, "r" row | "c" column] at the middle of each house's part of the band
  const P = { 1: [B + 200, B * .3, "r"], 2: [m, B / 2, "r"], 12: [W - m, B / 2, "r"], 3: [B / 2, m, "c"], 4: [B * .3, B + 200, "c"], 5: [B / 2, W - m, "c"],
    6: [m, W - B / 2, "r"], 7: [B + 200, W - B * .3, "r"], 8: [W - m, W - B / 2, "r"], 9: [W - B / 2, W - m, "c"], 10: [W - B * .3, B + 200, "c"], 11: [W - B / 2, m, "c"] };
  let t = "";
  for (let h = 1; h <= 12; h++) {
    const [x, y, k] = P[h], a = by[h]; if (!a.length) continue;
    const tight = (h === 1 || h === 7) ? a.length > 2 : a.length > 3, gap = tight ? 40 : 50, fs = tight ? ' style="font-size:14.5px"' : "";
    const one = (g, cx, cy) => `<text x="${cx}" y="${cy - 6}" class="rg"${fs} text-anchor="middle" dominant-baseline="middle">${nm(g)}</text>`
      + `<text x="${cx}" y="${cy + 12}" class="rd" text-anchor="middle" dominant-baseline="middle">${dg(g)}</text>`;
    if (k === "r") a.forEach((g, i) => { t += one(g, x + (i - (a.length - 1) / 2) * gap, y + 2); });
    else { const st = a.length > 4 ? 30 : 34, y0 = y - (a.length - 1) * st / 2; a.forEach((g, i) => { t += one(g, x, y0 + i * st); }); }
  }
  const ln = (a, b, c, d) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" class="rl"/>`;
  const lines = ln(0, 0, B, B) + ln(W, 0, W - B, B) + ln(0, W, B, W - B) + ln(W, W, W - B, W - B)
    + ln(B + 200, B, 200, 0) + ln(B + 200, B, 2 * B + 200, 0) + ln(B + 200, W - B, 200, W) + ln(B + 200, W - B, 2 * B + 200, W)
    + ln(B, B + 200, 0, 200) + ln(B, B + 200, 0, 2 * B + 200) + ln(W - B, B + 200, W, 200) + ln(W - B, B + 200, W, 2 * B + 200);
  return `<svg viewBox="-2 -2 ${W + 4} ${W + 4}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}" class="trring">
  <style>.rl{stroke:#a97c2f;stroke-width:1.1}.rg{font:700 17px 'EB Garamond',serif;fill:#c8641a}.rg .tt{font-size:11px;font-weight:800}.rd{font:600 12px 'EB Garamond',serif;fill:#9a5a1c}</style>
  <rect x="0" y="0" width="${W}" height="${W}" fill="#fbf6ea" stroke="#2E3A56" stroke-width="2"/>${lines}
  <svg x="${B}" y="${B}" width="400" height="400" viewBox="-2 -2 404 404">${inner.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "")}</svg>${t}</svg>`;
}
// Rasi tulya Navamsa: navamsa signs of the grahas, read from the Rasi (D1) Lagna
function rtnSVG() {
  const d9 = C.varga_charts.D9;
  const bodies = C.positions.map(p => ({ b: p.body, sign: si(d9.positions[p.body].sign), deg: d9.positions[p.body].degree, retro: p.retrograde }));
  return chartSVG(si(C.varga_charts.D1.lagna), bodies, "Rashi Tulya Navamsa");
}
function bhavaSVG() {
  const bv = C.bhava_sripati.bhavas, sign = [null], houseOf = {};
  bv.forEach(b => { sign[b.bhava] = si(b.middle.split(" ")[0]); b.planets.forEach(p => { houseOf[p] = b.bhava; }); });
  const bodies = C.positions.filter(p => p.body !== "Ascendant").map(p => ({ b: p.body, sign: si(p.sign), deg: p.degree, retro: p.retrograde, h: houseOf[p.body] }));
  return chartSVG(sign[1], bodies, "Bhava · Sripati", true, { sign });
}
function styleSwitch(id) {
  if (APPUI) return `<select class="st-sel" data-style-sel aria-label="Chart style">${[["north", "North"], ["south", "South"], ["east", "East"]].map(([k, l]) => `<option value="${k}"${STYLE === k ? " selected" : ""}>${l}</option>`).join("")}</select>`;
  return `<span class="seg" data-style-switch="${id}"><button data-s="north" class="${STYLE === "north" ? "on" : ""}">North</button><button data-s="south" class="${STYLE === "south" ? "on" : ""}">South</button><button data-s="east" class="${STYLE === "east" ? "on" : ""}">East</button></span>`;
}
document.addEventListener("click", e => {
  const tb = e.target.closest("[data-itk]");
  if (tb) {   // information tabs: one panel at a time
    const box = tb.closest(".itabs");
    // Overview only: the open tab, tapped again, closes its panel; any tab opens it again
    const k = box.dataset.it === "ov" && tb.classList.contains("on") ? "" : tb.dataset.itk; window._it[box.dataset.it] = k;
    box.classList.toggle("closed", !k);
    box.querySelectorAll(":scope > .it-bar [data-itk]").forEach(b => { const on = !!k && b === tb; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
    box.querySelectorAll(":scope > .it-p").forEach(p => p.classList.toggle("on", p.dataset.itp === k));
    return;
  }
  const ob = e.target.closest("[data-ov]");
  if (ob) {   // phones: one small chart at a time under the Rasi chart; tap again to close
    const k = ob.dataset.ov, open = window._ovOpen === k ? "" : k; window._ovOpen = open;
    document.querySelectorAll("[data-ov]").forEach(b => { b.classList.toggle("on", b.dataset.ov === open); b.setAttribute("aria-expanded", b.dataset.ov === open); });
    document.querySelectorAll("[data-ovc]").forEach(c => c.classList.toggle("open", c.dataset.ovc === open));
    return;
  }
  if (APPUI && C) {
    const re = (k, f) => { const sec = document.querySelector(`.pane[data-pane="${k}"]`); if (sec) { sec.innerHTML = f(); applySub(); } };
    if (e.target.closest("[data-chshare]") && window.GLShareCards) {   // Share Your Chart: Rashi, Navamsa and Bhava Chalit as a picture
      const asc = pos("Ascendant"), moon = pos("Moon"), hi = window.GL_I18N && window.GL_I18N.lang === "hi", T = x => (hi && window.GL_I18N.t ? window.GL_I18N.t(x) : x);
      const nm = (document.getElementById("r-name") || {}).textContent || "", mt = (document.getElementById("r-meta") || {}).textContent || "";
      window.GLShareCards.openChart({ name: nm.trim(), meta: mt.trim(),
        sub: hi ? `लग्न ${T(asc.sign)} · चंद्र ${T(moon.sign)}` : `Lagna ${asc.sign} · Moon in ${moon.sign}`,
        charts: { d1: { svg: vargaSVG("D1"), label: hi ? "राशि · D1" : "Rashi · D1", chip: T("Rashi"), small: "D1" },
          d9: { svg: vargaSVG("D9"), label: hi ? "नवमांश · D9" : "Navamsa · D9", chip: T("Navamsa"), small: "D9" },
          bh: { svg: bhavaSVG(), label: hi ? "भाव चलित" : "Bhava Chalit", chip: T("Bhava Chalit"), small: hi ? "श्रीपति" : "Sripati" } } });
      return;
    }
    const jt = e.target.closest("[data-jt]");
    if (jt) { const k = { kar: "gl-kar", aru: "gl-aru", trn: "gl-trn" }[jt.dataset.jt];
      store.set(k, jt.dataset.jt === "trn" ? (store.get(k) === "1" ? "0" : "1") : (store.get(k) === "0" ? "1" : "0")); re("overview", paneOverview); requestAnimationFrame(fitOv); return; }
    const ng = e.target.closest("[data-nadig]"); if (ng) { window._nadiG = ng.dataset.nadig; re("nadi", paneNadi); return; }
    if (e.target.closest("[data-nadiall]")) { window._nadiAll = true; re("nadi", paneNadi); return; }
    const vg = e.target.closest("[data-vg]"); if (vg) { window._varga = vg.dataset.vg; const sel = $("#vsel"); if (sel) sel.value = vg.dataset.vg; drawVarga(vg.dataset.vg); return; }
    const av = e.target.closest("[data-av]"); if (av) { window._avView = av.dataset.av; re("ashtaka", paneAshtaka); return; }
    const kc = e.target.closest("[data-kpc]"); if (kc) { window._kpChart = kc.dataset.kpc; re("kp", paneKP); return; }
    const tv = e.target.closest("[data-trv]"); if (tv) { window._trView = tv.dataset.trv; re("transit", paneTransit); return; }
    if (e.target.closest("[data-trall]")) { window._trAll = true; re("transit", paneTransit); return; }
  }
  if (e.target.id === "tr-now" && C) { loadTransit(); return; }
  if (e.target.id === "asp-now" && C) { loadAspTransit(); return; }
  if (e.target.id === "pp-now" && C) { loadPakshi(null, true); return; }
  const b = e.target.closest("[data-style-switch] button");
  if (!b) return;
  STYLE = b.dataset.s; store.set("gl-style", STYLE);
  renderAll(currentTab());
});

/* ================================================================ helpers */
const table = (heads, rows, cls = "") => `<div class="tbl-wrap"><table class="${cls}"><thead><tr>${heads.map(h => `<th${h.startsWith(">") ? ' class="num"' : ""}>${esc(h.replace(/^>/, ""))}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
const kv = pairs => `<dl class="kv">${pairs.filter(p => p[1] !== undefined && p[1] !== "").map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join("")}</dl>`;
const GRAHA_RE = /\b(Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn|Rahu|Ketu)\b/g;
const colourG = t => String(t ?? "").replace(GRAHA_RE, g => `<b style="color:${PCOL[g]}">${g}</b>`);   // graha names in their chart colours
const key = (k, v, d, badge) => `<div class="key${badge ? " kb" : ""}">${badge ? `<span class="jbadge">${badge}</span>` : ""}<div class="k">${esc(k)}</div><div class="v">${v}</div><div class="d">${d || ""}</div></div>`;
const pos = b => C.positions.find(p => p.body === b);
const SMALL = new Set(["a", "an", "and", "as", "at", "by", "for", "from", "in", "of", "on", "or", "the", "to", "with"]);
const titleCase = t => String(t || "").replace(/[A-Za-z][A-Za-z'’-]*/g, (w, i) => (i > 0 && SMALL.has(w.toLowerCase())) ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1));

function currentVim(date) {
  const md = C.vimshottari.find(x => x.start <= date && date < x.end); if (!md) return {};
  const ad = md.antardashas.find(x => x.start <= date && date < x.end) || {};
  const pd = (ad.pratyantars || []).find(x => x.start <= date && date < x.end) || {};
  return { md, ad, pd };
}
function currentYogini(date) {
  const md = ((C.yogini_dasha || {}).mahadashas || []).find(x => x.start <= date && date < x.end); if (!md) return null;
  return { md, ad: md.antardashas.find(x => x.start <= date && date < x.end) || {} };
}
const currentChara = date => C.chara_dasha.mahadashas.find(x => x.start <= date && date < x.end);

/* ================================================================ panes */
/* tabbed panels (Overview information, Dashas); the chosen tab is kept while the chart is open */
window._it = window._it || {};
function itabs(id, tabs) {
  // Overview: tapping the open tab again closes the panel (the charts move up); window._it.ov === "" means closed
  // Overview starts with every panel closed (Arcchit, 7 Dec 2026), so the Rashi chart is the first thing seen
  const cur = window._it[id] === undefined && id === "ov" ? "" : window._it[id];
  const on = cur === "" ? "" : tabs.some(t => t[0] === cur) ? cur : tabs[0][0];
  return `<div class="itabs${on ? "" : " closed"}" data-it="${id}"><div class="it-bar" role="tablist">${tabs.map(([k, l]) =>
    `<button type="button" role="tab" data-itk="${k}" class="${k === on ? "on" : ""}" aria-selected="${k === on}">${l}</button>`).join("")}</div>
    ${tabs.map(([k, l, html]) => `<div class="it-p${k === on ? " on" : ""}" data-itp="${k}"><h3 class="print-only it-pt">${l}</h3>${html}</div>`).join("")}</div>`;
}
function positionsHTML() {
  let h = "";
  const gi = (C.graha_info || {}).grahas || {};
  const tagcls = f => /Mrityu|Gandanta|Combust|yuddha|shunya/.test(f) ? "tag r" : "tag";
  const KAB = { Atmakaraka: "AK", Amatyakaraka: "AmK", Bhratrikaraka: "BK", Matrikaraka: "MK", Putrakaraka: "PK", Gnatikaraka: "GK", Darakaraka: "DK" };
  const kar = {}; Object.entries(C.chara_karakas || {}).forEach(([k, p]) => { kar[p] = KAB[k] || k; });
  h += table(["Graha", "Karaka", "Sign", "Degree", "Nakshatra", "Pada", "Navamsa", ">Amsa", "Hoda", "Flags"],
    C.positions.map(p => { const x = gi[p.body] || {};
      return `<tr><td><b>${p.body === "Ascendant" ? "Lagna" : p.body}</b>${p.retrograde ? '<span class="tag r">R</span>' : ""}${p.vargottama && p.body !== "Ascendant" ? '<span class="tag">Vargottama</span>' : ""}</td>
      <td>${kar[p.body] ? `<b title="${Object.keys(KAB).find(k => KAB[k] === kar[p.body])}">${kar[p.body]}</b>` : '<span class="muted">—</span>'}</td>
      <td>${p.sign}</td><td>${p.degree}</td><td>${p.nakshatra}</td><td class="c">${p.pada}</td><td>${p.D9}</td>
      <td class="num">${x.amsa ?? ""}</td><td data-hoda="${Object.keys(NAK_AB).indexOf(p.nakshatra)},${p.pada}">${esc(x.hoda || "")}</td>
      <td>${(x.flags || []).filter(f => !/CK replacement/.test(f)).map(f => `<span class="${tagcls(f)}">${esc(titleCase(f))}</span>`).join(" ") || '<span class="muted">—</span>'}</td></tr>`; }));
  h += `<p class="note">Karaka: Jaimini chara karakas, 7-karaka scheme (AK Atma, AmK Amatya, BK Bhratri, MK Matri, PK Putra, GK Gnati, DK Dara). Amsa is the navamsa number within the sign (1–9); Hoda is the nakshatra-pada syllable.</p>`;
  return h;
}
/* Nava Tara (6 Dec 2026): the 27 nakshatras counted from the nakshatra of a chosen graha (the Moon by default),
   in nine groups of three: the tara of each nakshatra is its count from the base, (n - 1) mod 9. */
const TARAS = [["Janma", "Birth", "mixed"], ["Sampat", "Wealth", "good"], ["Vipat", "Danger", "bad"], ["Kshema", "Well-being", "good"],
  ["Pratyak", "Obstacles", "bad"], ["Sadhana", "Achievement", "good"], ["Naidhana", "Destruction", "bad"], ["Mitra", "Friend", "good"],
  ["Parama Mitra", "Great Friend", "good"]];
function navaTaraHTML(base) {
  base = base || window._ntBase || "Moon";
  const NAKS = Object.keys(NAK_AB);
  const bp = C.positions.find(p => (p.body === "Ascendant" ? "Lagna" : p.body) === base) || pos("Moon");
  const b0 = NAKS.indexOf(bp.nakshatra);
  const occ = {};   // natal grahas in each nakshatra
  C.positions.forEach(p => { const k = NAKS.indexOf(p.nakshatra); (occ[k] = occ[k] || []).push(p.body === "Ascendant" ? "Lagna" : p.body); });
  const chip = g => `<span class="nt-g" style="color:${PCOL[g] || "inherit"}">${PAB[g] || g}</span>`;
  const opts = ["Moon", "Lagna", "Sun", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"]
    .map(g => `<option value="${g}"${g === base ? " selected" : ""}>${g}</option>`).join("");
  const rows = TARAS.map(([n, en, q], t) => {
    const cells = [0, 1, 2].map(c => { const k = (b0 + t + 9 * c) % 27;
      return `<div class="nt-n"><div class="nt-top"><span class="nt-k">${k + 1}</span><span class="nt-gs">${(occ[k] || []).map(chip).join("")}</span></div><span class="nt-nm">${NAKS[k]}</span></div>`; }).join("");
    return `<div class="nt-row nt-${q}"><div class="nt-t"><b><span class="nt-no">${t + 1}.</span> <span>${n}</span></b><span class="nt-en">${en}</span></div>${cells}</div>`;
  }).join("");
  return `<div class="ntara" id="nt-box"><div class="nt-head"><label for="nt-base">Counted from</label>
      <select id="nt-base">${opts}</select><span><span class="muted">Base nakshatra:</span> <b>${bp.nakshatra}</b></span></div>
    <div class="nt-grid">${rows}</div>
    <p class="note">Each nakshatra's tara is its count from the base nakshatra: the 1st, 10th and 19th are Janma, the 2nd, 11th and 20th Sampat, and so on. Sampat, Kshema, Sadhana, Mitra and Parama Mitra are favourable; Vipat, Pratyak and Naidhana are not; Janma is mixed. The grahas of the chart are shown beside the nakshatra they occupy.</p></div>`;
}
document.addEventListener("change", e => {
  if (e.target.id !== "nt-base") return;
  window._ntBase = e.target.value;
  const box = document.getElementById("nt-box");
  if (box) box.outerHTML = navaTaraHTML(window._ntBase);
  if (window.GL_I18N && window.GL_I18N.apply) try { window.GL_I18N.apply(document.querySelector('[data-itp="nt"]')); } catch {}
});
function paneOverview() {
  const asc = pos("Ascendant"), moon = pos("Moon"), sun = pos("Sun");
  const t = todayISO(), v = currentVim(t);   // Chara Dasha Now box removed (Arcchit, 6 Dec 2026): eight boxes
  const y = currentYogini(t);
  const BP = birthParts();
  const keysHTML = `<div class="keys">
    ${key("Lagna", `<span style="color:${PCOL.Lagna}">${asc.sign}</span>`, `${SANSKRIT[si(asc.sign)]} · ${shortDeg(asc.degree)} · ${asc.nakshatra}`, "As")}
    ${key("Moon Sign (Rashi)", `<span style="color:${PCOL.Moon}">${moon.sign}</span>`, `${SANSKRIT[si(moon.sign)]} · ${shortDeg(moon.degree)}`, "Mo")}
    ${key("Janma Nakshatra", moon.nakshatra, `Pada ${moon.pada} · lord ${colourG(moon.nakshatra_lord)}`, "Nk")}
    ${key("Sun Sign (Sidereal)", `<span style="color:${PCOL.Sun}">${sun.sign}</span>`, `${SANSKRIT[si(sun.sign)]} · ${shortDeg(sun.degree)}`, "Su")}
    ${key("Vimshottari Now", v.md ? colourG(`${v.md.mahadasha} · ${v.ad.antardasha}`) : "", v.md ? `Pratyantar ${colourG(v.pd.pratyantar || "")} · until ${fmtDate(v.ad.end)}` : "", "VD")}
    ${key("Yogini Dasha Now", y ? `${y.md.yogini} · ${y.ad.yogini}` : "", y ? `${colourG(y.md.lord)} · ${colourG(y.ad.lord)} · until ${fmtDate(y.ad.end)}` : "", "YD")}
    ${key("Dasha at Birth", colourG(C.dasha_at_birth.periods.replace(/-/g, " · ")), `balance ${C.dasha_at_birth.balance}`, "DB")}
    ${key("Ayanamsa", C.settings.ayanamsa_value, "Lahiri (Chitrapaksha)", "Ay")}
  </div>`;
  if (APPUI) {
    const k = store.get("gl-kar") !== "0", a = store.get("gl-aru") !== "0", tn = store.get("gl-trn") === "1";
    const tg = (key, on, l) => `<button type="button" class="tg${on ? " on" : ""}" data-jt="${key}" aria-pressed="${on}">${l}</button>`;
    const open = window._ovOpen || "";
    const sm = [["bhava", "Bhava Chalit", bhavaSVG(), "Bhava Chalit · Sripati"], ["d9", "Navamsa D9", vargaSVG("D9"), "Navamsa · D9"],
      ["rtn", "Rashi Tulya Navamsa", rtnSVG(), "Rashi Tulya Navamsa"], ["d10", "Dasamsa D10", vargaSVG("D10"), "Dasamsa · D10"]];
    return `<div class="card ov-card"><div class="chart-tools ov-tools"><h2 style="margin:0">Rashi · D1</h2>${window.GL_APP && window.GLShareCards ? `<button type="button" class="ch-share" data-chshare aria-label="Share the chart"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M7.5 7.5 12 3l4.5 4.5"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg><span>Share</span></button>` : ""}<span class="ov-tg">${tg("kar", k, "Karakas")}${tg("aru", a, "Arudhas")}${tg("trn", tn, "Transits")}${styleSwitch("ov")}</span></div>
      <div class="ovlay"><div class="chartbox ov-main">${vargaSVG("D1")}${tn ? `<div class="trkey">${C._transit ? `<b>T</b> Transits as on ${fmtDate(C._transit.at_local.slice(0, 10))}, ${t12(C._transit.at_local.slice(11, 16))}` : "Working out today's transits…"}</div>` : ""}</div>
      <div class="ov-btns">${sm.map(([k2, l]) => `<button type="button" data-ov="${k2}" class="${open === k2 ? "on" : ""}" aria-expanded="${open === k2}">${l}</button>`).join("")}</div>
      ${sm.map(([k2, , svg, cap]) => `<div class="chartbox ov-s${open === k2 ? " open" : ""}" data-ovc="${k2}">${svg}<div class="cap">${cap}</div></div>`).join("")}</div>
      <details class="about"><summary>About this chart</summary>
      <p class="note">Bhava chart: planets placed by Sripati bhava. ${STYLE === "north" ? "House numbers show the sign of each bhava madhya, so a sign can repeat." : "Boxes count bhavas from the Lagna sign."} Rashi Tulya Navamsa: each graha in its navamsa sign, with houses counted from the Rashi Lagna. Rashi chart: degree and nakshatra of each graha, As is the Lagna and BB the Bhrigu Bindu, listed in degree order within each house.</p>
      <p class="note">On the Rashi chart each graha carries its Jaimini chara karaka (AK to DK). AL is the Arudha Lagna, UL the Upapada and A2 to A11 the other Arudha padas. (R) marks a retrograde graha.</p></details></div>
      <div class="card itcard ov-more">${itabs("ov", [["key", "Key Info", keysHTML], ["pos", "Planetary Positions", positionsHTML()],
        ["pan", "Birth Panchang", BP.pan], ["cal", "Hindu Calendar", BP.cal], ["ava", "Avakhada Chakra", BP.ava], ["nt", "Nava Tara", navaTaraHTML()]])}</div>`;
  }
  let h = `<div class="card itcard">${itabs("ov", [["key", "Key Info", keysHTML], ["pos", "Planetary Positions", positionsHTML()],
    ["pan", "Birth Panchang", BP.pan], ["cal", "Hindu Calendar", BP.cal], ["ava", "Avakhada Chakra", BP.ava], ["nt", "Nava Tara", navaTaraHTML()]])}</div>
  <div class="card" style="margin-top:1.1rem"><div class="chart-tools"><h2 style="margin:0">Rashi &amp; Key Charts</h2>${styleSwitch("ov")}</div>
  ${(() => { const open = window._ovOpen || "";
    const sm = [["bhava", "Bhava Chalit", bhavaSVG(), "Bhava Chalit · Sripati"], ["d9", "Navamsa D9", vargaSVG("D9"), "Navamsa · D9"],
      ["rtn", "Rashi Tulya Navamsa", rtnSVG(), "Rashi Tulya Navamsa"], ["d10", "Dasamsa D10", vargaSVG("D10"), "Dasamsa · D10"]];
    return `<div class="ovlay"><div class="chartbox ov-main">${vargaSVG("D1")}<div class="cap">Rashi · D1</div></div>
    <div class="ov-btns">${sm.map(([k, l]) => `<button type="button" data-ov="${k}" class="${open === k ? "on" : ""}" aria-expanded="${open === k}">${l}</button>`).join("")}</div>
    ${sm.map(([k, , svg, cap]) => `<div class="chartbox ov-s${open === k ? " open" : ""}" data-ovc="${k}">${svg}<div class="cap">${cap}</div></div>`).join("")}</div>`; })()}
  <p class="note">Bhava chart: planets placed by Sripati bhava. ${STYLE === "north" ? "House numbers show the sign of each bhava madhya, so a sign can repeat." : "Boxes count bhavas from the Lagna sign."} Rashi Tulya Navamsa: each graha in its navamsa sign, with houses counted from the Rashi Lagna. Rashi chart: degree and nakshatra of each graha, As is the Lagna and BB the Bhrigu Bindu, listed in degree order within each house.</p>
  <p class="note">On the Rashi chart each graha carries its Jaimini chara karaka (AK to DK). AL is the Arudha Lagna, UL the Upapada and A2 to A11 the other Arudha padas. (R) marks a retrograde graha.</p></div>
`;
  return h;
}



function paneNadi() {
  const N = C.nadi_progression;
  if (!N) return `<div class="card"><h2>Nadi Progression</h2><p>This chart came from an older version of the calculator. Restart the server, then cast the chart again.</p></div>`;
  const G = ["Jupiter", "Saturn", "Rahu", "Ketu"];
  const when = window._nadiDate || todayISO();
  const at = when + "T12:00:00";
  const ms = x => new Date(x).getTime();
  const deg = (row, span, dir) => { const f = 1 - (ms(row.end) - ms(at)) / 864e5 / span; const x = dir === "forward" ? f * 30 : 30 - f * 30;
    const d = Math.floor(x), m = Math.floor((x - d) * 60), s = Math.floor(((x - d) * 60 - m) * 60);
    return `${String(d).padStart(2, "0")}°${String(m).padStart(2, "0")}'${String(s).padStart(2, "0")}"`; };
  const dt = x => fmtDate(x.slice(0, 10));
  const cur = p => { const g = N.grahas[p]; const mj = g.majors.find(m => m.start <= at && at < m.end); if (!mj) return null;
    const sb = mj.subs.find(x => x.start <= at && at < x.end); return { g, mj, sb }; };
  let h = `<div class="card"><div class="chart-tools"><h2 style="margin:0">Current Progression</h2>
    <label style="display:flex;gap:.5rem;align-items:center;margin:0">As on <input type="date" id="nadi-date" value="${when}" style="width:auto"></label></div>`;
  h += table(["Graha", "Major progression", "Major until", "Sub progression", "Sub until", "Direction"], G.map(p => { const c = cur(p);
    if (!c) return `<tr><td>${p}</td><td colspan="5" class="muted">Outside the 120-year range</td></tr>`;
    return `<tr><td><b style="color:${PCOL[p]}">${p}</b></td><td><b>${c.mj.sign}</b> ${deg(c.mj, c.g.full_major_days, c.mj.direction)}</td><td class="muted">${dt(c.mj.end)}</td>
      <td><b>${c.sb.sign}</b> ${deg(c.sb, c.g.full_sub_days, c.mj.direction)}</td><td class="muted">${dt(c.sb.end)}</td><td>${c.mj.direction === "forward" ? "Forward" : "Backward"}</td></tr>`; }));
  h += `<p class="note">Major: one sign per orbital period (Jupiter 11.86 yrs, Saturn 29.46 yrs, Rahu and Ketu 18.6 yrs). Sub: one sign per twelfth of that, restarting from the Major's sign with each new Major. Opening balance from the natal degree; Rahu and Ketu move backward.</p></div>`;
  const by = +C.birth_local.slice(0, 4), gsel = APPUI ? (window._nadiG || "Jupiter") : null, all = !!window._nadiAll;
  if (APPUI) h += `<div class="chiprow nadi-g">${G.map(p => `<button type="button" data-nadig="${p}" class="${p === gsel ? "on" : ""}">${p}</button>`).join("")}</div>`;
  h += `<div class="grid2" style="margin-top:1.1rem">`;
  for (const p of G) {
    if (APPUI && p !== gsel) continue;
    const g = N.grahas[p];
    h += `<div class="card dasha"><h2 style="color:${PCOL[p]}">${p} · Progression Periods</h2><p class="note" style="margin-top:-.5rem">Natal ${g.natal}. ${esc(g.rule)}</p>`;
    let later = 0;
    for (const m of g.majors) {
      const on = m.start <= at && at < m.end;
      if (APPUI && !all && +m.start.slice(0, 4) > by + 100) { later++; continue; }
      h += `<details class="${on ? "cur" : ""}" ${on ? "open" : ""}><summary><span class="chev">›</span><span><b>${m.sign}</b> <span class="muted small">${m.direction === "forward" ? "forward" : "backward"}${m.partial ? " · from birth" : ""}</span></span><span class="dates">${dt(m.start)} – ${dt(m.end)}</span></summary><div class="lvl2">`;
      h += m.subs.map(x => `<div class="row ${x.start <= at && at < x.end ? "cur" : ""}"><span>${m.sign} · ${x.sign}</span><span class="dates">${dt(x.start)} – ${dt(x.end)}</span></div>`).join("");
      h += `</div></details>`;
    }
    if (later) h += `<button type="button" class="more-link" data-nadiall>Show later periods (after age 100) ›</button>`;
    h += `</div>`;
  }
  return h + `</div>`;
}

async function loadVarsha(y) {
  try {
    const [date, time] = C.birth_local.split(" ");
    const r = await fetch(`${API}/api/varsha`, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ date, time, lat: +C.lat, lon: +C.lon, utc_offset: +C.tz, year: y }) });
    if (!r.ok) throw new Error();
    C.varshaphala.years.push(await r.json());
    C.varshaphala.years.sort((a, b) => a.year - b.year);
  } catch { const sec = document.querySelector('.pane[data-pane="varsha"] .loading'); if (sec) sec.textContent = "That year could not be loaded. Please try again."; return; }
  const sec = document.querySelector('.pane[data-pane="varsha"]'); if (sec) sec.innerHTML = paneVarsha();
}
function paneVarsha() {
  const V = C.varshaphala;
  if (!V) return `<div class="card"><h2>Varshaphala</h2><p>This chart came from an older version of the calculator. Restart the server, then cast the chart again.</p></div>`;
  const now = new Date(); const nowISO = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
  const birthY = +C.birth_local.slice(0, 4);
  const maxY = (V.available_years || [1, V.years.length])[1];
  const have = {}; V.years.forEach(y => { have[y.year] = y; });
  const cur = V.years.find(y => y.varsha_pravesh <= nowISO && nowISO < y.next_pravesh);
  const sel = window._varshaYear ?? (cur ? cur.year : V.years[0].year);
  const v = have[sel];
  const dtt = x => `${fmtDate(x.slice(0, 10))} · ${t12(x.slice(11, APPUI ? 16 : 19))}`;
  const rng = (a, b) => APPUI ? `${fmtDate(a.slice(0, 10))} – ${fmtDate(b.slice(0, 10))}` : `<span>${dtt(a)} –</span> <span>${dtt(b)}</span>`;   // the two ends wrap onto two lines on a narrow phone
  const ord = n => n + (n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th");
  const opts = Array.from({ length: maxY }, (_, k) => k + 1).map(y => `<option value="${y}" ${y === sel ? "selected" : ""}>${birthY + y}–${birthY + y + 1} · ${ord(y)} year${cur && y === cur.year ? " · running" : ""}</option>`).join("");
  if (!v) {
    loadVarsha(sel);
    return `<div class="card"><div class="chart-tools"><h2 style="margin:0">Varshaphala</h2><select id="varsha-sel" style="max-width:340px">${opts}</select></div><p class="loading">Casting the annual chart…</p></div>`;
  }
  const bodies = Object.entries(v.positions).map(([b, x]) => ({ b, sign: si(x.sign), deg: x.degree, retro: x.retrograde }));
  bodies.push({ b: "Ascendant", sign: si(v.lagna.sign) });
  let h = `<div class="card"><div class="chart-tools"><h2 style="margin:0">Varshaphala</h2><select id="varsha-sel" style="max-width:340px">${opts}</select></div>`;
  h += `<div class="keys" style="margin-bottom:0">
    ${key("Varsha Pravesh", dtt(v.varsha_pravesh), v.day_birth ? "Day birth" : "Night birth")}
    ${key("Varsha Lagna", v.lagna.sign, `${SANSKRIT[si(v.lagna.sign)]} · ${shortDeg(v.lagna.degree)}`)}
    ${key("Muntha", v.muntha.sign, `house ${v.muntha.house} · lord ${v.muntha.lord}`)}
    ${key("Year Lord (Varsheshwara)", `<span style="color:${PCOL[v.year_lord]}">${v.year_lord}</span>`, "strongest Panchadhikari aspecting the Lagna")}
    ${key("Year Ends", dtt(v.next_pravesh), "next Varsha Pravesh")}
    ${key("Completed Years", v.year, "")}
  </div></div>`;
  h += `<div class="grid2" style="margin-top:1.1rem"><div class="card"><div class="chart-tools"><h2 style="margin:0">Varsha Chart</h2>${styleSwitch("vp")}</div>
    <div class="chartbox">${chartSVG(si(v.lagna.sign), bodies, `Varsha ${v.varsha_pravesh.slice(0, 4)}`)}<div class="cap">Annual Chart · ${v.varsha_pravesh.slice(0, 4)}</div></div></div>`;
  h += `<div class="card"><h2>Positions</h2>` + table(["Graha", "Sign", "Degree", ">House"],
    [`<tr><td><b>Lagna</b></td><td>${v.lagna.sign}</td><td>${v.lagna.degree}</td><td class="num">1</td></tr>`,
     `<tr><td><b>Muntha</b></td><td>${v.muntha.sign}</td><td class="muted">natal Lagna degree</td><td class="num">${v.muntha.house}</td></tr>`,
     ...Object.entries(v.positions).map(([b, x]) => `<tr><td><b style="color:${PCOL[b]}">${b}</b>${x.retrograde ? '<span class="tag r">R</span>' : ""}</td><td>${x.sign}</td><td>${x.degree}</td><td class="num">${x.house}</td></tr>`)]) + `</div></div>`;
  h += `<div style="margin-top:1.1rem"><div class="card"><h2>Panchadhikaris and Year Lord</h2>`;
  h += APPUI ? table(["Graha", ">House", "Aspects Lagna", ">Pancha-vargiya"], Object.entries(v.candidates).map(([p, c]) =>
    `<tr${p === v.year_lord ? ' class="now"' : ""}><td><b style="color:${PCOL[p]}">${p}</b><div class="office">${c.offices.join(", ")}</div></td><td class="num">${c.house}</td><td>${c.aspects_lagna ? "Yes" : '<span class="muted">No</span>'}</td><td class="num">${c.bala.total.toFixed(2)}</td></tr>`)) :
    table(["Graha", "Office", ">House", "Aspects Lagna", ">Pancha-vargiya"], Object.entries(v.candidates).map(([p, c]) =>
    `<tr${p === v.year_lord ? ' class="now"' : ""}><td><b style="color:${PCOL[p]}">${p}</b></td><td style="white-space:normal">${c.offices.join(", ")}</td><td class="num">${c.house}</td><td>${c.aspects_lagna ? "Yes" : '<span class="muted">No</span>'}</td><td class="num">${c.bala.total.toFixed(2)}</td></tr>`));
  h += `<p class="note">Year lord: the strongest office-bearer (Pancha-vargiya bala: kshetra, uchcha, hadda, drekkana, navamsa, ÷ 4) that aspects the Varsha Lagna by Tajaka aspect.</p></div>`;
  h += `</div>`;
  const P7v = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
  if (v.pancha_vargiya) {
    const pv = v.pancha_vargiya, hb = v.harsha_bala;
    const rowp = (lab, k, b) => `<tr><td>${b ? "<b>" + lab + "</b>" : lab}</td>${P7v.map(p => `<td class="num">${b ? "<b>" : ""}${pv[p][k].toFixed(2)}${b ? "</b>" : ""}</td>`).join("")}</tr>`;
    const rowh = (lab, k, b) => `<tr><td>${b ? "<b>" + lab + "</b>" : lab}</td>${P7v.map(p => `<td class="num">${b ? "<b>" : ""}${hb[p][k]}${b ? "</b>" : ""}</td>`).join("")}</tr>`;
    h += `<div class="grid2" style="margin-top:1.1rem"><div class="card"><h2>Pancha-vargiya Bala</h2>` +
      table(["", ...P7v.map(p => ">" + PAB[p])], [rowp("Kshetra (Graha)", "kshetra"), rowp("Uchcha", "uchcha"), rowp("Hadda", "hadda"), rowp("Drekkana", "drekkana"), rowp("Navamsa", "navamsa"), rowp("Total ÷ 4", "total", 1)]) +
      `<p class="note">Friendship by position in the annual chart: 3/5/9/11 apart friend, 2/6/8/12 neutral, 1/4/7/10 enemy.</p></div>`;
    h += `<div class="card"><h2>Harsha Bala</h2>` +
      table(["", ...P7v.map(p => ">" + PAB[p])], [rowh("1. Special House", "first"), rowh("2. Own or Exaltation Sign", "second"), rowh("3. Gender Half of the Chart", "third"), rowh("4. Day / Night", "fourth"), rowh("Total", "total", 1)]) +
      `<p class="note">Five points for each condition met; out of 20.</p></div></div>`;
  }
  if (v.mudda) {
    h += `<div class="card dasha dasha-t" style="margin-top:1.1rem"><h2>Mudda Dasha</h2><p class="note" style="margin-top:-.5rem">Vimshottari compressed into the year; first lord from the natal nakshatra lord moved on by the completed years, balance from the Moon at birth.</p>`;
    for (const m of v.mudda) {
      const on = m.start <= nowISO && nowISO < m.end;
      h += `<details class="${on ? "cur" : ""}" ${on ? "open" : ""}><summary><span class="chev">›</span><b style="color:${PCOL[m.lord]}">${m.lord}</b><span class="dates">${rng(m.start, m.end)}</span></summary><div class="lvl2">`;
      h += m.antardashas.map(a => `<div class="row ${a.start <= nowISO && nowISO < a.end ? "cur" : ""}"><span>${m.lord} · ${a.lord}</span><span class="dates">${rng(a.start, a.end)}</span></div>`).join("");
      h += `</div></details>`;
    }
    h += `</div>`;
  }
  return h;
}

function paneVargas() {
  const opts = Object.keys(C.varga_charts).map(k => `<option value="${k}">${k} · ${VARGA_NAMES[k]}</option>`).join("");
  let h = `<div class="card no-print"><div class="vg-lay">
    <div class="vg-sw">${styleSwitch("vg")}</div><div class="vg-sel"><select id="vsel" aria-label="Divisional chart">${opts}</select></div>
    <div class="chartbox vg-chart" id="vchart"></div><div class="vg-info" id="vinfo"></div></div></div>
    <div class="print-only">${(() => { const ks = Object.keys(C.varga_charts), out = [];
      for (let i = 0; i < ks.length; i += 12) out.push(`<div class="vgrid">${ks.slice(i, i + 12).map(k =>
        `<div class="chartbox">${vargaSVG(k, false)}<div class="cap">${VARGA_NAMES[k]} · ${k}</div></div>`).join("")}</div>`);
      return out.join(""); })()}</div>
`;
  return h;
}
function drawVarga(n) {
  const vc = C.varga_charts[n];
  $("#vchart").innerHTML = vargaSVG(n) + `<div class="cap">${VARGA_NAMES[n]} · ${n} · Lagna ${vc.lagna}${APPUI ? ' <span class="swipe-hint">‹ swipe ›</span>' : ""}</div>`;
  document.querySelectorAll("[data-vg]").forEach(b => b.classList.toggle("on", b.dataset.vg === n));
  const all = document.querySelector(".vg-all"); if (all) all.classList.toggle("on", !["D9", "D10", "D7", "D60", "D150"].includes(n));
  const gi = (C.graha_info || {}).grahas || {};
  const dev = b => ((gi[b] || {}).devata || {})[n];
  const hasDev = C.positions.some(p => dev(p.body));
  $("#vinfo").innerHTML = `<h3 style="margin-top:0">${esc(vc.name)}: ${esc(titleCase(vc.signifies))}</h3>` +
    table(["Graha", "Sign", "House", "Degree", "Dignity", ...(hasDev ? [n === "D150" ? "Nadiamsa" : "Deity"] : [])], C.positions.map(p => { const x = vc.positions[p.body];
      return `<tr><td>${p.body === "Ascendant" ? "Lagna" : p.body}</td><td>${x.sign}</td><td class="c">${x.house}</td><td>${x.degree || "<span class='muted'>n/a</span>"}</td><td>${x.dignity || ""}</td>${hasDev ? `<td>${esc(dev(p.body) || "")}</td>` : ""}</tr>`; })) +
    `<p class="note">Rule used: ${esc(vc.rule)}.${!hasDev ? " Parashara names no presiding deities for this chart." : n === "D150" ? " Nadiamsa: the name of the part of the sign, one 150th of it, that each graha occupies, from Deva Keralam (Chandra Kala Nadi)." : " Deity: the presiding deity of the part of the sign each graha occupies in this chart (BPHS)."}</p>`;
  requestAnimationFrame(fitVarga);
}
/* Divisional charts on wide screens: chart top level with the heading, bottom level with the last table row */
function fitVarga() {
  const box = $("#vchart"), svg = box && box.querySelector("svg"), h3 = $("#vinfo h3"), tb = $("#vinfo .tbl-wrap");
  if (!svg) return;
  svg.style.width = ""; svg.style.maxWidth = ""; svg.style.marginTop = "";
  if (window.innerWidth <= 860 || !box.offsetParent || !h3 || !tb) return;
  const top = h3.getBoundingClientRect().top, want = tb.getBoundingClientRect().bottom - top;
  const w = Math.max(400, Math.min(want, box.clientWidth));
  svg.style.maxWidth = "none"; svg.style.width = `${w}px`;
  svg.style.marginTop = `${Math.max(0, top - box.getBoundingClientRect().top)}px`;
}

function paneDashas() {
  const t = todayISO();
  let h = `<p class="note" style="margin-top:0">From the Moon. Mahadasha, antardasha and pratyantar; today's period is highlighted.</p>`;
  for (const md of C.vimshottari) {
    const cur = md.start <= t && t < md.end;
    h += `<details class="${cur ? "cur" : ""}" ${cur ? "open" : ""}><summary><span class="chev">›</span><b>${md.mahadasha}</b><span class="dates">${fmtDate(md.start)} – ${fmtDate(md.end)}</span></summary><div class="lvl2">`;
    for (const ad of md.antardashas) {
      const ca = ad.start <= t && t < ad.end;
      h += `<details class="${ca ? "cur" : ""}" ${ca ? "open" : ""}><summary><span class="chev">›</span>${md.mahadasha} · ${ad.antardasha}<span class="dates">${fmtDate(ad.start)} – ${fmtDate(ad.end)}</span></summary><div class="lvl3">`;
      h += ad.pratyantars.map(pd => `<div class="row ${pd.start <= t && t < pd.end ? "cur" : ""}"><span>${pd.pratyantar}</span><span class="dates">${fmtDate(pd.start)} – ${fmtDate(pd.end)}</span></div>`).join("");
      h += `</div></details>`;
    }
    h += `</div></details>`;
  }
  const vim = h;
  h = `<p class="note" style="margin-top:0">Jaimini Chara dasha. Runs ${C.chara_dasha.direction} from the Lagna; years and lord shown.</p>`;
  for (const md of C.chara_dasha.mahadashas) {
    const cur = md.start <= t && t < md.end;
    h += `<details class="${cur ? "cur" : ""}" ${cur ? "open" : ""}><summary><span class="chev">›</span><span><b>${md.sign}</b> <span class="muted small">${md.years}y · ${PAB[md.lord]}${md.cycle === 2 ? " · 2nd" : ""}</span></span><span class="dates">${fmtDate(md.start)} – ${fmtDate(md.end)}</span></summary><div class="lvl2">`;
    h += md.antardashas.map(a => `<div class="row ${a.start <= t && t < a.end ? "cur" : ""}"><span>${md.sign} · ${a.sign}</span><span class="dates">${fmtDate(a.start)} – ${fmtDate(a.end)}</span></div>`).join("");
    h += `</div></details>`;
  }
  const chara = h;
  h = `<p class="note" style="margin-top:0">From the Moon. A 36-year cycle of eight yoginis, with antardashas.</p>`;
  for (const md of (C.yogini_dasha || {}).mahadashas || []) {
    const cur = md.start <= t && t < md.end;
    h += `<details class="${cur ? "cur" : ""}" ${cur ? "open" : ""}><summary><span class="chev">›</span><span><b>${md.yogini}</b> <span class="muted small">${PAB[md.lord]} · ${md.years}y</span></span><span class="dates">${fmtDate(md.start)} – ${fmtDate(md.end)}</span></summary><div class="lvl2">`;
    h += md.antardashas.map(a => `<div class="row ${a.start <= t && t < a.end ? "cur" : ""}"><span>${md.yogini} · ${a.yogini} <span class="muted small">${PAB[a.lord]}</span></span><span class="dates">${fmtDate(a.start)} – ${fmtDate(a.end)}</span></div>`).join("");
    h += `</div></details>`;
  }
  if (APPUI) {
    const v = currentVim(t);
    const now = v.md ? `<div class="run-now"><div class="k">Running Now · Vimshottari</div><div class="v">${v.md.mahadasha}<i>›</i>${v.ad.antardasha}<i>›</i>${v.pd.pratyantar || ""}</div>
      <div class="d">${v.pd.pratyantar ? `${v.pd.pratyantar} pratyantar until ${fmtDate(v.pd.end)}<br>` : ""}${v.ad.antardasha} antardasha until ${fmtDate(v.ad.end)} · ${v.md.mahadasha} mahadasha until ${fmtDate(v.md.end)}</div></div>` : "";
    return `${now}<div class="card dasha">${itabs("da", [["vim", "Vimshottari", vim], ["chara", "Chara", chara], ["yog", "Yogini", h]])}</div>`;
  }
  return `<div class="card dasha">${itabs("da", [["vim", "Vimshottari Dasha", vim], ["chara", "Chara Dasha", chara], ["yog", "Yogini Dasha", h]])}</div>`;
}

function paneStrength() {
  const g = C.strengths.graha;
  const row = (label, f, cls = "") => `<tr class="${cls}"><td>${label}</td>${P7.map(p => `<td class="num">${f(g[p], p)}</td>`).join("")}</tr>`;
  const sp = k => x => r2(x.sthana_parts[k]), kp = k => x => r2(x.kala_parts[k]);
  let h = `<div class="card st-sb"><h2>Shadbala</h2><p class="note" style="margin-top:-.5rem">Six-fold strength in virupas (60 virupas = 1 rupa).</p>`;
  h += table(["", ...P7], [
    row("Uccha", sp("uccha")), row("Saptavargaja", sp("saptavargaja")), row("Ojayugma", sp("ojayugma")), row("Kendradi", sp("kendradi")), row("Drekkana", sp("drekkana")),
    row("<b>1. Sthana Bala</b>", x => `<b>${r2(x.sthana)}</b>`), row("<b>2. Dig Bala</b>", x => `<b>${r2(x.dig)}</b>`),
    row("Natonnata", kp("natonnata")), row("Paksha", kp("paksha")), row("Tribhaga", kp("tribhaga")), row("Varsha", kp("varsha")), row("Masa", kp("masa")),
    row("Vara", kp("vara")), row("Hora", kp("hora")), row("Ayana", kp("ayana")), row("Yuddha", kp("yuddha")),
    row("<b>3. Kala Bala</b>", x => `<b>${r2(x.kala)}</b>`), row("<b>4. Chesta Bala</b>", x => `<b>${r2(x.chesta)}</b>`),
    row("<b>5. Naisargika Bala</b>", x => `<b>${r2(x.naisargika)}</b>`), row("<b>6. Drig Bala</b>", x => `<b>${r2(x.drig)}</b>`),
    row("<b>Total</b>", x => `<b>${r2(x.total)}</b>`), row("Rupas", x => r2(x.rupas)), row("Required (Virupas)", x => x.required),
    row("% of Required", x => `${Math.round(x.ratio * 100)}%<div class="bar"><i class="${x.ratio < 1 ? "low" : ""}" style="width:${Math.min(100, x.ratio / 2 * 100)}%"></i></div>`),
    row("Rank", x => x.rank), row("Ishta Phala", x => r2(x.ishta_phala)), row("Kashta Phala", x => r2(x.kashta_phala)),
  ]);
  h += `</div><div class="grid2" style="margin-top:1.1rem"><div class="card st-bb"><h2>Bhava Bala</h2>`;
  h += table(["House", "Sign", ">From lord", ">Dig", ">Drishti", ">Planets", ">Day/Night", ">Total"], C.strengths.bhava.map(b =>
    `<tr><td class="c">${b.bhava}</td><td>${SIGNS[b.sign_index]}</td><td class="num">${r2(b.from_lord)}</td><td class="num">${b.dig}</td><td class="num">${r2(b.drishti)}</td><td class="num">${b.planets_in}</td><td class="num">${b.day_night}</td><td class="num"><b>${r2(b.total)}</b></td></tr>`));
  h += `</div><div class="card st-vb"><h2>Vimshopaka Bala</h2><p class="note" style="margin-top:-.5rem">Out of 20.</p>`;
  const vm = C.strengths.vimshopaka, P9 = [...P7, "Rahu", "Ketu"];
  h += table(["Scheme", ...P9.map(p => PAB[p])], Object.keys(vm).map(s => `<tr><td>${s[0].toUpperCase() + s.slice(1)}</td>${P9.map(p => `<td class="num">${vm[s][p].toFixed(1)}</td>`).join("")}</tr>`));
  return h + `</div></div>`;
}

function paneAshtaka() {
  const A = C.ashtakavarga, lag = si(pos("Ascendant").sign);
  const order = Array.from({ length: 12 }, (_, i) => (lag + i) % 12);
  const heads = ["", ...order.map((s, i) => `${SAB[s]} (${i + 1})`), ">Total"];
  const owners = Object.keys(A.bhinnashtakavarga);
  const rows = owners.map(o => { const b = A.bhinnashtakavarga[o].bindus;
    return `<tr><td>${o}</td>${order.map(s => { const v = b[SIGNS[s]]; return `<td class="c ${v >= 5 ? "hi" : v <= 2 ? "lo" : ""}">${v}</td>`; }).join("")}<td class="num">${A.bhinnashtakavarga[o].total}</td></tr>`; });
  const sav = A.sarvashtakavarga.bindus;
  rows.push(`<tr><td><b>Sarva</b></td>${order.map(s => { const v = sav[SIGNS[s]]; return `<td class="c ${v >= 28 ? "hi" : v <= 24 ? "lo" : ""}"><b>${v}</b></td>`; }).join("")}<td class="num"><b>${A.sarvashtakavarga.total}</b></td></tr>`);
  if (APPUI) {
    const view = window._avView || "table";
    const charts = `<div class="av-charts">${owners.map(o => `<div class="chartbox"><div>${savSVG(A.bhinnashtakavarga[o].bindus, 5, 2, PAB[o] || "La")}</div><div class="cap">${o} · ${A.bhinnashtakavarga[o].total}</div></div>`).join("")}</div>`;
    return `<div class="card av"><h2>Ashtakavarga</h2><div class="chart-tools av-tools"><span class="seg av-sw"><button type="button" data-av="table" class="${view === "table" ? "on" : ""}">Table</button><button type="button" data-av="charts" class="${view === "charts" ? "on" : ""}">As Charts</button></span></div>
      ${view === "table" ? table(heads, rows, "av") : charts}
      <details class="about"><summary>About</summary><p class="note">Signs in house order from the Lagna. Bhinnashtakavarga of the seven grahas and the Lagna; Sarvashtakavarga from the seven grahas. Gold: 5+ bindus (28+ in Sarva).</p></details></div>
    <div class="card" style="margin-top:1.1rem"><div class="sav-head"><h2 style="margin:0">Sarvashtakavarga Chart</h2>${styleSwitch("av")}</div>
    <div class="chartbox sav-box">${savSVG()}<div class="cap">Sarvashtakavarga · ${A.sarvashtakavarga.total} Bindus</div></div>
    <p class="note" style="text-align:center">Bindus in each sign from the seven grahas. Gold: 28 or more; grey: 24 or fewer.</p></div>`;
  }
  return `<div class="card av"><h2>Ashtakavarga</h2><p class="note" style="margin-top:-.5rem">Signs in house order from the Lagna. Bhinnashtakavarga of the seven grahas and the Lagna; Sarvashtakavarga from the seven grahas. Gold: 5+ bindus (28+ in Sarva).</p>${table(heads, rows, "av")}</div>
    <div class="card" style="margin-top:1.1rem"><div class="sav-head"><h2 style="margin:0">Sarvashtakavarga Chart</h2>${styleSwitch("av")}</div>
    <div class="chartbox sav-box">${savSVG()}<div class="cap">Sarvashtakavarga · ${A.sarvashtakavarga.total} Bindus</div></div>
    <p class="note" style="text-align:center">Bindus in each sign from the seven grahas. Gold: 28 or more; grey: 24 or fewer.</p></div>`;
}
/* Sarvashtakavarga as a chart: the bindu total of each sign in its house */
function savSVG(src, hi = 28, lo = 24, ttl = "SAV") {
  const sav = src || C.ashtakavarga.sarvashtakavarga.bindus, lag = si(pos("Ascendant").sign);
  const cls = v => v >= hi ? "hi" : v <= lo ? "lo" : "";
  let g = "";
  if (STYLE === "north") {
    for (let h = 1; h <= 12; h++) {
      const s = (lag + h - 1) % 12, v = sav[SIGNS[s]];
      g += `<polygon points="${N_POLY[h]}" class="hs${h === 1 ? " lg" : ""}"/>`;
      g += `<text x="${N_NUM[h][0]}" y="${N_NUM[h][1]}" class="num" text-anchor="middle" dominant-baseline="middle">${s + 1}</text>`;
      const [x, y] = h === 1 ? [200, 92] : N_TXT[h];
      g += `<text x="${x}" y="${y}" class="bv ${cls(v)}" text-anchor="middle" dominant-baseline="middle">${v}</text>`;
    }
  } else {
    for (let s = 0; s < 12; s++) {
      const cell = signCell(s, lag), v = sav[SIGNS[s]];
      g += cell.shape + cell.num;
      g += `<text x="${cell.c[0]}" y="${cell.c[1] - (STYLE === "east" ? 0 : 2)}" class="bv ${cls(v)}${STYLE === "east" && s % 3 ? " sm" : ""}" text-anchor="middle" dominant-baseline="middle">${v}</text>`;
    }
    g += `<text x="200" y="200" class="ttl" text-anchor="middle" dominant-baseline="middle">${ttl}</text>`;
  }
  return `<svg viewBox="-2 -2 404 404" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sarvashtakavarga chart">
  <style>.hs{fill:#ffffff;stroke:#a97c2f;stroke-width:1.2}.hs.lg{fill:#f7ecd4}text.num{font:600 12px 'EB Garamond',serif;fill:#a97c2f}
  .bv{font:700 30px 'EB Garamond',serif;fill:#2E3A56}.bv.sm{font-size:24px}.bv.hi{fill:#a97c2f}.bv.lo{fill:#9a9284}.ascl{stroke:#a97c2f;stroke-width:1.2}
  .ttl{font:800 18px 'EB Garamond',serif;fill:#2F2B26}</style>
  <rect x="0" y="0" width="400" height="400" fill="#ffffff" stroke="#2E3A56" stroke-width="2"/>${g}</svg>`;
}

/* ================================================================ Jaimini and special points */
const KAR = [["Atmakaraka", "AK", "The soul, the self"], ["Amatyakaraka", "AmK", "Career, counsel"], ["Bhratrikaraka", "BK", "Siblings, courage"],
  ["Matrikaraka", "MK", "Mother, education"], ["Putrakaraka", "PK", "Children, intellect"], ["Gnatikaraka", "GK", "Rivals, obstacles"], ["Darakaraka", "DK", "Spouse, partners"]];
const splitPos = s => { const m = String(s || "").match(/^(\S+)\s*(.*)$/); return m ? [m[1], (m[2] || "").replace(/"$/, "").replace(/'\d\d$/, "'")] : [s, ""]; };
const gc = g => `<b style="color:${PCOL[g] || "#2F2B26"}">${g}</b>`;
const specials = sp => [["Hora Lagna", "HL", sp.hora_lagna], ["Ghati Lagna", "GL", sp.ghati_lagna], ["Bhava Lagna", "BL", sp.bhava_lagna],
  ["Sree Lagna", "SL", sp.sree_lagna], ["Pranapada", "PP", sp.pranapada_lagna], ["Varnada Lagna", "VL", sp.varnada_lagna],
  ["Gulika", "Gk", sp.gulika], ["Mandi", "Md", sp.mandi], ["Bhrigu Bindu", "BB", sp.bhrigu_bindu.position]];

/* a sign chart with short labels in each sign (Arudha padas, special lagnas) */
function labelSVG(items, title) {
  const lag = si(pos("Ascendant").sign), by = Array.from({ length: 12 }, () => []);
  items.forEach(([lab, sign, cls]) => { const k = si(sign); if (k >= 0) by[k].push([lab, cls]); });
  // nameY: in an East corner triangle the stack keeps 18 units clear of the sign name (14 Dec 2026)
  const stack = (x, y, arr, nameY) => { const per = arr.length > 4 ? 2 : 1, lines = [];
    for (let i = 0; i < arr.length; i += per) lines.push(arr.slice(i, i + per));
    const half = (lines.length - 1) * 11;
    if (nameY != null) y = nameY < y ? Math.max(y, nameY + 18 + half) : Math.min(y, nameY - 18 - half);
    return lines.map((l, i) => `<text x="${x}" y="${y + (i - (lines.length - 1) / 2) * 22}" text-anchor="middle" dominant-baseline="middle">${l.map(([t, c]) => `<tspan class="lb ${c || ""}">${t}</tspan>`).join('<tspan class="gp"> </tspan>')}</text>`).join(""); };
  let g = "";
  if (STYLE === "north") {
    for (let h = 1; h <= 12; h++) { const s = (lag + h - 1) % 12;
      g += `<polygon points="${N_POLY[h]}" class="hs${h === 1 ? " lg" : ""}"/><text x="${N_NUM[h][0]}" y="${N_NUM[h][1]}" class="num" text-anchor="middle" dominant-baseline="middle">${s + 1}</text>`;
      const [x, y] = h === 1 ? [200, 88] : N_TXT[h]; g += stack(x, y, by[s]); }
  } else {
    for (let s = 0; s < 12; s++) { const cell = signCell(s, lag);
      g += cell.shape + cell.num + stack(cell.c[0], cell.c[1], by[s], STYLE === "east" && cell.tri ? cell.nameY : null); }
    g += `<text x="200" y="200" class="ttl" text-anchor="middle" dominant-baseline="middle">${title}</text>`;
  }
  return `<svg viewBox="-2 -2 404 404" xmlns="http://www.w3.org/2000/svg"><style>.hs{fill:#fff;stroke:#a97c2f;stroke-width:1.2}.hs.lg{fill:#f7ecd4}
  text.num{font:600 12px 'EB Garamond',serif;fill:#a97c2f}.lb{font:700 17px 'EB Garamond',serif;fill:#2E3A56}.lb.al{fill:#a97c2f}.lb.ul{fill:#be185d}
  .gp{font-size:10px}.ascl{stroke:#a97c2f;stroke-width:1.2}.ttl{font:800 16px 'EB Garamond',serif;fill:#2F2B26}</style>
  <rect x="0" y="0" width="400" height="400" fill="#fff" stroke="#2E3A56" stroke-width="2"/>${g}</svg>`;
}
const aspectChips = sp => (sp.jaimini_aspects || []).map(a => { const [x, y] = a.split("-"); return `<span class="jchip">${gc(x)}<span class="jx">⇄</span>${gc(y)}</span>`; }).join("");

function paneJaimini() {
  const sp = C.special_points;
  const spec = specials(sp).map(([n, , v]) => { const [s, d] = splitPos(v); return `<div class="jt small"><div class="jt-n">${n}</div><div class="jt-g"><b>${s}</b> <span class="muted">${d}</span></div></div>`; }).join("");
  const pts = [["Yogi", sp.yogi], ["Duplicate Yogi", sp.duplicate_yogi], ["Avayogi", sp.avayogi], ["Maheshwara", sp.maheshwara], ["Karakamsha", sp.karakamsha]]
    .map(([n, v]) => `<div class="jt small"><div class="jt-n">${n}</div><div class="jt-g">${PCOL[v] ? gc(v) : `<b>${v}</b>`}</div></div>`).join("");
  const items = Object.entries(sp.arudha_padas).map(([k, v]) => [k === "A1" ? "AL" : k === "A12" ? "UL" : k, v, k === "A1" ? "al" : k === "A12" ? "ul" : ""]);
  // Chara Karakas, option E (Arcchit, 18 Dec 2026): name and meaning, then the graha with its degree and sign; two columns on wide screens
  const kpos = {}; C.positions.forEach(p => { kpos[p.body] = p; });
  const kdm = d => String(d || "").replace(/^(\d+)°(\d+)'.*$/, "$1° $2′");
  const kel = `<div class="ke-list">${KAR.map(([n, ab, m], i) => { const g = C.chara_karakas[n], p = kpos[g] || {};
    return `<div class="ke-r${i === 0 ? " ak" : ""}"><span class="ke-ab">${ab}</span><span class="ke-nm"><b>${n}</b><small>${m}</small></span>`
      + `<span class="ke-g">${gc(g)}<small>${kdm(p.degree)} ${p.sign || ""}</small></span></div>`; }).join("")}</div>`;
  return `<div class="card" data-js="jk"><h2>Chara Karakas</h2>${kel}</div>
    <div class="grid2" data-js="jp" style="margin-top:1.1rem"><div class="card"><div class="chart-tools"><h2 style="margin:0">Arudha Padas</h2>${styleSwitch("jm")}</div>
      <div class="chartbox">${labelSVG(items, "Arudha")}<div class="cap">AL Arudha Lagna · UL Upapada · A2 to A11</div></div></div>
      <div class="card"><h2>Special Lagnas</h2><div class="jtiles k3">${spec}</div>
      <h3>Yogi and Karakamsha</h3><div class="jtiles k3">${pts}</div>
      <h3>Dagdha Rashis</h3><div class="jchips">${(sp.dagdha_rashis || []).map(r => `<span class="jchip">${r}</span>`).join("") || "None"}</div></div></div>
    <div class="card" data-js="jp" style="margin-top:1.1rem"><h2>Jaimini Sign Aspects</h2><div class="jchips">${aspectChips(sp)}</div></div>${jaiminiReadings()}`;
}

/* Jaimini readings (17 Dec 2026), from the engine's "jaimini" block. Rules: Arcchit's course, The Jaimini Code.
   Charts calculated before the engine had the block simply show nothing extra. */
const JSIGN_FROM = (s, n) => SIGNS[(si(s) + n - 1 + 120) % 12];
const JHOUSE = (a, b) => ((si(b) - si(a) + 12) % 12) + 1;
const jord = n => n + ({ 1: "st", 2: "nd", 3: "rd" }[n] || "th");
function jsees(a, b) {
  const i = si(a), j = si(b); if (i === j) return false;
  if (i % 3 === 2) return j % 3 === 2;
  if (i % 3 === 0) return j % 3 === 1 && j !== (i + 1) % 12;
  return j % 3 === 0 && j !== (i + 11) % 12;
}
const JHI = () => !!(window.GL_I18N && window.GL_I18N.lang === "hi");
const JKAB = { AK: "आका", AmK: "अमाका", BK: "भ्राका", MK: "माका", PK: "पुका", GK: "ज्ञाका", DK: "दाका" };
const JWORD_HI = { "Exalted": "उच्च", "Debilitated": "नीच", "Own sign": "स्वराशि", "Moolatrikona": "मूलत्रिकोण", "Vargottama": "वर्गोत्तम",
  "in the Navamsa": "नवांश में", "in Jaimini raja yogas": "जैमिनी राजयोगों में", "with a natural benefic": "नैसर्गिक शुभ ग्रह के साथ" };
const JFACT_HI = [[/^(\d+)th from the Lagna$/, "लग्न से $1वाँ"], [/^(\d+)th from the Karakamsha$/, "कारकांश से $1वाँ"],
  [/^AK (\d+)th from it$/, "आका इससे $1वाँ"], [/^holds an afflicted Moon$/, "पीड़ित चंद्र इसमें"],
  [/^GK (\w+) in or aspecting it$/, "ज्ञाका $1 इसमें या इस पर दृष्टि"], [/^hemmed by malefics$/, "पाप ग्रहों से घिरा"], [/^pada (.+)$/, "पद $1"]];
function jaiminiReadings() {
  const J = C.jaimini; if (!J) return "";
  return `<div id="jread">${jaiminiHTML(J)}</div>`;
}
window.addEventListener("gl-lang", () => { const box = document.getElementById("jread"); if (box && C && C.jaimini) box.innerHTML = jaiminiHTML(C.jaimini); });
// phones: the Karakamsha | Swamsha switch shows one chart at a time (Arcchit, 18 Dec 2026)
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest(".kk-sw [data-kk]"); if (!b) return;
  const card = b.closest(".card"), two = card && card.querySelector(".kk-two"); if (!two) return;
  two.dataset.show = b.dataset.kk;
  card.querySelectorAll(".kk-sw [data-kk]").forEach(x => x.classList.toggle("on", x === b));
});
function jaiminiHTML(J) {
  const hi = JHI(), H = (en, h) => hi ? h : en;
  const ab = k => hi ? (JKAB[k] || k) : k;
  const yname = n => hi ? n.replace(/\b(AK|AmK|PK|DK)\b/g, m => JKAB[m]).replace("5th lord", "पंचमेश").replace("Moon and Venus", "चंद्र और शुक्र")
    .replace("Moon with four or more grahas", "चार या अधिक ग्रहों से युक्त चंद्र").replace("Maharaja Yoga", "महाराज योग") : n;
  const wd = x => hi ? x.replace(/^(.+?) in the Navamsa$/, (m, d) => `${JWORD_HI["in the Navamsa"]} ${JWORD_HI[d] || d}`).replace(/^.+$/, m => JWORD_HI[m] || m) : x.charAt(0).toLowerCase() + x.slice(1);
  const hn = n => hi ? `${n}वाँ` : jord(n);
  const pos = {}; C.positions.forEach(p => { pos[p.body] = p.sign; });
  const list = a => a && a.length ? a.map(gc).join(", ") : `<span class="muted">${H("None", "कोई नहीं")}</span>`;
  const KL = J.karakamsha.sign, AK = J.karakamsha.from_atmakaraka;
  const today = new Date().toISOString().slice(0, 10);
  const range = m => `<span class="pd">${fmtDate(m.start).slice(3)}<small>${hi ? `${fmtDate(m.end).slice(3)} तक` : `to ${fmtDate(m.end).slice(3)}`}</small></span>`;
  const yrs = n => `<small>${n} ${H(n === 1 ? "year" : "years", "वर्ष")}</small>`;
  const isNow = m => m.start <= today && today < m.end;

  // Karakamsha: the Swamsha (D9 from the Karakamsha) and what is present from it
  const d9 = C.varga_charts.D9;
  const d9b = C.positions.map(p => ({ b: p.body === "Ascendant" ? "Lagna" : p.body, sign: si(d9.positions[p.body].sign), deg: d9.positions[p.body].degree }));
  const d1 = C.varga_charts.D1;
  const d1b = C.positions.map(p => ({ b: p.body === "Ascendant" ? "Lagna" : p.body, sign: si(d1.positions[p.body].sign), deg: d1.positions[p.body].degree }));
  const JRES_HI = { "work connected with government": "सरकार से जुड़ा कार्य", "renowned in one's line of work": "अपने कार्यक्षेत्र में प्रसिद्धि",
    "renowned in one's line of work, firm and lasting": "अपने कार्यक्षेत्र में स्थिर और स्थायी प्रसिद्धि" };
  const cap = x => x.charAt(0).toUpperCase() + x.slice(1);
  const ind = J.karakamsha.indications || [];
  const sut = ind.map(x => `<li class="yes"><span>${gc(x.graha)}<span class="yt">${hi ? JRES_HI[x.result] || x.result : cap(x.result)}</span></span></li>`).join("");
  const kk = `<div class="card jr" data-js="jm"><h2>${H("Karakamsha", "कारकांश")}</h2>
    <div class="jlead"><span>${H("Atmakaraka", "आत्मकारक")}</span> ${gc(AK)} <span>${H("in the Navamsa:", "नवांश में:")}</span> <b>${KL}</b></div>
    <div class="seg kk-sw" role="tablist"><button type="button" class="on" data-kk="k">${H("Karakamsha", "कारकांश")}</button><button type="button" data-kk="s">${H("Swamsha", "स्वांश")}</button></div>
    <div class="kk-two" data-show="k">
      <div class="chartbox kk-k">${chartSVG(si(KL), d1b, "Karakamsha", true)}<div class="cap">${H("Karakamsha: the Rashi chart from the Karakamsha", "कारकांश: कारकांश से राशि कुंडली")}</div></div>
      <div class="chartbox kk-s">${chartSVG(si(KL), d9b, "Swamsha", true)}<div class="cap">${H("Swamsha: the Navamsa from the Karakamsha", "स्वांश: कारकांश से नवांश")}</div></div>
    </div>
    ${sut ? `<h3>${H("From the Karakamsha", "कारकांश से")}</h3><ul class="ylist kres">${sut}</ul>` : ""}</div>`;

  // Raja yogas
  const st = y => Object.entries(y.strength || {}).filter(([, v]) => v.length).map(([g, v]) => `${g} ${v.map(wd).join(", ")}`).join("; ");
  const how = y => y.name === "Maharaja Yoga" ? (hi ? `${({ Karakamsha: "कारकांश", Lagna: "लग्न", Swamsha: "स्वांश" })[y.from]} से ${hn(y.house)}` : `${jord(y.house)} from the ${y.from}`)
    : y.link === "conjunction" ? H(`together in ${y.signs[0]}`, `${y.signs[0]} में युति`)
    : y.signs.length > 1 ? H(`mutual aspect, ${y.signs[0]} and ${y.signs[1]}`, `परस्पर दृष्टि, ${y.signs[0]} और ${y.signs[1]}`)
    : H(`aspected by ${(y.influences || []).join(", ")}`, `${(y.influences || []).join(", ")} की दृष्टि या युति`);
  const yl = J.raja_yogas.map(y => `<li class="yes"><span class="yk">${y.chart}</span><span><span class="yt"><b>${yname(y.name)}</b> · ${y.grahas.map(gc).join(H(" and ", " और "))}</span><small>${how(y)}${y.note ? " · " + H(y.note, "राजयोग और धनयोग") : ""}${st(y) ? " · " + st(y) : ""}</small></span></li>`).join("");
  const ry = `<div class="card jr" data-js="jy"><h2>${H("Jaimini Raja Yogas", "जैमिनी राजयोग")}</h2>
    <p class="note">${H("AK, AmK, PK, DK and the 5th lord joined or in mutual sign aspect, in the Rashi and the Navamsa, with the Moon and Venus yogas and Maharaja Yoga.",
      "आत्मकारक, अमात्यकारक, पुत्रकारक, दारकारक और पंचमेश की युति या परस्पर राशि दृष्टि, राशि और नवांश दोनों में; साथ में चंद्र-शुक्र योग और महाराज योग।")}</p>
    <div class="jlead"><span>${H("5th lord", "पंचमेश")}</span> ${gc(J.fifth_lord)}</div>
    <ul class="ylist">${yl || `<li><span class="muted">${H("None of these yogas is formed.", "इनमें से कोई योग नहीं बनता।")}</span></li>`}</ul></div>`;

  // Argala onto each house from the Lagna
  const gclass = { "Superior": "gS", "Above Average": "gA", "Average": "gV" };
  const gname = { "Superior": "उत्तम", "Above Average": "मध्यम से ऊपर", "Average": "सामान्य" };
  const kind = x => x.kind === "Principal" ? hn(x.house) : `${H(x.kind, { Vipareeta: "विपरीत", Trikona: "त्रिकोण" }[x.kind])} ${hn(x.house)}`;
  const ag = J.argala.map(h => {
    const rows = h.argalas.map(x => `<div class="ag-r"><i>${kind(x)}</i><span>${x.grahas.map(gc).join(", ")}${x.obstructed_by.length ? ` <span class="muted">${H("obstructed by", "विरोध:")}</span> ${x.obstructed_by.map(gc).join(", ")}` : ""}${x.holds ? "" : ` <em class="neg">${H("Blocked", "बाधित")}</em>`}</span></div>`).join("")
      || `<div class="ag-r"><span class="muted">${H("No argala", "कोई अर्गला नहीं")}</span></div>`;
    return `<div class="ag"><div class="ag-h"><b>${H(`${jord(h.house)} house`, `${h.house}वाँ भाव`)}</b> <small>${h.sign}</small>${h.grade ? `<em class="gr ${gclass[h.grade]}">${H(h.grade, gname[h.grade])}</em>` : ""}</div>${rows}</div>`;
  }).join("");
  const arg = `<div class="card jr" data-js="ja"><h2>${H("Argala", "अर्गला")}</h2>
    <p class="note">${H("The 2nd, 4th and 11th intervene; the 12th, 10th and 3rd obstruct. Three malefics in the 3rd form Vipareeta argala. Benefics alone in the 5th or 9th, with the other trine empty, form Trikona argala. Rahu and Ketu are not counted.",
      "दूसरे, चौथे और ग्यारहवें भाव के ग्रह अर्गला देते हैं; बारहवें, दसवें और तीसरे के ग्रह विरोध करते हैं। तीसरे भाव में तीन पाप ग्रह विपरीत अर्गला बनाते हैं। पाँचवें या नौवें में केवल शुभ ग्रह हों और दूसरा त्रिकोण खाली हो, तो त्रिकोण अर्गला बनती है। राहु और केतु नहीं गिने जाते।")}</p>
    <div class="ags">${ag}</div></div>`;

  // Reading the running Chara Dasha period
  const md = (C.chara_dasha.mahadashas || []).find(isNow);
  let cd = "";
  if (md) {
    const S = md.sign, ad = (md.antardashas || []).find(isNow);
    const G9 = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];
    const G7 = G9.slice(0, 7);
    const inS = G9.filter(g => pos[g] === S), asp = G7.filter(g => pos[g] !== S && jsees(pos[g], S));
    const kIn = Object.entries(J.karakas_short).filter(([g]) => pos[g] === S || (G7.includes(g) && jsees(pos[g], S))).map(([g, k]) => `${gc(g)} <small>${ab(k)}</small>`);
    const pads = Object.entries(C.special_points.arudha_padas).filter(([, v]) => v === S).map(([k]) => k === "A1" ? "AL" : k === "A12" ? "UL" : k);
    const arS = (J.argala.find(h => h.sign === S) || { argalas: [] }).argalas.filter(x => x.holds);
    const ryK = [...new Set(J.raja_yogas.filter(y => y.chart === "Rashi" && [1, 4, 7, 10].includes(JHOUSE(S, y.signs[0]))).map(y => yname(y.name)))];
    const none = `<span class="muted">${H("None", "कोई नहीं")}</span>`;
    // option H (Arcchit, 18 Dec 2026): the running period beside the seven facts on wide screens, stacked on phones
    const pct = m => { const t = Date.now(), s0 = Date.parse(m.start), e0 = Date.parse(m.end); return Math.max(0, Math.min(100, (t - s0) / (e0 - s0) * 100)).toFixed(1); };
    const yrs1 = n => H(`${n} ${n === 1 ? "year" : "years"}`, `${n} वर्ष`);
    const per = (lab, m, len) => `<div><span class="cdn-l">${lab}</span><span class="cdn-v">${m.sign}${len ? ` <small>${len}</small>` : ""}</span>`
      + `<span class="cdn-d">${hi ? `${fmtDate(m.start)} से ${fmtDate(m.end)} तक` : `${fmtDate(m.start)} to ${fmtDate(m.end)}`}</span><span class="cdn-bar"><i style="width:${pct(m)}%"></i></span></div>`;
    const facts = [
      [H("House", "भाव"), H(`${jord(JHOUSE(pos.Ascendant, S))} from the Lagna`, `लग्न से ${JHOUSE(pos.Ascendant, S)}वाँ`)],
      [H("Grahas in it", "इसमें स्थित ग्रह"), list(inS)],
      [H("Aspected by", "दृष्टि"), list(asp)],
      [H("Chara karakas", "चर कारक"), kIn.join(", ") || none],
      [H("Arudha padas", "आरूढ़ पद"), pads.join(", ") || none],
      [H("Argala onto it", "इस पर अर्गला"), arS.map(x => `${x.grahas.map(gc).join(", ")} <small>${hn(x.house)}</small>`).join(" · ") || none],
      [H("Raja yogas in kendras", "केंद्रों में राजयोग"), ryK.join(", ") || none],
    ];
    cd = `<div class="card jr" data-js="jd"><h2>${H("Reading the Chara Dasha", "चर दशा का विश्लेषण")}</h2><div class="cdh">
      <div class="cdn"><div class="cdn-k">${H("Running Now", "अभी चल रही")}</div><div class="cdn-row">
        ${per(H("Mahadasha", "महादशा"), md, yrs1(md.years))}${ad ? per(H("Antardasha", "अंतर्दशा"), ad, "") : ""}</div></div>
      <div class="cdf">${facts.map(([l, v], i) => `<div class="cdf-r"><span class="cdf-n">${i + 1}</span><span class="cdf-l">${l}</span><span class="cdf-v">${v}</span></div>`).join("")}</div>
    </div></div>`;
  }

  // Career periods from the Amatyakaraka
  const CP = J.career_periods;
  const cr = `<div class="card jr" data-js="jd"><h2>${H("Career Periods", "करियर के काल")}</h2>
    <p class="note">${H("Chara Dasha periods of the sign holding the Amatyakaraka, or with it 9th, 10th or 11th from them. The 10th is the strongest.",
      "चर दशा के वे काल जिनकी राशि में अमात्यकारक हो, या जिनसे अमात्यकारक नौवें, दसवें या ग्यारहवें भाव में हो। दसवाँ सबसे बलवान है।")}</p>
    <div class="jlead"><span>${H("Amatyakaraka", "अमात्यकारक")}</span> ${gc(CP.amatyakaraka)}${CP.qualifiers.length ? ` <small>${CP.qualifiers.map(wd).join(", ")}</small>` : ""}</div>
    <ul class="plist">${CP.periods.map(p => `<li class="${isNow(p) ? "now" : ""}">${range(p)}<span><b>${p.sign}</b> ${yrs(p.years)}<span class="why">${p.amk_house === 1 ? H("Contains the AmK", "अमाका इसमें") : H(`AmK ${jord(p.amk_house)} from it`, `अमाका इससे ${p.amk_house}वाँ`)}${p.strongest ? H(" · the strongest", " · सबसे बलवान") : ""}</span></span></li>`).join("")
      || `<li><span class="muted">${H("None in this life cycle.", "इस चक्र में कोई नहीं।")}</span></li>`}</ul></div>`;

  // Periods needing care (Jaimini arishta)
  const CA = J.care_periods;
  const fact = f => { if (!hi) return f; for (const [re, rep] of JFACT_HI) if (re.test(f)) return f.replace(re, rep); return f; };
  const ak = `<div class="card jr" data-js="jd"><h2>${H("Periods Needing Care", "सावधानी के काल")}</h2>
    <p class="note">${H("Chara Dasha periods where two or more Jaimini arishta factors meet: the 6th, 8th or 12th from the Lagna or the Karakamsha, the AK 6th, 8th or 12th from the period's sign, the Gnatikaraka and the malefics, hemming by malefics, and the padas of the 6th, 8th and 12th.",
      "चर दशा के वे काल जिनमें जैमिनी के दो या अधिक अरिष्ट कारक मिलते हैं: लग्न या कारकांश से छठा, आठवाँ या बारहवाँ भाव; दशा राशि से छठे, आठवें या बारहवें में आत्मकारक; ज्ञातिकारक और पाप ग्रह; पाप ग्रहों से घिराव; और छठे, आठवें व बारहवें भाव के पद।")}</p>
    <div class="jlead"><span>${H("Gnatikaraka", "ज्ञातिकारक")}</span> ${gc(CA.gnatikaraka)}</div>
    <ul class="plist">${CA.periods.map(p => `<li class="${isNow(p) ? "now" : ""}">${range(p)}<span><b>${p.sign}</b> ${yrs(p.years)}<span class="why">${p.factors.map(fact).join(" · ")}</span></span></li>`).join("")
      || `<li><span class="muted">${H("No period brings two factors together.", "किसी काल में दो कारक एक साथ नहीं मिलते।")}</span></li>`}</ul>
    <p class="note">${H("Not every such period brings difficulty. Look for confluence with the Vimshottari dasha before reading it.",
      "ऐसा हर काल कठिनाई नहीं लाता। फलादेश से पहले विंशोत्तरी दशा से मेल अवश्य देखें।")}</p></div>`;

  // Upapada
  const U = J.upapada;
  const up = `<div class="card jr" data-js="jp"><h2>${H("Upapada and Marriage", "उपपद और विवाह")}</h2><div class="jtiles k2">
      <div class="jt small"><div class="jt-n">${H("Upapada (UL)", "उपपद (UL)")}</div><div class="jt-g"><b>${U.sign}</b> · ${list(U.occupants)}</div></div>
      <div class="jt small"><div class="jt-n">${H("2nd from the UL", "उपपद से दूसरा")}</div><div class="jt-g"><b>${U.second_from}</b> · ${list(U.second_occupants)}</div></div>
      <div class="jt small"><div class="jt-n">${H("Lord of the UL", "उपपद का स्वामी")}</div><div class="jt-g">${gc(U.lord)} · <b>${U.lord_sign}</b></div></div>
      <div class="jt small"><div class="jt-n">${H("Darakaraka", "दारकारक")}</div><div class="jt-g">${gc(U.darakaraka)} · <b>${U.darakaraka_sign}</b></div></div></div></div>`;

  const course = `<a class="card mc-hero jcourse" href="https://www.grihalok.com/courses/jaimini-astrology" target="_top">
    <span class="mc-kick" data-noi18n>The Jaimini Code</span><h2>${H("Learn to read all of this with Arcchit", "यह सब पढ़ना सीखें, अर्चित के साथ")}</h2>
    <p>${H("Chara Karakas, Arudhas, Argala, Raja Yogas and Chara Dasha, taught live with real charts.", "चर कारक, आरूढ़, अर्गला, राजयोग और चर दशा, वास्तविक कुंडलियों के साथ लाइव कक्षाओं में।")}</p><span class="mc-btn">${H("See the Course", "पाठ्यक्रम देखें")}</span></a>`;
  return kk + ry + arg + cd + cr + ak + up + course;
}


/* ================================================================ KP (Krishnamurti Paddhati), as Parashara's Light's two KP pages */
const kpAb = g => `<b style="color:${PCOL[g] || "#2F2B26"}" title="${g}">${PAB[g] || g.slice(0, 2)}</b>`;
const kpDeg = d => { const [a, b, c] = String(d).split(":"); return `${+a}°${b}'${c}"`; };
const kpChartDeg = d => { const [a, b] = String(d).split(":"); return `${+a}°${b}'`; };
const kpSN = (full, short) => `<span class="kpw">${full}</span><span class="kpn">${short}</span>`;   // full name on wide screens, short on phones
// table with a long heading on wide screens and a short one on phones: heads = [[wide, short, numeric?]]
const kpTbl = (heads, rows) => `<div class="tbl-wrap"><table class="kp"><thead><tr>${heads.map(([w, n, num, cls]) => `<th class="${num ? "num " : ""}${cls || ""}">${kpSN(w, n)}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
const kpList = arr => arr.length ? arr.map(kpAb).join(", ") : "";
function kpCharts(K) {
  const nine = K.planets.filter(p => PAB[p.body] && p.body !== "Lagna");
  const lag = si(K.planets[0].sign);
  const rasi = nine.map(p => ({ b: p.body, sign: si(p.sign), deg: kpChartDeg(p.degree), retro: p.retrograde, nk: NAK_AB[p.nakshatra] || "" }))
    .sort((a, b) => degNum(a.deg) - degNum(b.deg));
  const sign = [null, ...K.cusps.map(c => si(c.sign))];
  const cusp = nine.map(p => ({ b: p.body, sign: si(p.sign), deg: kpChartDeg(p.degree), retro: p.retrograde, h: p.bhava }));
  if (APPUI) {
    const w = window._kpChart || "birth";
    return `<div class="card kp-ch"><div class="chart-tools"><h2 style="margin:0">${w === "birth" ? "Birth Chart" : "Cuspal Chart"}</h2><span class="ov-tg"><span class="seg"><button type="button" data-kpc="birth" class="${w === "birth" ? "on" : ""}">Birth</button><button type="button" data-kpc="cusp" class="${w === "cusp" ? "on" : ""}">Cuspal</button></span>${styleSwitch("kp")}</span></div>
      ${w === "birth" ? `<div class="chartbox">${chartSVG(lag, rasi, "KP Birth Chart")}<div class="cap">Signs, KP ayanamsa</div></div>` : `<div class="chartbox">${chartSVG(sign[1], cusp, "Cuspal Chart", true, { sign })}<div class="cap">Bhavas from the Placidus cusps</div></div>`}</div>`;
  }
  return `<div class="grid2"><div class="card"><div class="chart-tools"><h2 style="margin:0">Birth Chart</h2>${styleSwitch("kp")}</div>
      <div class="chartbox">${chartSVG(lag, rasi, "KP Birth Chart")}<div class="cap">Signs, KP ayanamsa</div></div></div>
    <div class="card"><h2>Cuspal Chart</h2>
      <div class="chartbox">${chartSVG(sign[1], cusp, "Cuspal Chart", true, { sign })}<div class="cap">Bhavas from the Placidus cusps</div></div></div></div>`;
}
/* ================================================================ western aspects (KP Star One's three tables) */
const ASP_AB = { Sun: "SUN", Moon: "MON", Mars: "MAR", Mercury: "MER", Jupiter: "JUP", Venus: "VEN", Saturn: "SAT", Rahu: "RAH", Ketu: "KET", Uranus: "URA", Neptune: "NEP", Pluto: "PLU" };
const ASP_CUSPS = ["ASC", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
// colours as the desktop KP Star One: very good, good, mild good, very evil, mild evil (Arcchit, 18 Dec 2026)
const ASP_CLS = { Conjunction: "cj", Trine: "gd", Sextile: "gd", "Bi-quintile": "gd", "Degrees 126": "gd", Quintile: "g2", Tredecile: "g2",
  "Degrees 54": "g3", "Semi-quintile": "g3", "Semi-sextile": "g3", "Quin-decile": "g3", Vigintile: "g3", "Degree 162": "g3",
  Opposition: "rd", Square: "rd", Quincunx: "rd", Sesquiquadrate: "pk", "Semi-square": "pk" };
const aspCell = (c, fmt) => `<td class="${c.aspect ? "a-" + ASP_CLS[c.aspect] : ""}">${fmt(c.angle)}${c.aspect ? `<small>${c.aspect}</small>` : ""}</td>`;
const aspGrid = (rows, key, heads, fmt, lagna) => `<div class="tbl-wrap"><table class="asp-t"><thead><tr><th>Planet</th>${heads.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${
  lagna ? `<tr><th>Lagna</th>${lagna.map(c => aspCell(c, fmt)).join("")}</tr>` : ""}${
  rows.map(r => `<tr><th>${ASP_AB[r.planet]}</th>${r[key].map(c => aspCell(c, fmt)).join("")}</tr>`).join("")}</tbody></table></div>`;
const aspCusp = x => x.toFixed(2), aspDeg = x => `${+x.toFixed(2)}°`;
function aspTransitHTML() {
  const T = C._aspT;
  if (!T) return `<p class="loading">Working out the transits…</p>`;
  if (T.error) return `<p class="note">The transits could not be loaded. Please try again.</p>`;
  return `<div class="chart-tools"><span class="muted">${fmtDate(T.at_local.slice(0, 10))} · ${t12(T.at_local.slice(11, 16))} (UTC${T.utc_offset >= 0 ? "+" : ""}${T.utc_offset})</span>
    <span class="ason" style="display:flex;gap:.5rem;align-items:center;flex-wrap:wrap"><label style="display:flex;gap:.5rem;align-items:center;margin:0">As on <input type="datetime-local" id="asp-at" value="${T.at_local}" style="width:auto"></label><button type="button" class="btn ghost" id="asp-now" style="padding:.35rem .9rem">Now</button></span></div>
    ${aspGrid(T.aspects_to_natal_cusps, "cusps", ASP_CUSPS, aspCusp)}`;
}
async function loadAspTransit(atUTC) {
  const A = C.kp && C.kp.aspects;
  if (!A) return;
  try {
    const tzn = C.input && C.input.timezone && C.input.timezone !== "entered by hand" ? C.input.timezone : null;
    const body = { lat: +C.lat, lon: +C.lon, utc_offset: +C.tz, timezone: tzn, at: atUTC || null, natal_cusps: A.cusps, node: A.node };
    const r = await fetch(`${API}/api/transit`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error();
    C._aspT = await r.json();
  } catch { C._aspT = { error: true }; }
  const box = document.querySelector(".asp-tr"); if (box) box.innerHTML = aspTransitHTML();
}
function aspectsHTML(A) {
  if (!A) return `<p class="note">This chart came from an older version of the calculator. Cast it again to see the aspects.</p>`;
  if (!C._aspT) setTimeout(() => loadAspTransit(), 0);
  const orbsP = `<p class="note">Each figure is the planet on the left less the planet above, from 0 to 360°, read as KP Star One reads it: one way round, except the Conjunction, Opposition, Trine and Square. Orbs: Opposition 8°, Trine, Square and Sextile 6°, Bi-quintile, Quincunx and Sesquiquadrate 3°, Quintile, Tredecile, Degrees 54, Semi-square, Semi-quintile, Semi-sextile, Quin-decile, Vigintile and Degree 162 2°, Degrees 126 0.5°. Conjunction: Sun 8° applying and 12° separating, Moon 6° and 8°, the others 1° and 2°.</p>`;
  const orbs = `<p class="note">Orbs: Conjunction 11°, Opposition 8°, Trine, Square and Sextile 6°, Sesquiquadrate and Quincunx 3°, Semi-sextile, Semi-quintile, Degrees 54, Tredecile and Degree 162 2°, Degrees 126 0.5°. Degrees 54 and 126 are read to the cusps only.</p>`;
  return `<div class="asp-tabs">${itabs("wa", [
    ["pp", kpSN("Aspects to Planets", "Planets"), `${aspGrid(A.to_planets, "planets", A.to_planets.map(r => ASP_AB[r.planet]), aspDeg, A.lagna)}${A.version >= 2 ? orbsP : orbs}`],
    ["pc", kpSN("Aspects to Cusps", "Cusps"), `${aspGrid(A.to_cusps, "cusps", ASP_CUSPS, aspCusp)}
      <p class="note">The figure is the cusp less the planet, counted forward from 0 to 360°; the aspect is read from the shorter arc. Placidus cusps.</p>${orbs}`],
    ["tr", kpSN("Transit to Natal Cusps", "Transit"), `<div class="asp-tr">${aspTransitHTML()}</div>${orbs}`]])}</div>`;
}
function paneKP() {
  const K = C.kp;
  if (!K) return `<div class="card"><p class="note">This chart came from an older version of the calculator. Cast it again to see the KP pages.</p></div>`;
  const R = K.ruling_planets;
  const rp = R.map(r => `<div class="jt small"><div class="jt-n">${r.name}</div><div class="jt-g">${gc(r.planet)}</div></div>`).join("");
  const top = `<div class="card kp-rp"><h2>Ruling Planets</h2><div class="jtiles kp10">${rp}
      <div class="jt small"><div class="jt-n">Fortuna</div><div class="jt-g"><b>${K.fortuna.sign}</b> <span class="muted">${kpDeg(K.fortuna.degree)}</span></div></div>
      <div class="jt small"><div class="jt-n">Balance of Dasha</div><div class="jt-g">${gc(K.dasha_balance.lord)} <span class="muted">${K.dasha_balance.years}y ${K.dasha_balance.months}m ${K.dasha_balance.days}d</span></div></div>
      <div class="jt small"><div class="jt-n">KP Ayanamsa</div><div class="jt-g"><b>${kpDeg(K.settings.ayanamsa_value)}</b></div></div></div>
    <p class="note">The day lord is that of the Vedic day of birth, counted from sunrise.</p></div>`;
  const lordCells = p => `<td>${kpAb(p.sign_lord)}</td><td>${kpAb(p.star_lord)}</td><td>${kpAb(p.sub_lord)}</td><td>${kpAb(p.sub_sub_lord)}</td>`;
  const heads = [["Sign", "Sign"], ["Degree", "Degree"], ["Nakshatra", "Nak"], ["Pada", "Pd", 1], ["Sign Lord", "RL"], ["Star Lord", "NL"], ["Sub Lord", "SL"], ["Sub-sub Lord", "SS"]];
  const planets = kpTbl([["Planet", "Planet"], ["R/C", "R/C", 0, "kp-rc"], ...heads], K.planets.map(p => `<tr><td>${p.body === "Lagna" ? "<b>Lagna</b>" : kpSN(gc(p.body), kpAb(p.body) + (p.retrograde || p.combust ? `<sup>${[p.retrograde ? "R" : "", p.combust ? "C" : ""].join("")}</sup>` : ""))}</td>
    <td class="kp-rc">${[p.retrograde ? "R" : "", p.combust ? "C" : ""].join(" ").trim()}</td><td>${kpSN(p.sign, SAB[si(p.sign)])}</td><td class="num">${kpDeg(p.degree)}</td><td>${kpSN(p.nakshatra, NAK_AB[p.nakshatra] || p.nakshatra)}</td><td class="num">${p.pada}</td>${lordCells(p)}</tr>`));
  const cusps = kpTbl([["Cusp", "Cusp"], ...heads], K.cusps.map(c => `<tr><td><b>${c.house}</b></td><td>${kpSN(c.sign, SAB[si(c.sign)])}</td><td class="num">${kpDeg(c.degree)}</td><td>${kpSN(c.nakshatra, NAK_AB[c.nakshatra] || c.nakshatra)}</td><td class="num">${c.pada}</td>${lordCells(c)}</tr>`));
  const sigH = kpTbl([["House", "H"], ["In the Star of the Occupants", "Star Occ."], ["Occupants", "Occ."], ["In the Star of the Cusp Sign Lord", "Star Lord"], ["Cusp Sign Lord", "Lord"]],
    K.significators.houses.map(h => `<tr><td><b>${h.house}</b></td><td>${kpList(h.in_star_of_occupants)}</td><td>${kpList(h.occupants)}</td><td>${kpList(h.in_star_of_cusp_lord)}</td><td>${kpAb(h.cusp_sign_lord)}</td></tr>`));
  const sigP = kpTbl([["Planet", "Planet"], ["Very Strong", "V. Strong"], ["Strong", "Strong"], ["Normal", "Normal"], ["Weak", "Weak"]],
    Object.entries(K.significators.planets).map(([p, g]) => `<tr><td>${kpSN(gc(p), kpAb(p))}</td><td>${g.very_strong.join(" ")}</td><td>${g.strong.join(" ")}</td><td>${g.normal.join(" ")}</td><td>${g.weak.join(" ")}</td></tr>`));
  const tabs = itabs("kp", [
    ["pl", "Planets", `${planets}<p class="note">R retrograde, C combust. <span class="kpn">RL sign lord, NL star lord, SL sub lord, SS sub-sub lord. </span>Lords: Su Sun, Mo Moon, Ma Mars, Me Mercury, Ju Jupiter, Ve Venus, Sa Saturn, Ra Rahu, Ke Ketu.</p>`],
    ["cu", "Cusps", `${cusps}<p class="note">Placidus cusps with the KP ayanamsa. A planet belongs to the bhava from its cusp up to the next cusp.</p>`],
    ["sh", "House Significators", `${sigH}<p class="note"><span class="kpn">Star Occ.: planets in the star of an occupant; Occ.: occupants; Star Lord: planets in the star of the cusp sign lord. </span>For each house, from the strongest to the weakest: planets in the star of an occupant, the occupants, planets in the star of the lord of the cusp's sign, and that lord.</p>`],
    ["sp", "Planet Significators", `${sigP}<p class="note">The houses each planet signifies. A house counts twice when the planet's star lord occupies it and twice when the planet itself occupies it, once when the star lord owns its cusp sign and once when the planet owns it: four and over very strong, three strong, two normal, one weak.</p>`],
    ["wa", "Western Aspects", aspectsHTML(K.aspects)]]);
  if (APPUI) return `${kpCharts(K)}${top}<div class="card itcard kp-tabs">${tabs}</div>`;
  return `${top}<div style="margin-top:1.1rem">${kpCharts(K)}</div><div class="card itcard" style="margin-top:1.1rem">${tabs}</div>`;
}

function birthParts() {
  const b = C.birth_particulars, hc = b.hindu_calendar, av = b.avakhada, tc = b.tamil_calendar;
  const pl = b.percent_left_at_birth || {};
  const left = (v, k) => pl[k] === undefined ? v : `${v} <span class="muted">· ${pl[k].toFixed(2)}% left</span><div class="bar" title="${pl[k].toFixed(2)}% left"><i style="width:${pl[k]}%"></i></div>`;
  const pan = `<div class="grid2 it-grid"><div><h3 class="it-h">At Birth</h3><p class="note" style="margin-top:-.3rem">With the share of each still to run at the moment of birth.</p>${kv([
    ["Tithi", left(b.tithi_at_birth, "tithi")], ["Nakshatra", left(b.nakshatra_at_birth, "nakshatra")], ["Yoga", left(b.yoga_at_birth, "yoga")], ["Karana", left(b.karana_at_birth, "karana")],
    ["Weekday", hc.hindu_weekday], ["Paksha", hc.paksha]])}</div>
    <div><h3 class="it-h">At Sunrise</h3>${kv([["Tithi", `${b.tithi_at_sunrise} <span class="muted">till ${t12(b.tithi_end)}</span>`], ["Nakshatra", `${b.nakshatra_at_sunrise} <span class="muted">till ${t12(b.nakshatra_end)}</span>`],
    ["Yoga", `${b.yoga_at_sunrise} <span class="muted">till ${t12(b.yoga_end)}</span>`], ["Karana", `${b.karana_at_sunrise} <span class="muted">till ${t12(b.karana_end)}</span>`],
    ["Sunrise", t12(b.sunrise)], ["Sunset", t12(b.sunset)], ["Next Sunrise", t12(b.next_sunrise)]])}</div></div>`;
  const cal = `<div class="grid2 it-grid"><div><h3 class="it-h">Calendar</h3>${kv([
    ["Vikram Samvat", `${hc.vikram_samvat_chaitradi} (Chaitradi) · ${hc.vikram_samvat_kartikadi} (Kartikadi)`], ["Saka Samvat", hc.saka_samvat],
    ["Lunar Month", `${hc.lunar_month_purnimanta} (Purnimanta) · ${hc.lunar_month_amanta} (Amanta)`], ["Ayana · Gola", `${hc.ayana} · ${hc.gola}`],
    ["Season", hc.season], ["Tamil", `${tc.year}, ${tc.month} ${tc.date}, ${tc.weekday}`], ["Western Sun Sign", b.sunsign_western]])}</div>
    <div><h3 class="it-h">Time</h3>${kv([["Ishtkaal", `${b.ishtkaal_ghatis} ghatis`], ["Local Mean Time", t12(b.local_mean_time)], ["GMT", t12(b.gmt)],
    ["Sidereal Time", b.sidereal_time], ["Bhayat · Bhabhog", `${b.bhayat_ghatis} · ${b.bhabhog_ghatis} ghatis`]])}</div></div>`;
  const avRows = [["Varna", av.varna], ["Vashya", av.vashya], ["Nakshatra and Pada", av.nakshatra_pada], ["Yoni", av.yoni], ["Rashi", av.rashi],
    ["Gana", av.gana], ["Nadi", av.nadi], ["Varga", av.varga], ["Yunja", av.yunja], ["Tatwa", av.tatwa], ["Naamakshar", (m => m ? `<span data-hoda="${Object.keys(NAK_AB).indexOf(m.nakshatra)},${m.pada}">${esc(av.naamakshar)}</span>` : av.naamakshar)(C.positions.find(q => q.body === "Moon"))], ["Paya (by Rashi)", av.paya_rashi]];
  const ava = `<div class="grid2 it-grid"><div>${kv(avRows.slice(0, 6))}</div><div>${kv(avRows.slice(6))}</div></div>`;
  return { pan, cal, ava };
}

/* ================================================================ current transits */
async function loadTransit(atUTC) {
  const pane = () => document.querySelector('.pane[data-pane="transit"]');
  try {
    const tzn = C.input && C.input.timezone && C.input.timezone !== "entered by hand" ? C.input.timezone : null;
    const body = { lat: +C.lat, lon: +C.lon, utc_offset: +C.tz, timezone: tzn, at: atUTC || null,
      natal_lagna: pos("Ascendant").sign, natal_moon: pos("Moon").sign };
    const r = await fetch(`${API}/api/transit`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error();
    C._transit = await r.json();
  } catch { const sec = pane(); const l = sec && sec.querySelector(".loading"); if (l) l.textContent = "The transits could not be loaded. Please try again."; return; }
  const sec = pane(); if (sec) sec.innerHTML = paneTransit();
}
const GLYPH = { Sun: "☉", Moon: "☽", Mars: "♂", Mercury: "☿", Jupiter: "♃", Venus: "♀", Saturn: "♄" };
const SKT = { Sun: "Surya", Moon: "Chandra", Mars: "Mangala", Mercury: "Budha", Jupiter: "Guru", Venus: "Shukra", Saturn: "Shani" };
const nth = n => n + (n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th");
function horaStrip(H) {
  if (!H) return "";
  const hm = x => t12(x.slice(11, 16));
  const cell = (h, kind) => {
    const c = PCOL[h.lord], lbl = { prev: "Previous Hora", cur: "Current Hora", next: "Next Hora" }[kind];
    let extra = "";
    if (kind === "cur") {
      const pct = Math.max(0, Math.min(100, h.elapsed * 100)), left = Math.max(0, Math.round(h.minutes * (1 - h.elapsed)));
      extra = `<div class="hbar"><i style="width:${pct.toFixed(1)}%"></i></div><div class="hleft">${left} min left of ${h.minutes}</div>`;
    }
    return `<div class="hcell ${kind}"><div class="hlbl">${lbl}</div>
      <div class="hmain"><span class="hglyph" style="color:${c};border-color:${c}">${GLYPH[h.lord]}</span>
      <span><span class="hname">${h.lord}</span><span class="hskt">${SKT[h.lord]} Hora</span></span></div>
      <div class="htime">${hm(h.start)} – ${hm(h.end)}</div><div class="hpos">${nth(h.number)} hora of the ${h.part}</div>${extra}</div>`;
  };
  return `<div class="hora"><div class="hora-head"><span><b>${H.vara}</b> · ruled by ${H.vara_lord}</span><span>Sunrise ${hm(H.sunrise)} · Sunset ${hm(H.sunset)}</span></div>
    <div class="hora-row">${cell(H.previous, "prev")}${cell(H.current, "cur")}${cell(H.next, "next")}</div></div>`;
}
/* Transits over the birth chart (website Transits section, 23 Dec 2026): in North style the birth chart inside and the
   transits in the outer band with degrees, as in the app; South and East keep the natal grahas in small italics. */
function natalRing(bodies) {
  const L = si(pos("Ascendant").sign);
  if (STYLE === "north") {
    const tr = bodies.map(x => Object.assign({ tr: true }, x));
    return `${trRingSVG(chartSVG(L, rasiBodies(), "Transits on Natal", true), L, tr, "The birth chart with the transits in the outer ring")}
      <div class="cap">Birth chart inside · transits around it, with degrees</div>`;
  }
  return `${chartSVG(L, bodies, "Transit on Natal", true, null, C.positions.map(p => ({ b: p.body, sign: si(p.sign) })))}<div class="cap">Transits from the Natal Lagna · <i style="color:#111">natal grahas in small black italics</i></div>`;
}
function paneTransit() {
  if (APPUI && !window.GL_APP) {   // the website shows the app's Transit screen (16 Dec 2026); the app has it in its own tab
    const tzn = C.input && C.input.timezone && C.input.timezone !== "entered by hand" ? C.input.timezone : null;
    const place = { lat: +C.lat, lon: +C.lon, timezone: tzn, label: (C.input && C.input.place) || "Place of birth", utc_offset: +C.tz };
    setTimeout(() => { const el = document.getElementById("tx-root"); if (el) window.GL_TRANSIT_SCREEN(el, place); }, 0);
    return '<div id="tx-root"></div>';
  }
  const T = C._transit;
  if (!T) { loadTransit(); return `<div class="card"><h2>Current Transits</h2><p class="loading">Working out today's transits…</p></div>`; }
  const P = name => T.positions.find(p => p.body === name);
  const bodies = T.positions.filter(p => p.body !== "Ascendant").map(p => ({ b: p.body, sign: si(p.sign), deg: p.degree, retro: p.retrograde }));
  const place = (C.input && C.input.place) || "the place of birth";
  const dt = x => `${fmtDate(x.slice(0, 10))} · ${t12(x.slice(11, 16))}`;
  const flt = window._trFilter || "slow";
  let h = `<div class="card"><div class="chart-tools"><h2 style="margin:0">Current Transits</h2>
    <span class="ason" style="display:flex;gap:.5rem;align-items:center;flex-wrap:wrap"><label style="display:flex;gap:.5rem;align-items:center;margin:0">As on <input type="datetime-local" id="tr-at" value="${T.at_local}" style="width:auto"></label><button type="button" class="btn ghost" id="tr-now" style="padding:.35rem .9rem">Now</button></span></div>
    <p class="note" style="margin-top:-.3rem">Lagna for ${esc(place)} at ${dt(T.at_local)} (UTC${T.utc_offset >= 0 ? "+" : ""}${T.utc_offset}). Houses are also counted from the natal Lagna (${pos("Ascendant").sign}) and natal Moon (${pos("Moon").sign}).</p>
    ${APPUI ? "" : horaStrip(T.hora)}
    <div class="sw-centre">${APPUI ? `<span class="seg"><button type="button" data-trv="t" class="${(window._trView || "t") === "t" ? "on" : ""}">Transit</button><button type="button" data-trv="n" class="${window._trView === "n" ? "on" : ""}">Over Natal</button></span>` : ""}${styleSwitch("tr")}</div>
    <div class="grid2${APPUI ? " tr-one tr-" + (window._trView || "t") : ""}"><div class="chartbox">${chartSVG(si(T.lagna), bodies, "Transit")}<div class="cap">Transit Chart · Lagna ${T.lagna}</div></div>
    <div class="chartbox">${natalRing(bodies)}</div></div></div>`;
  h += `<div class="card" style="margin-top:1.1rem"><h2>Positions</h2>` + table(["Graha", "Sign", "Degree", "Nakshatra", "Pada", ">House", ">From natal Lagna", ">From natal Moon"],
    T.positions.map(p => `<tr><td><b${p.body !== "Ascendant" ? ` style="color:${PCOL[p.body]}"` : ""}>${p.body === "Ascendant" ? "Lagna" : p.body}</b>${p.retrograde ? '<span class="tag r">R</span>' : ""}</td>
      <td>${p.sign}</td><td>${p.degree}</td><td>${p.nakshatra}</td><td class="c">${p.pada}</td><td class="num">${p.house}</td>
      <td class="num">${p.house_from_natal_lagna ?? ""}</td><td class="num">${p.house_from_natal_moon ?? ""}</td></tr>`)) +
    `<p class="note">House: counted from the transit Lagna. From natal Lagna and Moon: the house the transiting graha occupies in the birth chart.</p></div>`;
  const opts = [["all", "All grahas"], ["slow", "Jupiter, Saturn, Rahu, Ketu"], ...["Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Rahu", "Ketu"].map(x => [x, x])];
  const ev = T.events.filter(e => flt === "all" || (flt === "slow" ? ["Jupiter", "Saturn", "Rahu", "Ketu"].includes(e.body) : e.body === flt));
  const what = e => e.type === "ingress" ? `Enters <b>${e.sign}</b>${e.retrograde ? ' <span class="muted small">retrograde</span>' : ""}`
    : `Turns ${e.type === "retrograde" ? "retrograde" : "direct"} <span class="muted small">at ${e.sign} ${e.degree}</span>`;
  h += `<div class="card" style="margin-top:1.1rem"><div class="chart-tools"><h2 style="margin:0">Coming Transits</h2>
    <select id="tr-filter" style="max-width:280px">${opts.map(([v, l]) => `<option value="${v}" ${v === flt ? "selected" : ""}>${l}</option>`).join("")}</select></div>
    <p class="note" style="margin-top:-.3rem">Sign changes and retrograde and direct stations over the next two years from ${fmtDate(T.at_local.slice(0, 10))}, in the time of ${esc(place)}. The Moon changes sign every two and a half days and is left out.</p>` +
    (APPUI ? `<div class="ev-list">${ev.map((e, i) => `<div class="ev${i >= 8 && !window._trAll ? " more" : ""}"><div class="dt">${dt(e.local)}</div><div class="tx"><b style="color:${PCOL[e.body]}">${e.body}</b> ${what(e)}</div><div class="hs muted small">${e.house_from_natal_lagna ? `House ${e.house_from_natal_lagna} from the natal Lagna · ${e.house_from_natal_moon} from the Moon` : ""}</div></div>`).join("")}</div>${ev.length > 8 && !window._trAll ? `<button type="button" class="more-link" data-trall>Show all ${ev.length} ›</button>` : ""}</div>` :
    table(["Date and Time", "Graha", "Event", ">From natal Lagna", ">From natal Moon"], ev.map(e =>
      `<tr${e.type !== "ingress" ? ' class="station"' : ""}><td>${dt(e.local)}</td><td><b style="color:${PCOL[e.body]}">${e.body}</b></td><td>${what(e)}</td>
      <td class="num">${e.house_from_natal_lagna ?? ""}</td><td class="num">${e.house_from_natal_moon ?? ""}</td></tr>`)) + `</div>`);
  return h;
}

/* ================================================================ the Transit screen (app tab, 16 Dec 2026; website Timing › Transits)
   The sky now (or at a chosen time) for a place, or over a birth chart. In the app the place is the Panchang tab's and
   the chart is chosen from Saved; on the website the place is the place of birth and the chart is the one open. */
const TX = { at: null, view: "t", filter: "slow", all: false, data: null, place: null, el: null, mode: "sky", natal: null };
/* "On My Natal Chart" (23 Dec 2026, from users): a saved chart inside, the transits in the outer band with degrees.
   The chart is chosen once from Saved (the user's own chart first) and remembered. */
const txSaved = () => { try { return JSON.parse(localStorage.getItem("gl-saved") || "[]"); } catch { return []; } };
const txNatalId = () => store.get("gl-tx-natal") || store.get("gl-me") || null;
async function txNatalLoad(id) {
  const r0 = txSaved().find(x => x.id === id); if (!r0) { TX.mode = "sky"; txDraw(); return; }
  if (TX.natal && TX.natal.id === id && TX.natal.chart) { txDraw(); return; }   // a failed opening is tried again
  TX.natal = { id, name: r0.name || "My Chart", chart: null }; txDraw();
  const body = { name: r0.name || "", date: r0.date, time: r0.time, lat: +r0.lat, lon: +r0.lon, timezone: r0.timezone || null,
    utc_offset: r0.utc_offset == null ? null : +r0.utc_offset, place: r0.place || "" };
  try {
    const r = await fetch(`${API}/api/chart`, { method: "POST", headers: POST_HEADERS, body: JSON.stringify(body) });
    if (!r.ok) throw new Error();
    const c = await r.json(); if (TX.natal && TX.natal.id === id) { TX.natal.chart = c; txDraw(); }
  } catch { if (TX.natal && TX.natal.id === id) { TX.natal.error = true; txDraw(); } }
}
function txPick() {   // the same sheet as Your Day on the Panchang: choose a saved chart
  const all = txSaved(); let pick = txNatalId() || (all[0] && all[0].id) || null;
  const HI = !!(window.GL_I18N && window.GL_I18N.lang === "hi"), Lx = (e, h) => HI ? h : e;
  const sh = document.createElement("div"); sh.className = "yd-shade";
  const nice = d => { const [y, m, dd] = String(d).split("-"); return `${+dd} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][+m - 1]} ${y}`; };
  const list = all.slice(0, 60).map(x => `<button type="button" class="yd-pick${x.id === pick ? " on" : ""}" data-txp="${esc(x.id)}">
      <span class="yd-av">${esc((x.name || "?").trim().charAt(0).toUpperCase())}</span><span><b>${esc(x.name || Lx("Unnamed chart", "बिना नाम की कुंडली"))}</b>
      <small>${nice(x.date)} · ${esc(String(x.place || "").split(",")[0])}${x.lagna ? ` · Lagna ${esc(x.lagna)} · Moon ${esc(x.moon)}` : ""}</small></span><i>✓</i></button>`).join("");
  sh.innerHTML = `<div class="yd-sheet" role="dialog" aria-modal="true"><div class="yd-grab"></div>
    <div class="yd-k">On My Natal Chart</div><h3 class="yd-h">Whose chart?</h3>
    <p class="yd-p">Choose a saved chart. The birth chart stays inside, and today's transits sit around it with their degrees.</p>
    ${all.length ? `<div class="yd-list">${list}</div><button type="button" class="btn yd-ok" data-txp-ok>Show the Transits</button>`
      : `<p class="yd-p"><b>Cast a chart first; it is kept in Saved, and you can choose it here.</b></p><button type="button" class="btn yd-ok" data-txp-cast>Cast a Chart</button>`}
    <button type="button" class="yd-not" data-txp-no>Not now</button></div>`;
  document.body.appendChild(sh);
  sh.addEventListener("click", e => {
    if (e.target === sh || e.target.closest("[data-txp-no]")) { sh.remove(); if (!TX.natal) { TX.mode = "sky"; txDraw(); } return; }
    const p = e.target.closest("[data-txp]"); if (p) { pick = p.dataset.txp; sh.querySelectorAll(".yd-pick").forEach(b => b.classList.toggle("on", b === p)); return; }
    if (e.target.closest("[data-txp-cast]")) { sh.remove(); TX.mode = "sky"; const t = document.querySelector('.appnav button[data-scr="chart"]'); if (t) t.click(); txDraw(); return; }
    if (e.target.closest("[data-txp-ok]") && pick) { sh.remove(); store.set("gl-tx-natal", pick); TX.mode = "natal"; txNatalLoad(pick); }
  });
}
async function txLoad() {
  const el = TX.el, pl = TX.place; if (!el || !pl) return;
  const body = { lat: +pl.lat, lon: +pl.lon, timezone: pl.timezone || null, at: TX.at };
  if (C) { body.natal_lagna = pos("Ascendant").sign; body.natal_moon = pos("Moon").sign; }
  try {
    const r = await fetch(`${API}/api/transit`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error();
    TX.data = await r.json(); TX.forChart = C ? C.birth_local + C.lat : "";
  } catch { el.innerHTML = '<div class="card"><h2>Transits</h2><p class="muted">The transits could not be loaded. Please check the connection and try again.</p></div>'; return; }
  txDraw();
}
function txDraw() {
  const el = TX.el, T = TX.data; if (!el || !T) return;
  const town = String(TX.place.label || "").split(",")[0];
  const bodies = T.positions.filter(p => p.body !== "Ascendant").map(p => ({ b: p.body, sign: si(p.sign), deg: p.degree, retro: p.retrograde }));
  // "Transit Chart": the sky for the place. "On My Natal Chart": a birth chart inside, the transits around it.
  const WEB = !window.GL_APP;
  if (WEB && TX.mode === "natal") { if (C) TX.natal = { id: "__open", name: C.name || "This chart", chart: C }; else TX.mode = "sky"; }
  const N = TX.mode === "natal" && TX.natal ? TX.natal : null;
  const HI = !!(window.GL_I18N && window.GL_I18N.lang === "hi"), Lx = (e, h) => HI ? h : e;
  let chart;
  if (N && !N.chart) chart = `<p class="loading">${N.error ? "That chart could not be opened. Please try again." : Lx(`Opening the chart of ${esc(N.name)}…`, `${esc(N.name)} की कुंडली खुल रही है…`)}</p>`;
  else if (N) {
    const L = si(N.chart.positions.find(p => p.body === "Ascendant").sign), tr = bodies.map(x => Object.assign({ tr: true }, x));
    // the website's South and East charts keep the birth grahas alone inside, as before (16 Dec 2026)
    const natB = WEB && STYLE !== "north" ? N.chart.positions.filter(p => p.body !== "Ascendant").map(p => ({ b: p.body, sign: si(p.sign), deg: p.degree, retro: p.retrograde })) : rasiBodies(N.chart);
    const inner = chartSVG(L, natB, WEB && STYLE !== "north" ? "Transit on Natal" : "Transits on Natal", true, null, STYLE === "north" ? null : tr);
    chart = `${STYLE === "north" ? trRingSVG(inner, L, tr, `The chart of ${esc(N.name)} with the transits in the outer ring`) : inner}
      ${WEB ? `<div class="cap">The chart of ${esc(N.name)} · <span style="color:#c8641a">${STYLE === "north" ? "transits around it, with degrees" : "transits in saffron, marked T"}</span></div>` : `<div class="trkey"><b>${Lx("T", "गो")}</b> ${Lx("Transits as on", "गोचर")} ${fmtDate(T.at_local.slice(0, 10))}, ${t12(T.at_local.slice(11, 16))}</div>
      <div class="cap">${Lx(`Birth chart of ${esc(N.name)} inside · transits ${STYLE === "north" ? "around it" : "in saffron"}, with degrees`,
        `भीतर ${esc(N.name)} की जन्म कुंडली · ${STYLE === "north" ? "चारों ओर" : "केसरिया में"} अंशों सहित गोचर`)}</div>`}`;
  } else chart = `${chartSVG(si(T.lagna), bodies, "Transit")}<div class="cap">Transit Chart · ${esc(town)}</div>`;
  const modeSw = WEB && !C ? "" : `<div class="tx-mode"><span class="seg"><button type="button" data-tx="sky" class="${N ? "" : "on"}">${WEB ? "Transit" : "Transit Chart"}</button><button type="button" data-tx="natal" class="${N ? "on" : ""}">${WEB ? "Over My Chart" : "On My Natal Chart"}</button></span></div>`;
  const who = N && !WEB ? `<button type="button" class="yd-who" data-tx="who">${esc(N.name)} ▾</button>` : "";
  const dt = x => `${fmtDate(x.slice(0, 10))} · ${t12(x.slice(11, 16))}`;
  const heads = ["Graha", "Sign", "Degree", "Nakshatra"];
  const rows = T.positions.map(p => `<tr><td><b${p.body !== "Ascendant" ? ` style="color:${PCOL[p.body]}"` : ""}>${p.body === "Ascendant" ? "Lagna" : p.body}</b>${p.retrograde ? '<span class="tag r">R</span>' : ""}</td>
    <td>${p.sign}</td><td>${p.degree}</td><td>${p.nakshatra}</td></tr>`);
  const opts = [["all", "All grahas"], ["slow", "Jupiter, Saturn, Rahu, Ketu"], ...["Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Rahu", "Ketu"].map(x => [x, x])];
  const ev = T.events.filter(e => TX.filter === "all" || (TX.filter === "slow" ? ["Jupiter", "Saturn", "Rahu", "Ketu"].includes(e.body) : e.body === TX.filter));
  const what = e => e.type === "ingress" ? `Enters <b>${e.sign}</b>${e.retrograde ? ' <span class="muted small">retrograde</span>' : ""}`
    : `Turns ${e.type === "retrograde" ? "retrograde" : "direct"} <span class="muted small">at ${e.sign} ${e.degree}</span>`;
  el.innerHTML = `<div class="card tx-card"><div class="tx-top"><div><div class="tx-k">${TX.at ? "Transits" : "Transits Now"}</div><h2>${dt(T.at_local)}</h2>
      <div class="muted small">${esc(town)} · Lagna ${T.lagna}</div></div><button type="button" class="btn ghost tx-btn" data-tx="change">Change</button></div>
    <div class="tx-change"${TX.open ? "" : " hidden"}><label>Date and time <input type="datetime-local" id="tx-at" value="${T.at_local.slice(0, 16)}"></label>
      <button type="button" class="btn ghost tx-btn" data-tx="now">Now</button><p class="muted small">${WEB ? "The place is the place of birth." : "The place is the one chosen on the Panchang tab."}</p></div>
    ${WEB ? "" : modeSw}<div class="tx-sw">${WEB ? modeSw.replace(/^<div class="tx-mode">|<\/div>$/g, "") : who}${styleSwitch("tx")}</div>
    <div class="chartbox">${chart}</div></div>
    <div class="card" style="margin-top:1rem"><h2>Positions</h2>${table(heads, rows)}</div>
    <div class="card" style="margin-top:1rem"><div class="chart-tools"><h2 style="margin:0">Coming Transits</h2>
      <select id="tx-filter">${opts.map(([v, l]) => `<option value="${v}"${v === TX.filter ? " selected" : ""}>${l}</option>`).join("")}</select></div>
      <p class="note" style="margin-top:-.3rem">Sign changes and retrograde and direct stations over the next two years, in the time of ${esc(town)}. The Moon is left out.</p>
      <div class="ev-list">${ev.map((e, i) => `<div class="ev${i >= 8 && !TX.all ? " more" : ""}"><div class="dt">${dt(e.local)}</div><div class="tx"><b style="color:${PCOL[e.body]}">${e.body}</b> ${what(e)}</div></div>`).join("")}</div>
      ${ev.length > 8 && !TX.all ? `<button type="button" class="more-link" data-tx="all">Show all ${ev.length} ›</button>` : ""}</div>`;
}
window.GL_TRANSIT_SCREEN = (el, place) => {
  const changed = !TX.place || TX.place.lat !== place.lat || TX.place.lon !== place.lon;
  TX.el = el; TX.place = place;
  const forChart = C ? C.birth_local + C.lat : "";
  if (!TX.data || changed || TX.forChart !== forChart || !TX.at) { if (!TX.data) el.innerHTML = '<div class="card"><h2>Transits</h2><p class="loading">Working out the transits…</p></div>'; txLoad(); }
  else txDraw();
};
if (APPUI) {
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-tx]"); if (!b || !TX.el || !TX.el.contains(b)) return;
    const k = b.dataset.tx;
    if (k === "change") { TX.open = !TX.open; txDraw(); }
    else if (k === "now") { TX.at = null; TX.open = false; txLoad(); }
    else if (k === "all") { TX.all = true; txDraw(); }
    else if (k === "sky") { TX.mode = "sky"; txDraw(); }
    else if (k === "natal" && !window.GL_APP) { TX.mode = "natal"; txDraw(); }
    else if (k === "natal") { const id = store.get("gl-tx-natal"); if (id && txSaved().some(x => x.id === id)) { TX.mode = "natal"; txNatalLoad(id); } else txPick(); }
    else if (k === "who") txPick();
  });
  document.addEventListener("change", e => {
    if (!TX.el || !TX.el.contains(e.target)) return;
    if (e.target.id === "tx-filter") { TX.filter = e.target.value; TX.all = false; txDraw(); }
    if (e.target.id === "tx-at" && e.target.value) {
      const tz = TX.place.timezone || "UTC", v = e.target.value;
      // the chosen wall-clock time in the place's time zone, as UTC
      const guess = new Date(v + ":00Z"), off = (new Date(guess.toLocaleString("en-US", { timeZone: tz })) - new Date(guess.toLocaleString("en-US", { timeZone: "UTC" }))) / 60000;
      TX.at = new Date(guess.getTime() - off * 60000).toISOString(); txLoad();
    }
  });
}

/* ================================================================ Pancha Pakshi */
/* Redesigned for phones (Arcchit, 15 Dec 2026): birth bird card, a Right Now card, Day and Night switch, and the five yamas as cards that open to their sub-periods */
const PP_COL = { Ruling: "#2E6B47", Eating: "#4F7A2A", Walking: "#8A6A33", Sleeping: "#6B6B6B", Dying: "#9A3A2C" };
const PP_BG = { Ruling: "#dcebe1", Eating: "#e5eed6", Walking: "#f1e7d3", Sleeping: "#e9e9e6", Dying: "#f3dcd6" };
const PP_HERO = { Ruling: "#8fd3a8", Eating: "#b9d98a", Walking: "#e3c48a", Sleeping: "#c9c9c9", Dying: "#ee9c8c" };
const PP_STR = { Ruling: 5, Eating: 4, Walking: 3, Sleeping: 2, Dying: 1 };
const PP_REL = { Self: "self", Friend: "fr", Enemy: "en" };
const PP_BIRD = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 40c6 1 12-1 16-6 3-4 5-10 11-13 5-2 10-1 13 2l6-1-4 5c1 9-5 17-14 20-7 2-15 1-21-2l-8 4 3-6c-1-1-2-2-2-3z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><circle cx="45" cy="24" r="1.8" fill="currentColor"/><path d="M24 42c5 0 10-2 13-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const ppT = x => t12(x.slice(11, 16));
const ppPill = a => `<span class="pp-pill" style="color:${PP_COL[a]};background:${PP_BG[a]}">${a}</span>`;
function ppHalf(H, cur, open) {
  const yamas = H.yamas.map((y, n) => {
    const here = cur && y.subs.some(s => s.start === cur.from);
    const strip = y.subs.map(s => `<i class="${here && s.start === cur.from ? "on" : ""}" style="background:${PP_COL[s.activity]}"></i>`).join("");
    const rows = y.subs.map(s => `<div class="pp-sr${here && s.start === cur.from ? " pp-now" : ""}"><span class="pp-tm">${ppT(s.start)}</span>
      <span class="pp-bd">${s.bird} <em class="pp-rel ${PP_REL[s.relation] || ""}">${s.relation}</em></span>${ppPill(s.activity)}</div>`).join("");
    return `<details class="pp-yama${here ? " cur" : ""}"${here && open ? " open" : ""}><summary><span class="pp-yn">${n + 1}</span>
      <span class="pp-ym"><b style="color:${PP_COL[y.activity]}">${y.activity}</b><span class="muted small">${ppT(y.start)} – ${ppT(y.end)}</span></span>
      <span class="pp-strip">${strip}</span>${here ? `<span class="pp-tag">${open === "birth" ? "Birth" : "Now"}</span>` : ""}</summary><div class="pp-subs">${rows}</div></details>`;
  }).join("");
  return `<div class="pp-rb"><span><span>Ruling bird</span> <b>${H.ruling_bird}</b></span><span><span>Dying bird</span> <b>${H.dying_bird}</b></span>
    <span class="muted small pp-span">${ppT(H.yamas[0].start)} – ${ppT(H.yamas[H.yamas.length - 1].end)}</span></div>${yamas}`;
}
function ppTables(T, key) {
  const R = T.running, birth = key === "birth";
  const subs = [T.day, T.night].flatMap(H => H.yamas.flatMap(y => y.subs));
  const i = R ? subs.findIndex(s => s.start === R.from) : -1, nx = i >= 0 ? subs[i + 1] : null;
  const half = R && T.night.yamas.some(y => y.subs.some(s => s.start === R.from)) ? "night" : "day";
  const id = "ppdn-" + key;
  if (window._it[id] === undefined) window._it[id] = half;
  let hero = "";
  if (R) {
    const a = +new Date(R.from), b = +new Date(R.to), m = +new Date(T.moment || R.from);
    const pct = Math.max(0, Math.min(100, Math.round(100 * (m - a) / Math.max(1, b - a))));
    const dots = [0, 1, 2, 3, 4].map(k => `<i class="${k < PP_STR[R.activity] ? "on" : ""}"></i>`).join("");
    hero = `<div class="pp-hero"><div class="pp-lbl g"><span>${birth ? "At Birth" : C._ppPicked ? "At the moment chosen" : "Right Now"}</span> · <span>${T.bird}</span></div>
      <div class="pp-hrow"><div><div class="pp-act" style="color:${PP_HERO[R.activity]}">${R.activity}</div>
      <div class="pp-sub"><span>Sub-period</span>: <span>${R.sub_bird}</span> · <span>${R.sub_activity}</span></div></div>
      <div class="pp-str"><div class="pp-dots">${dots}</div><span>Strength</span></div></div>
      <div class="pp-tr">${ppT(R.from)} – ${ppT(R.to)}</div>${birth ? "" : `<div class="pp-bar"><i style="width:${pct}%"></i></div>`}
      ${nx ? `<div class="pp-nx"><span>Next</span> <span>${ppT(nx.start)}</span>: <span>${nx.bird}</span> · <span>${nx.activity}</span></div>` : ""}</div>`;
  }
  const legend = `<div class="pp-legend">${Object.keys(PP_COL).map(a => `<span><i style="background:${PP_COL[a]}"></i>${a}</span>`).join("")}</div>`;
  return `<p class="note" style="margin-top:0">${T.weekday} · ${T.paksha} Paksha · Sunrise ${ppT(T.sunrise)} · Sunset ${ppT(T.sunset)} · Next sunrise ${ppT(T.next_sunrise)}</p>` +
    hero + legend + `<div class="pp-dn">${itabs(id, [["day", "Day", ppHalf(T.day, half === "day" && R, birth ? "birth" : "now")], ["night", "Night", ppHalf(T.night, half === "night" && R, birth ? "birth" : "now")]])}</div>`;
}
async function loadPakshi(atLocal, show) {
  const pane = () => document.querySelector('.pane[data-pane="pakshi"]');
  try {
    const tzn = C.input && C.input.timezone && C.input.timezone !== "entered by hand" ? C.input.timezone : null;
    const q = new URLSearchParams({ bird: C.pancha_pakshi.bird, lat: +C.lat, lon: +C.lon, ...(tzn ? { timezone: tzn } : { utc_offset: +C.tz }), ...(atLocal ? { at: atLocal } : {}) });
    const r = await fetch(`${API}/api/pakshi?${q}`);
    if (!r.ok) throw new Error();
    C._pp = await r.json(); C._ppPicked = !!atLocal;
  } catch { const sec = pane(); const l = sec && sec.querySelector(".pp-loading"); if (l) l.textContent = "The table could not be loaded. Please try again."; return; }
  if (show) window._it.pp = "now";
  delete window._it["ppdn-now"];
  const sec = pane(); if (sec) sec.innerHTML = panePakshi();
}
function panePakshi() {
  const P = C.pancha_pakshi;
  if (!P) return `<div class="card"><h2>Pancha Pakshi</h2><p>This chart came from an older version of the calculator. Please cast it again.</p></div>`;
  const nak = Object.keys(NAK_AB)[P.nakshatra - 1];
  const G = C._pp;
  const goc = `<div class="chart-tools" style="margin-bottom:.4rem"><span></span><span class="ason" style="display:flex;gap:.5rem;align-items:center;flex-wrap:wrap"><label style="display:flex;gap:.5rem;align-items:center;margin:0">As on <input type="datetime-local" id="pp-at" value="${G ? G.moment.slice(0, 16) : ""}" style="width:auto"></label><button type="button" class="btn ghost" id="pp-now" style="padding:.35rem .9rem">Now</button></span></div>` +
    (G ? ppTables(G, "now") + `<p class="note">Times in the local time of the place of birth. The paksha is taken at the moment chosen.</p>` : `<p class="pp-loading loading">Working out the table…</p>`);
  if (!G) setTimeout(() => { if (!C._pp) loadPakshi(); }, 0);
  const chips = (l, cls) => l.map(b => `<span class="pp-chip ${cls}">${b}</span>`).join("");
  return `<div class="card pp-birdc"><h2 style="margin:0 0 .9rem">Pancha Pakshi</h2><div class="pp-bh"><div class="pp-medal">${PP_BIRD}</div><div><div class="pp-lbl">Your Birth Bird</div><div class="pp-name">${P.bird}</div></div></div>
    <div class="pp-facts"><div><span>Moon's nakshatra at birth</span><b>${nak}</b></div><div><span>Paksha at birth</span><b>${P.paksha} Paksha</b></div></div>
    <div class="pp-fe"><span class="pp-lbl">Friends</span>${chips(P.friends, "fr")}</div><div class="pp-fe"><span class="pp-lbl">Enemies</span>${chips(P.enemies, "en")}</div></div>
    <div class="card itcard pp-card" style="margin-top:1.1rem">${itabs("pp", [["birth", "Day of Birth", ppTables({ ...P.birth_day, bird: P.bird }, "birth")], ["now", "Gochara", goc]])}
    <p class="note">Each day (sunrise to sunset) and night (sunset to next sunrise) has five yamas. In each, the bird has a main activity, and the yama is split into five sub-periods. Tap a yama to see them. Ruling is strongest, then Eating, Walking, Sleeping and Dying.</p></div>`;
}

/* ================================================================ render */
const PANES = { overview: paneOverview, vargas: paneVargas, dashas: paneDashas, transit: paneTransit, pakshi: panePakshi, nadi: paneNadi, varsha: paneVarsha,
  strength: paneStrength, ashtaka: paneAshtaka, jaimini: paneJaimini, kp: paneKP };
const currentTab = () => ($("#tabs button.on") || {}).dataset?.p || "overview";
function renderAll(tab) {
  const title = k => (($(`#tabs button[data-p="${k}"]`) || {}).textContent || "");
  $("#panes").innerHTML = Object.keys(PANES).map(k => `<section class="pane ${k === tab ? "on" : ""}" data-pane="${k}"><h2 class="pane-title print-only">${esc(title(k))}</h2>${PANES[k]()}</section>`).join("");
  $("#tabs").querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.p === tab));
  const sel = $("#vsel"); if (sel) { sel.value = window._varga || "D9"; drawVarga(sel.value); sel.onchange = () => { window._varga = sel.value; drawVarga(sel.value); }; }
  applySub();
  requestAnimationFrame(fitOv);
  if (APPUI) requestAnimationFrame(markWide);
}
/* app: a wide table fades at the right edge while there is more to see */
function markWide() { document.querySelectorAll(".tbl-wrap").forEach(w => w.classList.toggle("more-r", w.scrollLeft + w.clientWidth < w.scrollWidth - 4)); }
if (APPUI) { document.addEventListener("scroll", e => { if (e.target.classList && e.target.classList.contains("tbl-wrap")) markWide(); }, true);
  document.addEventListener("click", () => requestAnimationFrame(markWide)); }
/* Overview on wide screens: size the four small charts so the bottom of the lower pair lines up with the bottom of the Rasi chart */
function fitOv() {
  const L = $(".ovlay"); if (!L) return;
  const m = L.querySelector(".ov-main svg"), ss = [...L.querySelectorAll(".ov-s svg")];
  ss.forEach(x => { x.style.width = ""; });
  // the app on iPad lays the four charts in a row under the Rasi chart (17 Dec 2026), so nothing to line up there
  if (window.GL_APP || window.innerWidth <= 860 || !L.offsetParent || ss.length < 4) return;
  for (let i = 0; i < 4; i++) {
    const d = m.getBoundingClientRect().bottom - ss[3].getBoundingClientRect().bottom;
    if (Math.abs(d) < 0.5) break;
    const w = ss[0].getBoundingClientRect().width + d / 2;
    ss.forEach(x => { x.style.width = `${w}px`; });
  }
}
let _fitT = null;
window.addEventListener("resize", () => { clearTimeout(_fitT); _fitT = setTimeout(() => { fitOv(); fitVarga(); }, 80); });
window.addEventListener("beforeprint", () => document.querySelectorAll(".ov-s svg, #vchart svg").forEach(x => { x.style.width = ""; x.style.maxWidth = ""; x.style.marginTop = ""; }));
window.addEventListener("afterprint", () => { fitOv(); fitVarga(); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitOv);
document.addEventListener("change", e => {
  if (e.target.matches && e.target.matches("[data-style-sel]")) { STYLE = e.target.value; store.set("gl-style", STYLE); if (C) renderAll(currentTab()); if (TX.data) txDraw(); return; }
  if (e.target.id === "tr-filter") { window._trFilter = e.target.value; const sec = document.querySelector('.pane[data-pane="transit"]'); if (sec) sec.innerHTML = paneTransit(); return; }
  if (e.target.id === "tr-at" && e.target.value && C._transit) {
    const off = C._transit.utc_offset, [d, t] = e.target.value.split("T"), [y, mo, da] = d.split("-").map(Number), [hh, mi] = t.split(":").map(Number);
    const utc = new Date(Date.UTC(y, mo - 1, da, hh, mi) - off * 3600e3).toISOString();
    loadTransit(utc); return;
  }
  if (e.target.id === "asp-at" && e.target.value && C._aspT && !C._aspT.error) {
    const off = C._aspT.utc_offset, [d, t] = e.target.value.split("T"), [y, mo, da] = d.split("-").map(Number), [hh, mi] = t.split(":").map(Number);
    loadAspTransit(new Date(Date.UTC(y, mo - 1, da, hh, mi) - off * 3600e3).toISOString()); return;
  }
  if (e.target.id === "pp-at" && e.target.value && C && C.pancha_pakshi) { loadPakshi(e.target.value + ":00", true); return; }
  if (e.target.id === "varsha-sel") { window._varshaYear = +e.target.value; const sec = document.querySelector('.pane[data-pane="varsha"]'); if (sec) sec.innerHTML = paneVarsha(); return; }
  if (e.target.id !== "nadi-date" || !e.target.value) return;
  window._nadiDate = e.target.value;
  const sec = document.querySelector('.pane[data-pane="nadi"]'); if (sec) sec.innerHTML = paneNadi();
});
/* ================================================================ app: five grouped tabs with a sub-row (Arcchit, 16 Dec 2026) */
const GROUPS = [
  ["chart", "Chart", [["overview", "chart", "Rashi Chart"], ["vargas", "", "Divisional Charts"], ["overview", "pos", "Planetary Positions"],
    ["overview", "pan", "Birth Panchang"], ["pakshi", "", "Pancha Pakshi"], ["overview", "nt", "Nava Tara"], ["overview", "cal", "Hindu Calendar"], ["overview", "ava", "Avakhada Chakra"]]],
  // the app has its own Transit tab (16 Dec 2026); the website keeps Transits here
  ["timing", "Timing", [["dashas", "", "Dashas"], ...(window.GL_APP ? [] : [["transit", "", "Transits"]]), ["nadi", "", "Nadi Progression"], ["varsha", "", "Varshaphala"]]],
  ["strength", "Strength", [["strength", "sb", "Shadbala"], ["strength", "bb", "Bhava Bala"], ["strength", "vb", "Vimshopaka"], ["ashtaka", "", "Ashtakavarga"]]],
  // Jaimini sub-tabs (Arcchit, 18 Dec 2026)
  ["jaimini", "Jaimini", [["jaimini", "jk", "Karakas"], ["jaimini", "jm", "Karakamsha"], ["jaimini", "jy", "Raja Yogas"], ["jaimini", "ja", "Argala"],
    ["jaimini", "jd", "Chara Dasha"], ["jaimini", "jp", "Arudhas"]]],
  ["kp", "KP", [["kp", "ch", "Charts"], ["kp", "rp", "Ruling Planets"], ["kp", "pl", "Planets"], ["kp", "cu", "Cusps"], ["kp", "sig", "Significators"], ["kp", "asp", "Aspects"]]]];
const GSUB = {};   // the sub-tab last open in each group
let GCUR = ["chart", 0];
function applySub() {
  if (!APPUI) return;
  const [g, i] = GCUR, [pane, sub] = GROUPS.find(x => x[0] === g)[2][i];
  $("#panes").dataset.sub = sub || "";
  if (pane === "overview" && sub !== "chart") {
    const box = document.querySelector('.pane[data-pane="overview"] .itabs[data-it="ov"]');
    if (box) { window._it.ov = sub;
      box.querySelectorAll(":scope > .it-bar [data-itk]").forEach(b => b.classList.toggle("on", b.dataset.itk === sub));
      box.querySelectorAll(":scope > .it-p").forEach(x => x.classList.toggle("on", x.dataset.itp === sub)); }
  }
  if (pane === "kp") {
    const want = { pl: "pl", cu: "cu", sig: "sh", asp: "wa" }[sub];
    const box = document.querySelector('.pane[data-pane="kp"] .itabs[data-it="kp"]');
    if (box && want && !(sub === "sig" && ["sh", "sp"].includes(window._it.kp))) {
      window._it.kp = want;
      box.querySelectorAll(":scope > .it-bar [data-itk]").forEach(b => { b.classList.toggle("on", b.dataset.itk === want); b.setAttribute("aria-selected", b.dataset.itk === want); });
      box.querySelectorAll(":scope > .it-p").forEach(x => x.classList.toggle("on", x.dataset.itp === want));
    }
  }
}
function drawGnav() {
  const nav = $("#gnav"); if (!nav) return;
  const [g, i] = GCUR, subs = GROUPS.find(x => x[0] === g)[2];
  nav.innerHTML = `<div class="g-row" role="tablist">${GROUPS.map(([k, l]) => `<button type="button" role="tab" data-g="${k}" class="${k === g ? "on" : ""}" aria-selected="${k === g}">${l}</button>`).join("")}</div>` +
    (subs.length > 1 ? `<div class="g-sub" role="tablist">${subs.map(([, , l], n) => `<button type="button" data-gs="${n}" class="${n === i ? "on" : ""}">${l}</button>`).join("")}</div>` : "");
  const on = nav.querySelector(".g-sub .on"); if (on) on.parentNode.scrollLeft = on.offsetLeft - 16;
}
function goGroup(g, i) {
  GCUR = [g, i]; GSUB[g] = i;
  const pane = GROUPS.find(x => x[0] === g)[2][i][0];
  $("#tabs").querySelectorAll("button").forEach(x => x.classList.toggle("on", x.dataset.p === pane));
  document.querySelectorAll(".pane").forEach(p => p.classList.toggle("on", p.dataset.pane === pane));
  document.body.classList.toggle("ov-on", pane === "overview");
  drawGnav(); applySub();
  if (pane === "overview") requestAnimationFrame(fitOv);
  if (pane === "vargas") requestAnimationFrame(fitVarga);
  const top = $("#panes").getBoundingClientRect().top, nav = $("#gnav");
  if (top < 0) window.scrollTo({ top: window.scrollY + top - (nav ? nav.offsetHeight : 0) - 8 });
}
if (APPUI) {
  $("#tabs").insertAdjacentHTML("afterend", '<nav class="gnav" id="gnav"></nav>');
  $("#gnav").addEventListener("click", e => {
    const gb = e.target.closest("[data-g]"); if (gb) { goGroup(gb.dataset.g, GSUB[gb.dataset.g] || 0); return; }
    const sb = e.target.closest("[data-gs]"); if (sb) goGroup(GCUR[0], +sb.dataset.gs);
  });
  // swipe the divisional chart to step through the vargas
  let sx = null, sy = 0;
  document.addEventListener("touchstart", e => { sx = e.target.closest("#vchart") ? e.touches[0].clientX : null; sy = e.touches[0].clientY; }, { passive: true });
  document.addEventListener("touchend", e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) < 50 || Math.abs(dy) > Math.abs(dx)) return;
    const sel = $("#vsel"); if (!sel) return;
    const n = Math.max(0, Math.min(sel.options.length - 1, sel.selectedIndex + (dx < 0 ? 1 : -1)));
    if (n === sel.selectedIndex) return;
    sel.selectedIndex = n; window._varga = sel.value; drawVarga(sel.value);
  }, { passive: true });
}
const tabsEl = $("#tabs");
function tabFade() {
  tabsEl.classList.toggle("fl", tabsEl.scrollLeft > 4);
  tabsEl.classList.toggle("fr", tabsEl.scrollLeft + tabsEl.clientWidth < tabsEl.scrollWidth - 4);
}
tabsEl.addEventListener("scroll", tabFade, { passive: true });
window.addEventListener("resize", tabFade);
tabsEl.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.p === "overview") requestAnimationFrame(fitOv);
  if (b.dataset.p === "vargas") requestAnimationFrame(fitVarga);
  tabsEl.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
  document.querySelectorAll(".pane").forEach(p => p.classList.toggle("on", p.dataset.pane === b.dataset.p));
  // keep the chosen tab in view, and start the new pane from its top
  tabsEl.scrollTo({ left: b.offsetLeft - (tabsEl.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
  const top = $("#panes").getBoundingClientRect().top;
  if (top < 0) window.scrollTo({ top: window.scrollY + top - tabsEl.offsetHeight - 8 });
});
function show(c) {
  C = c; window._ovOpen = ""; window._it = {}; window._varshaYear = undefined; window._trFilter = undefined;
  $("#r-name").textContent = c.name;
  const [d, t] = c.birth_local.split(" ");
  const off = c.tz >= 0 ? `+${c.tz}` : `${c.tz}`;
  $("#r-meta").innerHTML = `${fmtDate(d)} · ${esc(t12(t))} (UTC${off}) · ${esc(c.input?.place || "")} · ${(+c.lat).toFixed(4)}°, ${(+c.lon).toFixed(4)}°`;
  $("#result").hidden = false;
  document.body.classList.add("chart-on");   // the form is put away until "Cast a New Chart"
  if (APPUI) { GCUR = ["chart", 0]; Object.keys(GSUB).forEach(k => delete GSUB[k]); window._nadiAll = false; window._trAll = false; drawGnav(); document.body.classList.add("ov-on");
    $("#r-meta").textContent = `${fmtDate(d)} · ${t12(t)} · ${c.input?.place || ""}`; }
  const ov = window._openVarga && c.varga_charts && c.varga_charts[window._openVarga] ? window._openVarga : null;
  if (ov) window._varga = ov;
  renderAll(ov ? "vargas" : "overview");
  if (window.GL_ON_CHART) window.GL_ON_CHART(c);   // phone app: keep it in the saved charts
  tabsEl.scrollLeft = 0; tabFade();
  $("#result").scrollIntoView({ behavior: "smooth", block: "start" });
}

/* a chart opened from the phone hand-off: #c=<details>. Fill the form, cast, then drop the details from the address bar */
(function () {
  const m = location.hash.match(/^#c=([^&]+)(?:&v=(\d{1,3}))?$/); if (!m) return;
  if (m[2]) window._openVarga = "D" + m[2];
  let b; try { b = JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(m[1]))))); } catch { return; }
  history.replaceState(null, "", location.pathname + location.search);
  document.body.classList.add("handoff-view");   // a chart opened from grihalok.com: show the chart only, not the form
  $("#f-name").value = b.name || ""; $("#f-date").value = b.date || ""; $("#f-time").value = b.time || "";
  fPlace.value = b.place || ""; $("#f-lat").value = b.lat ?? ""; $("#f-lon").value = b.lon ?? "";
  $("#f-off").value = b.utc_offset ?? "";
  if (b.timezone) {
    place = { label: b.place, lat: +b.lat, lon: +b.lon, timezone: b.timezone };
    $("#placeinfo").textContent = `${(+b.lat).toFixed(4)}°, ${(+b.lon).toFixed(4)}° · ${b.timezone}`;
  }
  $("#birth").requestSubmit();
})();
/* branded PDF report, made on the server from the same birth details (nothing is stored) */
$("#dl-pdf").addEventListener("click", async () => {
  if (!C) return;
  const btn = $("#dl-pdf"), label = btn.textContent;
  const [date, time] = C.birth_local.split(" ");
  const body = { name: C.name === "Chart" ? "" : C.name, date, time, lat: +C.lat, lon: +C.lon,
    utc_offset: +C.tz, place: (C.input && C.input.place) || "", lang: (window.GL_I18N && window.GL_I18N.lang) || "en" };
  btn.disabled = true; btn.textContent = "Preparing the PDF…";
  try {
    const r = await fetch(`${API}/api/report`, { method: "POST", headers: POST_HEADERS, body: JSON.stringify(body) });
    if (!r.ok) throw new Error();
    const blob = await r.blob(), fname = `Griha Lok - ${(body.name || "Birth Chart").replace(/[^\w\s-]/g, "").trim() || "Birth Chart"}.pdf`;
    if (window.GL_SAVE_FILE) { await window.GL_SAVE_FILE(blob, fname); }   // phone app: share sheet
    else {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = fname;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    }
    btn.textContent = label;
  } catch { btn.textContent = "Could not prepare it, please try again"; setTimeout(() => { btn.textContent = label; }, 4000); }
  finally { btn.disabled = false; }
});
$("#dl-json").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(C, null, 2)], { type: "application/json" }));
  a.download = `${(C.name || "chart").replace(/\s+/g, "_")}_chart.json`; a.click();
});

/* demo: ?demo shows a saved sample without calling the API */
if (window.GL_SAMPLE_URL || new URLSearchParams(location.search).has("demo"))
  fetch(window.GL_SAMPLE_URL || "static/sample.json").then(r => r.json()).then(c => {
    show(c);
    $("#f-name").value = c.name; [$("#f-date").value, $("#f-time").value] = c.birth_local.split(" ");
    fPlace.value = c.input?.place || ""; $("#f-lat").value = c.lat; $("#f-lon").value = c.lon;
  });
if (window.GL_SAMPLE) show(window.GL_SAMPLE);
