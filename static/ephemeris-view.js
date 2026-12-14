/* Griha Lok monthly Ephemeris: one row per day, one column per graha (sidereal, Lahiri, true node).
   Used by the phone app's Ephemeris screen (app-shell.js); data from /api/ephemeris.
   GLEphemeris.mount(element, { api, headers, getPlace }) draws the screen into element. */
"use strict";
window.GLEphemeris = (function () {
  const SIGN = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
  const SIGN_FULL = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
  const NAK = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha",
    "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha",
    "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"];
  const NAK_SHORT = NAK.map(n => n.replace("Purva ", "P.").replace("Uttara ", "U.").replace("Bhadrapada", "Bhadra").replace("Shatabhisha", "Shatabhi"));
  const NAK_LORD = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"];
  const COL = { Sun: "#c2410c", Moon: "#3f6ea8", Mars: "#b91c1c", Mercury: "#15803d", Jupiter: "#a16207", Venus: "#be185d",
    Saturn: "#1e3a8a", Rahu: "#4b5563", Ketu: "#7c4a1e", Uranus: "#0f766e", Neptune: "#4338ca", Pluto: "#57534e" };
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const NODES = ["Rahu", "Ketu"];
  const TIMES = [["00:00", "Midnight, 12:00 am"], ["05:30", "5:30 am (as Lahiri's Indian Ephemeris)"], ["sunrise", "Sunrise at your place"], ["12:00", "Noon, 12:00 pm"]];
  const KEY = "gl-eph";

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = n => String(n).padStart(2, "0");
  function dms(x, sec = true) {                       // x in degrees (0..30 or a speed), returns 14°19′27″
    const neg = x < 0; x = Math.abs(x);
    let d = Math.floor(x), m = Math.floor((x - d) * 60), s = Math.round(((x - d) * 60 - m) * 60);
    if (s === 60) { s = 0; m++; } if (m === 60) { m = 0; d++; }
    return { neg, d, m, s };
  }
  function lonText(l) {
    const sg = Math.floor(l / 30), v = dms(l - sg * 30);
    return `${pad(v.d)} <b>${SIGN[sg]}</b> ${pad(v.m)}′${pad(v.s)}″`;
  }
  function lonFull(l) { const sg = Math.floor(l / 30), v = dms(l - sg * 30); return `${SIGN_FULL[sg]} ${pad(v.d)}°${pad(v.m)}′${pad(v.s)}″`; }
  function speedText(v, short) {
    const x = dms(v), sign = x.neg ? "−" : "+";
    return x.d ? `${sign}${x.d}°${pad(x.m)}′${short ? "" : pad(x.s) + "″"}` : `${sign}${pad(x.m)}′${pad(x.s)}″`;
  }
  const nakOf = l => Math.floor(l / (360 / 27));
  const padaOf = l => Math.floor((l % (360 / 27)) / (360 / 108)) + 1;

  let S = null;                                     // state of the mounted screen

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ at: S.at, view: S.view, outer: S.outer })); } catch {} }
  function todayIn(tz) {
    try { return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()); }
    catch { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
  }
  function tzLabel(d) {
    if (d.timezone === "Asia/Kolkata") return "IST";
    const o = d.utc_offset, h = Math.trunc(Math.abs(o)), m = Math.round((Math.abs(o) - h) * 60);
    return `UTC${o < 0 ? "−" : "+"}${h}${m ? ":" + pad(m) : ""}`;
  }

  function mount(el, opts) {
    const saved = load();
    S = { el, opts, at: saved.at || "05:30", view: saved.view || "lon", outer: !!saved.outer, data: null, col: null, y: 0, m: 0 };
    const place = opts.getPlace();
    const t = todayIn(place.timezone);
    S.y = +t.slice(0, 4); S.m = +t.slice(5, 7);
    el.innerHTML = `<div class="eph">
      <div class="eph-top">
        <button type="button" class="eph-nav" data-go="-1" aria-label="Previous month">‹</button>
        <label class="eph-title"><span id="eph-month"></span><input type="month" id="eph-pick" aria-label="Choose a month"></label>
        <button type="button" class="eph-nav" data-go="1" aria-label="Next month">›</button>
      </div>
      <div class="eph-bar">
        <div class="seg eph-seg" role="tablist">
          <button type="button" data-view="lon">Longitude</button><button type="button" data-view="nak">Nakshatra</button><button type="button" data-view="spd">Speed</button>
        </div>
        <button type="button" class="eph-today">Today</button>
        <button type="button" class="eph-gear" aria-label="Settings"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.6-2-3.4-2.4 1a7.5 7.5 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.5A7.5 7.5 0 0 0 7 6.5l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 0 0 0 3l-2 1.6 2 3.4 2.4-1a7.5 7.5 0 0 0 2.6 1.5l.4 2.5h4l.4-2.5a7.5 7.5 0 0 0 2.6-1.5l2.4 1 2-3.4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg></button>
      </div>
      <div class="eph-scroll" id="eph-scroll"><p class="loading">Working out the positions…</p></div>
      <p class="eph-foot" id="eph-foot"></p>
      <div id="eph-events"></div>
      <div class="eph-sheet" id="eph-sheet" hidden></div>
    </div>`;
    el.addEventListener("click", onClick);
    el.querySelector("#eph-pick").addEventListener("change", e => { const v = e.target.value; if (v) { S.y = +v.slice(0, 4); S.m = +v.slice(5, 7); fetchMonth(); } });
    fetchMonth();
  }

  async function fetchMonth() {
    const place = S.opts.getPlace();
    S.place = place;
    document.getElementById("eph-month").textContent = `${MONTHS[S.m - 1]} ${S.y}`;
    document.getElementById("eph-pick").value = `${S.y}-${pad(S.m)}`;
    const box = document.getElementById("eph-scroll");
    box.innerHTML = `<p class="loading">Working out the positions…</p>`;
    const q = new URLSearchParams({ year: S.y, month: S.m, at: S.at, timezone: place.timezone, outer: S.outer ? "true" : "false" });
    if (S.at === "sunrise") { q.set("lat", place.lat); q.set("lon", place.lon); }
    const want = `${S.y}-${S.m}-${S.at}-${S.outer}`;
    S.want = want;
    try {
      const r = await fetch(`${S.opts.api}/api/ephemeris?${q}`, { headers: S.opts.headers || {} });
      if (!r.ok) throw new Error();
      const d = await r.json();
      if (S.want !== want) return;                  // a newer month was asked for meanwhile
      S.data = d; draw();
    } catch {
      box.innerHTML = `<p class="loading">The ephemeris could not be loaded. Please check the internet connection and try again.</p>`;
    }
  }

  function cell(b, cur, prev) {
    const [l, v] = cur, [pl, pv] = prev;
    const retro = v < 0 && !NODES.includes(b);
    const ingress = Math.floor(l / 30) !== Math.floor(pl / 30);
    const nakCh = nakOf(l) !== nakOf(pl);
    const station = !NODES.includes(b) && b !== "Sun" && b !== "Moon" && (v < 0) !== (pv < 0);
    let txt, cls = [];
    if (S.view === "nak") { txt = `${NAK_SHORT[nakOf(l)]} <span class="eph-pada">${padaOf(l)}</span>`; if (nakCh) cls.push("ch"); }
    else if (S.view === "spd") { txt = speedText(v); }
    else { txt = lonText(l); if (ingress) cls.push("ch"); }
    if (retro) cls.push("r");
    if (station) cls.push("st");
    const mark = station ? `<i class="eph-st">${v < 0 ? "SR" : "SD"}</i>` : retro ? `<i class="eph-r">R</i>` : "";
    return `<td class="${cls.join(" ")}">${txt}${mark}</td>`;
  }

  function draw() {
    if (!S.data) return;                            // a view or column tapped before the month has loaded
    const d = S.data, today = todayIn(S.place.timezone);
    const bodies = d.bodies;
    const head = `<tr><th class="eph-corner">${S.view === "nak" ? "Nakshatra" : S.view === "spd" ? "Per day" : "Longitude"}</th>${bodies.map((b, i) =>
      `<th data-col="${i}" class="${S.col === i ? "on" : ""}" style="--pc:${COL[b]}">${b}</th>`).join("")}</tr>`;
    const rows = d.rows.slice(1).map((r, k) => {
      const prev = d.rows[k];
      const dt = new Date(r.date + "T12:00:00");
      const isToday = r.date === today;
      return `<tr class="${isToday ? "today" : ""}" data-row="${k + 1}"><th><span class="eph-d">${dt.getDate()}</span> <span class="eph-wd">${WD[dt.getDay()]}</span></th>${
        bodies.map((b, i) => cell(b, r.p[i], prev.p[i]).replace("<td", `<td data-col="${i}"${S.col === i ? ' data-on="1"' : ""}`)).join("")}</tr>`;
    }).join("");
    const box = document.getElementById("eph-scroll");
    box.innerHTML = `<table class="eph-t eph-${S.view}"><thead>${head}</thead><tbody>${rows}</tbody></table>`;
    el(".eph-seg").querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.view === S.view));
    const when = S.at === "sunrise" ? `sunrise at ${esc(S.place.label.split(",")[0])}` : `${window.GL_T12(S.at)} ${tzLabel(d)}`;
    document.getElementById("eph-foot").innerHTML = `At ${when} · Lahiri ayanamsa ${esc(d.ayanamsa.replace(/'/g, "′").replace(/"/g, "″"))} · true node.
      <span class="eph-key"><span class="k ch"></span> ${S.view === "nak" ? "new nakshatra" : "new sign"} <span class="k r">R</span> retrograde <span class="k st">SR SD</span> station</span>`;
    drawEvents();
    fitHeight();
    // bring today's row into view (or the top when another month is shown)
    const tr = box.querySelector("tr.today");
    box.scrollTop = tr ? Math.max(0, tr.offsetTop - box.querySelector("thead").offsetHeight - 6 - tr.offsetHeight * 2) : 0;
  }

  function drawEvents() {
    const ev = S.data.events;
    const fmt = s => { const dt = new Date(s.slice(0, 10) + "T12:00:00"); return `${dt.getDate()} ${MONTHS[dt.getMonth()].slice(0, 3)}, ${window.GL_T12(s.slice(11, 16))}`; };
    const line = e => e.type === "ingress"
      ? `<b style="color:${COL[e.body]}">${e.body}</b> enters <b>${e.sign}</b>${e.retrograde ? " (retrograde)" : ""}`
      : `<b style="color:${COL[e.body]}">${e.body}</b> turns <b>${e.type}</b> in ${e.sign} ${esc(e.degree.replace(/"/g, "″").replace(/'/g, "′"))}`;
    document.getElementById("eph-events").innerHTML = `<div class="card eph-ev"><h3>This Month</h3>${ev.length
      ? `<ul>${ev.map(e => `<li><span class="eph-evt">${fmt(e.local)}</span><span>${line(e)}</span></li>`).join("")}</ul>`
      : `<p class="muted small">No sign changes or stations of the slower grahas this month.</p>`}
      <p class="muted small" style="margin:.6rem 0 0">Times are for ${esc(S.place.label.split(",")[0])} (${tzLabel(S.data)}). The Moon changes sign every two to three days, so it is left out of this list.</p></div>`;
  }

  function fitHeight() {
    const box = document.getElementById("eph-scroll");
    if (!box || !box.offsetParent) return;
    const top = box.getBoundingClientRect().top;
    const nav = document.querySelector(".appnav");
    const nt = nav ? nav.getBoundingClientRect().top : Infinity;
    const bottom = nt > window.innerHeight / 2 ? Math.min(nt, window.innerHeight) : window.innerHeight;   // iPad: the menu is a side rail, not a bottom bar
    box.style.maxHeight = Math.max(320, bottom - Math.max(top, 0) - 34) + "px";
  }

  function detail(rowI, colI) {
    const d = S.data, r = d.rows[rowI], prev = d.rows[rowI - 1], b = d.bodies[colI];
    const [l, v] = r.p[colI], [pl, pv] = prev.p[colI];
    const nk = nakOf(l), dt = new Date(r.date + "T12:00:00");
    const notes = [];
    if (Math.floor(l / 30) !== Math.floor(pl / 30)) notes.push(`Entered ${SIGN_FULL[Math.floor(l / 30)]} since the day before.`);
    if (nk !== nakOf(pl)) notes.push(`Entered ${NAK[nk]} since the day before.`);
    if (!NODES.includes(b) && b !== "Sun" && b !== "Moon" && (v < 0) !== (pv < 0)) notes.push(`Stationary: turned ${v < 0 ? "retrograde" : "direct"} since the day before.`);
    const motion = NODES.includes(b) ? (v < 0 ? "Moving backward (as the nodes do)" : "Moving forward for now (true node)") : v < 0 ? "Retrograde" : "Direct";
    const sh = document.getElementById("eph-sheet");
    sh.innerHTML = `<div class="eph-sheet-in" role="dialog" aria-label="${b} details">
      <button type="button" class="eph-x" aria-label="Close">✕</button>
      <h3 style="color:${COL[b]}">${b}</h3>
      <p class="muted small" style="margin-top:-.5rem">${WD[dt.getDay()]} ${dt.getDate()} ${MONTHS[dt.getMonth()]} ${dt.getFullYear()}, ${r.time.slice(0, 5)} ${tzLabel(d)}</p>
      <dl>
        <dt>Longitude</dt><dd>${lonFull(l)}</dd>
        <dt>Nakshatra</dt><dd>${NAK[nk]}, pada ${padaOf(l)} <span class="muted">· lord ${NAK_LORD[nk % 9]}</span></dd>
        <dt>Motion</dt><dd>${motion} · ${speedText(v)} a day</dd>
        <dt>Absolute</dt><dd>${l.toFixed(4)}°</dd>
      </dl>${notes.length ? `<p class="eph-note">${notes.join(" ")}</p>` : ""}</div>`;
    sh.hidden = false;
  }

  function settings() {
    const sh = document.getElementById("eph-sheet");
    sh.innerHTML = `<div class="eph-sheet-in" role="dialog" aria-label="Ephemeris settings">
      <button type="button" class="eph-x" aria-label="Close">✕</button>
      <h3>Positions Calculated At</h3>
      <div class="eph-opts">${TIMES.map(([v, t]) => `<label><input type="radio" name="eph-at" value="${v}" ${S.at === v ? "checked" : ""}> ${t}</label>`).join("")}
        <label class="eph-custom"><input type="radio" name="eph-at" value="custom" ${TIMES.some(([v]) => v === S.at) ? "" : "checked"}> Another time
          <input type="time" id="eph-time" value="${TIMES.some(([v]) => v === S.at) ? "06:00" : S.at}"></label></div>
      <p class="muted small">Local time at ${esc(S.place.label)}. Change the place on the Panchang screen.</p>
      <h3>Columns</h3>
      <label class="eph-chk"><input type="checkbox" id="eph-outer" ${S.outer ? "checked" : ""}> Also show Uranus, Neptune and Pluto</label>
      <button type="button" class="btn" id="eph-apply" style="width:100%;margin-top:1rem">Done</button></div>`;
    sh.hidden = false;
  }

  function el(sel) { return S.el.querySelector(sel); }

  function onClick(e) {
    const t = e.target;
    const go = t.closest(".eph-nav");
    if (go) { S.m += +go.dataset.go; if (S.m < 1) { S.m = 12; S.y--; } if (S.m > 12) { S.m = 1; S.y++; } fetchMonth(); return; }
    if (t.closest(".eph-title") && t.id !== "eph-pick") { const p = document.getElementById("eph-pick"); try { p.showPicker(); } catch { p.focus(); p.click(); } return; }
    const v = t.closest("[data-view]");
    if (v) { S.view = v.dataset.view; save(); draw(); return; }
    if (t.closest(".eph-today")) { const td = todayIn(S.opts.getPlace().timezone); S.y = +td.slice(0, 4); S.m = +td.slice(5, 7); fetchMonth(); return; }
    if (t.closest(".eph-gear")) { settings(); return; }
    if (t.closest(".eph-x") || t.id === "eph-sheet") { document.getElementById("eph-sheet").hidden = true; return; }
    if (t.id === "eph-apply") {
      const r = S.el.querySelector('input[name="eph-at"]:checked');
      let at = r ? r.value : S.at;
      if (at === "custom") at = document.getElementById("eph-time").value || "06:00";
      S.at = at; S.outer = document.getElementById("eph-outer").checked; save();
      document.getElementById("eph-sheet").hidden = true; fetchMonth(); return;
    }
    if (t.id === "eph-time") { const c = S.el.querySelector('input[name="eph-at"][value="custom"]'); if (c) c.checked = true; return; }
    const th = t.closest("thead th[data-col]");
    if (th) { const i = +th.dataset.col; S.col = S.col === i ? null : i; const sc = document.getElementById("eph-scroll"), top = sc.scrollTop, left = sc.scrollLeft; draw(); sc.scrollTop = top; sc.scrollLeft = left; return; }
    const td = t.closest("tbody td[data-col]");
    if (td) { detail(+td.closest("tr").dataset.row, +td.dataset.col); return; }
  }

  return {
    mount,
    refresh() {                                     // the place may have changed on the Panchang screen
      if (!S) return;
      const p = S.opts.getPlace();
      if (!S.data || !S.place || p.label !== S.place.label || p.timezone !== S.place.timezone) fetchMonth(); else fitHeight();
    }
  };
})();
