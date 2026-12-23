/* Griha Lok chart page, part 6 of 8: Current transits and the Transit screen (app tab; website Timing › Transits).
   One of the files that together were app.js (split 23 Dec 2026); they load in this order and share their names:
   core, charts, panes, jaimini, kp, transits, pakshi, render. */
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
