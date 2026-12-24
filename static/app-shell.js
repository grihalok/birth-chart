/* Griha Lok phone app: the screens around the birth chart calculator.
   Loaded only in the app build (app/build-www.mjs), after the chart page (static/js/). The website never loads this file.
   Native features come from Capacitor plugins through window.Capacitor.Plugins (no build step). */
"use strict";
(function () {
  const CP = (window.Capacitor && window.Capacitor.Plugins) || {};
  const SITE = "https://www.grihalok.com";
  window.GL_GET_URL = "https://navgraha.grihalok.com/get";
  // the caption sent with every shared picture (24 Dec 2026), so the person who gets it can tap through to the app
  window.GL_SHARE_CAPTION = () => (window.GL_I18N && window.GL_I18N.lang === "hi"
    ? `गृह लोक का NavGraha। ऐप पाएँ: ${window.GL_GET_URL}` : `From NavGraha by Griha Lok. Get the app: ${window.GL_GET_URL}`);
  document.body.classList.add("app");

  /* ------------------------------------------------------------ links: grihalok.com and others open in the browser */
  function openExternal(url) {
    if (CP.Browser) CP.Browser.open({ url, toolbarColor: "#2E3A56" });
    else window.open(url, "_blank", "noopener");
  }
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href]");
    if (!a || a.classList.contains("another")) return;
    const href = a.getAttribute("href");
    if (/^(https?:|mailto:|tel:)/.test(href)) { e.preventDefault(); openExternal(href); }
  }, true);

  /* ------------------------------------------------------------ header and bottom navigation */
  const ICON = {
    chart: '<path d="M4 4h16v16H4z M4 4l16 16 M20 4L4 20 M12 4l8 8-8 8-8-8z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
    saved: '<path d="M7 3h10a1 1 0 0 1 1 1v17l-6-4-6 4V4a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    panchang: '<circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    ephemeris: '<circle cx="12" cy="12" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/><ellipse cx="12" cy="12" rx="9.4" ry="4.2" fill="none" stroke="currentColor" stroke-width="1.5" transform="rotate(-28 12 12)"/><circle cx="19.6" cy="8" r="1.6" fill="currentColor"/>',
    transit: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="17.5" cy="7" r="1.8" fill="currentColor"/>',
    more: '<circle cx="5" cy="12" r="1.9" fill="currentColor"/><circle cx="12" cy="12" r="1.9" fill="currentColor"/><circle cx="19" cy="12" r="1.9" fill="currentColor"/>'
  };
  const TABS = [["panchang", "Panchang"], ["chart", "Chart"], ["transit", "Transit"], ["ephemeris", "Ephemeris"], ["saved", "Saved"], ["more", "More"]];
  const head = document.createElement("header");
  head.className = "apphead";
  head.innerHTML = `<div class="ah-brand"><img src="static/app-wordmark.png" alt="NavGraha by Griha Lok" width="275" height="27"></div><div class="ah-sub" id="ah-sub">Vedic Birth Chart</div>`;
  document.body.prepend(head);
  const main = document.querySelector("main");
  main.id = "scr-chart"; main.classList.add("scr", "on");
  const note = document.querySelector(".calcnote"); if (note) main.appendChild(note);   // the calculation note belongs to the chart screen
  const mk = (id, html) => { const s = document.createElement("section"); s.id = `scr-${id}`; s.className = "scr wrap"; s.innerHTML = html; main.after(s); return s; };
  const nav = document.createElement("nav");
  nav.className = "appnav";
  nav.innerHTML = TABS.map(([k, l]) => `<button type="button" data-scr="${k}" class="${k === "chart" ? "on" : ""}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg><span>${l}</span></button>`).join("");
  document.body.appendChild(nav);
  const SUB = { yourday: "Your Day", chart: "Vedic Birth Chart", milan: "Marriage Matching", ephemeris: "Ephemeris", saved: "Saved Charts", panchang: "Daily Panchang", transit: "Transits", more: "More from Griha Lok" };
  let current = "chart", chartSub = "chart";            // the Chart tab remembers Birth Chart or Kundli Milan
  function go(k) {
    current = k; if (k === "chart" || k === "milan") chartSub = k;
    document.querySelectorAll(".scr").forEach(s => s.classList.toggle("on", s.id === `scr-${k}`));
    nav.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.scr === (k === "milan" ? "chart" : k === "yourday" ? "panchang" : k)));
    document.getElementById("ah-sub").textContent = SUB[k];
    if (k === "saved") drawSaved();
    if (k === "panchang" && !PJ.loaded) loadPanchang();
    if (k === "ephemeris") showEphemeris();
    if (k === "transit" && window.GL_TRANSIT_SCREEN) window.GL_TRANSIT_SCREEN(document.getElementById("tx-root"), PJ.place);
    window.scrollTo(0, 0);
    if (k === "chart") requestAnimationFrame(() => { if (typeof fitOv === "function") fitOv(); });
  }
  nav.addEventListener("click", e => { const b = e.target.closest("button"); if (b) go(b.dataset.scr === "chart" ? chartSub : b.dataset.scr); });

  /* Kundli Milan (15 Dec 2026): a second page of the Chart tab */
  const KM_SW = on => `<div class="km-switch seg" role="tablist"><button type="button" data-km="chart" class="${on === "chart" ? "on" : ""}">Birth Chart</button><button type="button" data-km="milan" class="${on === "milan" ? "on" : ""}">Marriage Matching</button></div>`;
  main.insertAdjacentHTML("afterbegin", KM_SW("chart"));
  const milan = mk("milan", KM_SW("milan") + '<div id="km-root"></div>');
  if (window.GLMilan) window.GLMilan.mount(document.getElementById("km-root"), { saved: () => loadAll(), book: SITE + "/services/marriage-matching", typed: true,
    share: (blob, name) => window.GL_SAVE_FILE(blob, name, "Share the Match", window.GL_SHARE_CAPTION()) });
  document.addEventListener("click", e => { const b = e.target.closest("[data-km]"); if (b) go(b.dataset.km); });

  /* "Cast another chart": back to an empty form */
  const another = document.querySelector(".another");
  if (another) another.addEventListener("click", e => {
    e.preventDefault(); e.stopPropagation();
    document.getElementById("birth").reset(); place = null;
    window.GL_EDIT_FROM = null; document.body.classList.remove("editing");
    document.getElementById("go").textContent = "Cast the chart";
    const pi = document.getElementById("placeinfo"); if (pi) pi.textContent = "";
    document.getElementById("result").hidden = true; document.body.classList.remove("chart-on");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, true);

  /* ------------------------------------------------------------ share the PDF report (and any file) */
  const toB64 = blob => new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = bad; r.readAsDataURL(blob); });
  // text (24 Dec 2026): a caption sent with a shared picture, with the link that opens the right store
  window.GL_SAVE_FILE = async (blob, name, dialogTitle, text) => {
    if (!CP.Filesystem || !CP.Share) {                          // preview in a browser: plain download
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); return;
    }
    const w = await CP.Filesystem.writeFile({ path: name, data: await toB64(blob), directory: "CACHE" });
    try { await CP.Share.share({ title: name.replace(/\.(pdf|json)$/, ""), files: [w.uri], dialogTitle: dialogTitle || "Share the PDF report", ...(text ? { text } : {}) }); }
    catch (err) { if (!/cancel/i.test(String(err && err.message))) throw err; }
  };

  /* ------------------------------------------------------------ saved charts (kept only on this phone) */
  const KEY = "gl-saved", MAX_SAVED = 5000;
  const loadAll = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
  const saveAll = a => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch {} };
  // One chart = one date, time and place. Times are compared to the second, places to three decimals (about 100 m).
  const fullTime = t => { const [h = "0", m = "0", sec = "0"] = String(t || "").split(":"); return [h, m, sec].map(x => String(parseInt(x, 10) || 0).padStart(2, "0")).join(":"); };
  const keyOf = r => `${r.date} ${fullTime(r.time)} ${(+r.lat).toFixed(3)} ${(+r.lon).toFixed(3)}`;
  window.GL_ON_CHART = c => {
    if (window.GL_NO_SAVE) { window.GL_NO_SAVE = false; return; }   // "Cast Current Transit Chart" is not kept in Saved
    const [date, time] = c.birth_local.split(" ");
    const inp = c.input || {};
    const rec = { name: c.name === "Chart" ? "" : c.name, date, time, place: inp.place || "", lat: +c.lat, lon: +c.lon,
      timezone: inp.timezone && inp.timezone !== "entered by hand" ? inp.timezone : null,
      utc_offset: inp.timezone === "entered by hand" ? +c.tz : null, saved: new Date().toISOString(),
      lagna: (c.positions.find(p => p.body === "Ascendant") || {}).sign || "", moon: (c.positions.find(p => p.body === "Moon") || {}).sign || "" };
    const id = `${rec.date} ${rec.time} ${rec.lat.toFixed(3)} ${rec.lon.toFixed(3)}`, k = keyOf(rec);
    const opened = window.GL_OPENED; window.GL_OPENED = null;        // the saved chart just opened (imported ones get their Lagna and Moon now)
    const all = loadAll(), prev = all.find(x => x.id === id || keyOf(x) === k || (opened && x.id === opened));
    if (prev && prev.name && !rec.name) rec.name = prev.name;      // reopening a saved chart keeps its name
    if (prev && prev.source) rec.source = prev.source;             // and where it came from (Parashara's Light, a backup)
    if (prev && prev.place && /^-?[\d.]+, -?[\d.]+$/.test(rec.place)) rec.place = prev.place;
    const from = window.GL_EDIT_FROM; window.GL_EDIT_FROM = null;   // "Edit Details": the corrected chart replaces the old one
    const rest = all.filter(x => x.id !== id && keyOf(x) !== k && x.id !== from && !(prev && x.id === prev.id));
    rest.unshift(Object.assign({ id }, rec));
    saveAll(rest.slice(0, MAX_SAVED));
    try { const m = localStorage.getItem("gl-me");                  // the user's own chart follows an edit of it
      if (m && m !== id && (m === from || (prev && m === prev.id))) { localStorage.setItem("gl-me", id); setTimeout(() => window.GL_SHARE_ME && window.GL_SHARE_ME(), 0); } } catch {}
  };
  const nice = d => { const [y, m, dd] = d.split("-"); return `${+dd} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][+m - 1]} ${y}`; };
  const escH = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const SRC = { pl9: "imported", jhora: "from JHora" };
  const saved = mk("saved", "");
  let svMsg = "";                                                   // the result of the last backup or import, shown under the buttons
  function drawSaved(filter = (document.getElementById("sv-q") || {}).value || "") {
    const all = loadAll(), q = filter.trim().toLowerCase();
    const list = q ? all.filter(x => `${x.name} ${x.place}`.toLowerCase().includes(q)) : all;
    saved.innerHTML = `<div class="card"><h2>Saved Charts</h2>
      <p class="note" style="margin-top:-.4rem">Every chart you cast is kept here, on this phone only. Nothing is sent to Griha Lok.</p>
      ${all.length > 5 ? `<input id="sv-q" type="search" placeholder="Search by name or place" value="${escH(filter)}" style="margin-bottom:.8rem">` : ""}
      ${list.length ? `<ul class="svlist">${list.map(x => `<li data-id="${escH(x.id)}"><button type="button" class="sv-open"><b>${escH(x.name || "Unnamed chart")}${x.id === meId() ? '<span class="sv-mine">My Chart</span>' : ""}</b>
        <span>${nice(x.date)} · ${escH(window.GL_T12(x.time.slice(0, 5)))} · ${escH(x.place.split(",")[0])}</span>
        ${x.lagna || SRC[x.source] ? `<span class="sv-k">${x.lagna ? `Lagna ${escH(x.lagna)} · Moon ${escH(x.moon)}` : ""}${x.lagna && SRC[x.source] ? " · " : ""}${SRC[x.source] ? `<i>${SRC[x.source]}</i>` : ""}</span>` : ""}</button>
        <button type="button" class="sv-me${x.id === meId() ? " on" : ""}" aria-label="My chart" title="My chart">${x.id === meId() ? "★" : "☆"}</button><button type="button" class="sv-del" aria-label="Delete">✕</button></li>`).join("")}</ul>`
        : `<p class="muted" style="text-align:center;padding:1.4rem 0">${all.length ? "No chart matches that search." : "Charts you cast will appear here."}</p>`}</div>
      <div class="card sv-io"><h2>Back Up and Import</h2>
      <p class="note" style="margin-top:-.4rem">Keep a copy of your charts in Files, iCloud, Google Drive or email, and bring in charts from other astrology software: .jhd files from Jagannatha Hora and .xml chart files.</p>
      <div class="sv-btns"><button type="button" class="btn" id="sv-backup">Back Up All Charts</button>
        <button type="button" class="btn ghost" id="sv-restore">Restore a Backup</button>
        <button type="button" class="btn ghost" id="sv-pl9">Import Chart Files</button></div>
      <p class="note sv-how">Send the chart files to this phone: the .jhd files from Jagannatha Hora, or each chart exported from your astrology software as an .xml file. You can choose several files at once.</p>
      <div class="sv-msg" id="sv-msg" role="status">${svMsg}</div>
      <input type="file" id="sv-file" multiple accept=".json,.xml,.jhd,application/json,text/xml,application/xml,text/plain,application/octet-stream" hidden></div>`;
    const qi = document.getElementById("sv-q");
    if (qi) { qi.oninput = () => { const v = qi.value, pos = qi.selectionStart; drawSaved(v); const n = document.getElementById("sv-q"); n.focus(); n.setSelectionRange(pos, pos); }; }
  }

  /* ---- backup: one NavGraha file with every saved chart */
  async function backUp() {
    const all = loadAll();
    if (!all.length) { svMsg = `<span>There are no saved charts to back up yet.</span>`; drawSaved(); return; }
    const d = new Date(), stamp = `${d.getDate()} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getMonth()]} ${d.getFullYear()}`;
    const file = { app: "NavGraha", kind: "saved-charts", version: 1, exported: d.toISOString(), count: all.length, charts: all };
    const blob = new Blob([JSON.stringify(file, null, 1)], { type: "application/json" });
    try { await window.GL_SAVE_FILE(blob, `NavGraha Charts ${stamp}.json`, "Save the backup of your charts");
      svMsg = `<span>Charts backed up:</span> <b>${all.length}</b>`; }
    catch { svMsg = `<span class="err">The backup could not be saved. Please try again.</span>`; }
    drawSaved();
  }

  /* ---- Parashara's Light 9 .xml: BirthDate is the local clock time as a Julian Day number; TimeZone is in hours
     with west positive (India is -5.5); Longitude is west positive (Delhi is -77.2166667); DST is hours added. */
  function jdToLocal(jd) {
    const secs = Math.round((jd + 0.5) * 86400), z = Math.floor(secs / 86400), s = secs - z * 86400;
    let a = z; if (z >= 2299161) { const al = Math.floor((z - 1867216.25) / 36524.25); a = z + 1 + al - Math.floor(al / 4); }
    const b = a + 1524, c = Math.floor((b - 122.1) / 365.25), dd = Math.floor(365.25 * c), e = Math.floor((b - dd) / 30.6001);
    const day = b - dd - Math.floor(30.6001 * e), month = e < 14 ? e - 1 : e - 13, year = month > 2 ? c - 4716 : c - 4715;
    const p2 = n => String(n).padStart(2, "0"), hh = Math.floor(s / 3600), mi = Math.floor(s % 3600 / 60), ss = s % 60;
    return { date: `${String(year).padStart(4, "0")}-${p2(month)}-${p2(day)}`, time: ss ? `${p2(hh)}:${p2(mi)}:${p2(ss)}` : `${p2(hh)}:${p2(mi)}` };
  }
  function fromPL9(text) {
    const doc = new DOMParser().parseFromString(text.replace(/<!DOCTYPE[^>]*>/i, ""), "application/xml");
    if (doc.getElementsByTagName("parsererror").length) return null;
    const out = [];
    for (const bi of doc.getElementsByTagName("BirthInfo")) {
      const g = t => { const n = bi.getElementsByTagName(t)[0]; return n ? n.textContent.trim() : ""; };
      const jd = parseFloat(g("BirthDate")), lon = -parseFloat(g("Longitude")), lat = parseFloat(g("Latitude"));
      const off = -parseFloat(g("TimeZone") || "0") + (parseFloat(g("DST") || "0") || 0);
      if (![jd, lon, lat, off].every(isFinite) || Math.abs(lat) > 90 || Math.abs(lon) > 180) continue;
      const { date, time } = jdToLocal(jd);
      out.push({ name: [g("FirstName"), g("LastName")].filter(Boolean).join(" "), date, time,
        place: [g("City"), g("State"), g("Country")].filter(Boolean).join(", ") || `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
        lat: +lat.toFixed(7), lon: +lon.toFixed(7), timezone: null, utc_offset: Math.round(off * 3600) / 3600,
        lagna: "", moon: "", source: "pl9" });
    }
    return out;
  }
  /* ---- Jagannatha Hora .jhd: one value a line: month, day, year, time (h.mmss), time zone (h.mm, west and behind
     UTC positive, so India is -5.30), longitude (d.mm, west positive: Delhi -77.13), latitude (d.mm, north positive),
     altitude, ..., line 13 the city and line 14 the country. The chart's name is the file's name. (Arcchit, 18 Dec 2026) */
  const sexa = v => { const a = Math.abs(v), d = Math.trunc(a), m = Math.floor((a - d) * 100 + 1e-6), s = ((a - d) * 100 - m) * 100;
    return Math.sign(v) * (d + m / 60 + Math.max(0, Math.round(s * 1000) / 1000) / 3600); };
  function fromJHD(text, fname) {
    const L = text.split(/\r?\n/).map(x => x.trim());
    const n = i => parseFloat(L[i]);
    const mo = n(0), dy = n(1), yr = n(2);
    if (![mo, dy, yr, n(3), n(4), n(5), n(6)].every(isFinite) || mo < 1 || mo > 12 || dy < 1 || dy > 31) return null;
    const t = sexa(n(3)), lon = -sexa(n(5)), lat = sexa(n(6)), off = -sexa(n(4));
    if (Math.abs(lat) > 90 || Math.abs(lon) > 180 || t < 0 || t >= 24 || Math.abs(off) > 15) return null;
    const p2 = x => String(x).padStart(2, "0"), secs = Math.round(t * 3600);
    const hh = Math.floor(secs / 3600), mi = Math.floor(secs % 3600 / 60), ss = secs % 60;
    const name = String(fname || "").replace(/\.jhd$/i, "").replace(/[_]+/g, " ").trim();
    return [{ name, date: `${String(yr).padStart(4, "0")}-${p2(mo)}-${p2(dy)}`, time: ss ? `${p2(hh)}:${p2(mi)}:${p2(ss)}` : `${p2(hh)}:${p2(mi)}`,
      place: [L[12], L[13]].filter(Boolean).join(", ") || `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
      lat: +lat.toFixed(7), lon: +lon.toFixed(7), timezone: null, utc_offset: Math.round(off * 3600) / 3600,
      lagna: "", moon: "", source: "jhora" }];
  }
  function fromBackup(text) {
    let j; try { j = JSON.parse(text); } catch { return null; }
    const list = Array.isArray(j) ? j : j && j.app === "NavGraha" && Array.isArray(j.charts) ? j.charts : null;
    if (!list) return null;
    return list.filter(r => r && /^\d{4}-\d\d-\d\d$/.test(r.date) && /^\d\d?:\d\d/.test(r.time) && isFinite(r.lat) && isFinite(r.lon))
      .map(r => ({ name: String(r.name || ""), date: r.date, time: String(r.time), place: String(r.place || ""), lat: +r.lat, lon: +r.lon,
        timezone: r.timezone || null, utc_offset: r.timezone ? null : (isFinite(r.utc_offset) && r.utc_offset !== null ? +r.utc_offset : null),
        lagna: String(r.lagna || ""), moon: String(r.moon || ""), source: r.source || "", saved: r.saved || "" }))
      .filter(r => r.timezone || r.utc_offset !== null);
  }
  async function importFiles(files) {
    const all = loadAll(), have = new Set(all.map(keyOf)), added = [];
    let dup = 0, bad = 0;
    for (const f of files) {
      let text = ""; try { text = await f.text(); } catch { bad++; continue; }
      const recs = /^\s*[\[{]/.test(text) ? fromBackup(text) : /<BirthData|<BirthInfo/i.test(text) ? fromPL9(text)
        : /\.jhd$/i.test(f.name) || /^\s*\d{1,2}\s*\r?\n\s*\d{1,2}\s*\r?\n\s*-?\d{1,4}\s*\r?\n/.test(text) ? fromJHD(text, f.name) : null;
      if (!recs || !recs.length) { bad++; continue; }
      for (const r of recs) {
        const k = keyOf(r); if (have.has(k)) { dup++; continue; }
        have.add(k); added.push(Object.assign({ id: `${r.date} ${r.time} ${r.lat.toFixed(3)} ${r.lon.toFixed(3)}` }, r, { saved: r.saved || new Date().toISOString() }));
      }
    }
    saveAll(added.concat(all).slice(0, MAX_SAVED));
    svMsg = [added.length ? `<span>Charts added:</span> <b>${added.length}</b>` : `<span>No new charts were added.</span>`,
      dup ? `<span>Already saved, so skipped:</span> <b>${dup}</b>` : "",
      bad ? `<span class="err">Files that could not be read:</span> <b>${bad}</b>` : ""].filter(Boolean).join("<br>");
    drawSaved("");
  }
  saved.addEventListener("change", e => {
    if (e.target.id !== "sv-file") return;
    const files = [...e.target.files]; e.target.value = "";
    if (files.length) importFiles(files);
  });
  saved.addEventListener("click", e => {
    if (e.target.closest("#sv-backup")) { backUp(); return; }
    if (e.target.closest("#sv-restore, #sv-pl9")) { document.getElementById("sv-file").click(); return; }
    const li = e.target.closest("li[data-id]"); if (!li) return;
    const all = loadAll(), rec = all.find(x => x.id === li.dataset.id); if (!rec) return;
    if (e.target.closest(".sv-me")) { setMe(rec.id === meId() ? null : rec.id); drawSaved(); return; }
    if (e.target.closest(".sv-del")) {
      // removed at once, with Undo for a few seconds (16 Dec 2026)
      const at = all.indexOf(rec); saveAll(all.filter(x => x.id !== rec.id)); drawSaved();
      undoToast(`${rec.name || "Chart"} removed`, () => { const now = loadAll(); if (!now.some(x => x.id === rec.id)) { now.splice(Math.min(at, now.length), 0, rec); saveAll(now); } drawSaved(); });
      return;
    }
    openSaved(rec);
  });
  function undoToast(msg, undo) {
    let t = document.getElementById("gl-toast");
    if (!t) { t = document.createElement("div"); t.id = "gl-toast"; t.className = "gl-toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.innerHTML = `<span></span><button type="button">Undo</button>`; t.firstChild.textContent = msg;
    t.classList.add("on"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("on"), 5000);
    t.querySelector("button").onclick = () => { t.classList.remove("on"); undo(); };
  }
  function openSaved(r) {
    window.GL_OPENED = r.id;
    document.getElementById("f-name").value = r.name || "";
    document.getElementById("f-date").value = r.date; document.getElementById("f-time").value = r.time;
    document.getElementById("f-place").value = r.place; document.getElementById("f-lat").value = r.lat; document.getElementById("f-lon").value = r.lon;
    document.getElementById("f-off").value = r.utc_offset ?? "";
    place = r.timezone ? { label: r.place, lat: r.lat, lon: r.lon, timezone: r.timezone } : null;
    go("chart");
    document.getElementById("birth").requestSubmit();
  }

  /* ------------------------------------------------------------ Your Day (22 Dec 2026): the day read for the user's own chart */
  const ME_KEY = "gl-me", ME_OFF = "gl-me-off";
  const meId = () => { try { return localStorage.getItem(ME_KEY) || null; } catch { return null; } };
  const meRec = () => { const id = meId(); return id ? loadAll().find(x => x.id === id) || null : null; };
  function setMe(id) {
    try { if (id) { localStorage.setItem(ME_KEY, id); localStorage.removeItem(ME_OFF); } else localStorage.removeItem(ME_KEY); } catch {}
    YD.data = null; if (PJ.loaded) yourDay(); shareMe();
  }
  /* the widgets read the user's chart: Android from Capacitor Preferences ("widget-me"), iPhone from the App Group
     group.com.grihalok.app through the app's own NavGrahaWidgets plugin. Only date, time, zone and place go there. */
  function shareMe() {
    const r = meRec();
    const val = r ? JSON.stringify({ me: [r.date, r.time, r.timezone || r.utc_offset, (+r.lat).toFixed(4), (+r.lon).toFixed(4)].join("|"), name: r.name || "" }) : "";
    try { if (CP.Preferences) (val ? CP.Preferences.set({ key: "widget-me", value: val }) : CP.Preferences.remove({ key: "widget-me" })).catch(() => {}); } catch {}
    try {                                                         // iPhone only: the app's own plugin writes to the App Group
      const C = window.Capacitor;
      if (C && C.getPlatform && C.getPlatform() === "ios") {
        const W = CP.NavGrahaWidgets || (C.registerPlugin ? C.registerPlugin("NavGrahaWidgets") : null);
        if (W) W.set({ key: "widget-me", value: val }).catch(() => {});
      }
    } catch {}
  }
  setTimeout(shareMe, 0); window.GL_SHARE_ME = shareMe;
  const YD = { data: null, key: "" };
  const ydHI = () => !!(window.GL_I18N && window.GL_I18N.lang === "hi");
  const ydNow = () => (window.GLPanchang && window.GLPanchang.nowAt ? window.GLPanchang.nowAt(PJ.place.timezone) : "");
  const ydName = r => r.name || (ydHI() ? "मेरी कुंडली" : "My Chart");
  const ydScr = mk("yourday", ""); ydScr.setAttribute("data-noi18n", "");
  function ydSlot() {
    let slot = document.getElementById("yd-slot");
    const out = document.getElementById("pj-out"); if (!out) return null;
    if (!slot) {
      slot = document.createElement("div"); slot.id = "yd-slot"; slot.setAttribute("data-noi18n", "");
      const panc = out.querySelector(".pj-panc");
      if (panc) panc.before(slot); else out.prepend(slot);
    }
    return slot;
  }
  async function yourDay() {
    const slot = ydSlot(); if (!slot || !window.GLYourDay) return;
    const r = meRec(), HI = ydHI();
    if (!r) {
      let off = false; try { off = localStorage.getItem(ME_OFF) === "1"; } catch {}
      slot.innerHTML = off ? "" : `<div class="yd card yd-invite" data-yd="who"><span class="yd-av">✦</span><div>
        <b>${HI ? "नवग्रह को अपना बनाएँ" : "Make NavGraha Yours"}</b><span>${HI ? "अपनी कुंडली चुनें, और पंचांग हर दिन आपके लिए पढ़ा जाएगा।" : "Choose your own chart, and the Panchang reads every day for you."}</span></div></div>`;
      return;
    }
    const key = `${r.id}|${PJ.date}|${PJ.place.lat}|${PJ.place.lon}|${PJ.place.timezone}`;
    if (YD.key !== key || !YD.data) {
      slot.innerHTML = `<div class="yd card"><p class="yd-wait">${HI ? "आपका दिन पढ़ा जा रहा है…" : "Reading your day…"}</p></div>`;
      try {
        const body = { date: r.date, time: r.time, lat: r.lat, lon: r.lon, day: PJ.date,
          place_lat: PJ.place.lat, place_lon: PJ.place.lon, timezone: PJ.place.timezone };
        if (r.timezone) body.birth_timezone = r.timezone; else body.utc_offset = r.utc_offset;
        const res = await fetch(`${API}/api/yourday`, { method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, GL_OWNER ? { "x-gl-test": "1" } : {}), body: JSON.stringify(body) });
        if (!res.ok) throw new Error();
        const data = await res.json();
        const now = meRec();                                      // the chart or the day may have changed while waiting
        if (!now || `${now.id}|${PJ.date}|${PJ.place.lat}|${PJ.place.lon}|${PJ.place.timezone}` !== key) return;
        YD.data = data; YD.key = key;
      } catch { const now = meRec(); if (now && now.id === r.id) slot.innerHTML = ""; return; }
    }
    const today = PJ.date === todayAt(PJ.place.timezone);
    slot.innerHTML = window.GLYourDay.card(YD.data, ydName(r), HI, today ? ydNow() : "");
  }
  function ydOpen() {
    const r = meRec(); if (!r || !YD.data) return;
    const today = PJ.date === todayAt(PJ.place.timezone);
    ydScr.innerHTML = window.GLYourDay.screen(YD.data, ydName(r), PJ.place.label.split(",")[0], ydHI(), today ? ydNow() : "");
    go("yourday");
  }
  function ydSheet() {
    const all = loadAll(); let pick = meId() || (all[0] && all[0].id) || null;
    const shade = document.createElement("div"); shade.className = "yd-shade"; shade.setAttribute("data-noi18n", "");
    shade.innerHTML = window.GLYourDay.sheet(all, pick, ydHI(), !!meId());
    shade.querySelectorAll(".yd-pick").forEach(b => b.classList.toggle("on", b.dataset.me === pick));
    document.body.appendChild(shade);
    const close = () => shade.remove();
    shade.addEventListener("click", e => {
      if (e.target === shade) { close(); return; }
      const p = e.target.closest("[data-me]");
      if (p) { pick = p.dataset.me; shade.querySelectorAll(".yd-pick").forEach(b => b.classList.toggle("on", b === p)); return; }
      const a = e.target.closest("[data-yd]"); if (!a) return;
      if (a.dataset.yd === "ok" && pick) { close(); setMe(pick); if (current === "yourday") go("panchang"); }
      else if (a.dataset.yd === "cast") { close(); go("chart"); }
      else if (a.dataset.yd === "not") {
        close();
        if (meId()) { setMe(null); if (current === "yourday") go("panchang"); }
        else { try { localStorage.setItem(ME_OFF, "1"); } catch {} yourDay(); }
      }
    });
  }
  document.addEventListener("click", e => {
    const a = e.target.closest("[data-yd]"); if (!a || a.closest(".yd-shade")) return;
    if (a.dataset.yd === "open") ydOpen();
    else if (a.dataset.yd === "back") go("panchang");
    else if (a.dataset.yd === "who") ydSheet();
  });
  window.addEventListener("gl-lang", () => { if (PJ.loaded) yourDay(); if (current === "yourday") ydOpen(); });

  /* ------------------------------------------------------------ daily panchang */
  const PJ = { loaded: false, place: null, date: null };
  try { PJ.place = JSON.parse(localStorage.getItem("gl-pj-place") || "null"); } catch {}
  if (!PJ.place) PJ.place = { label: "New Delhi, Delhi, India", lat: 28.6139, lon: 77.209, timezone: "Asia/Kolkata" };
  // Android home screen widgets show the Panchang for this place (read from Capacitor Preferences; the widgets
  // redraw when the app goes to the background). iPhone widgets choose their place in their own Edit menu.
  const widgetPlace = () => { try { if (CP.Preferences) CP.Preferences.set({ key: "widget-place", value: JSON.stringify(PJ.place) }); } catch {} };
  widgetPlace();
  const pj = mk("panchang", `<div class="card pj-tools">
      <div class="place"><label for="pj-place">Place</label><input id="pj-place" autocomplete="off" value="${escH(PJ.place.label)}"><div class="suggest" id="pj-suggest"></div></div>
      <div class="pj-date"><button type="button" class="btn ghost" id="pj-prev" aria-label="Previous day">‹</button>
        <input type="date" id="pj-day"><button type="button" class="btn ghost" id="pj-next" aria-label="Next day">›</button>
        <button type="button" class="btn ghost" id="pj-today">Today</button></div>
      <div class="pj-loc"><button type="button" class="btn ghost" id="pj-here">Use My Location</button></div></div>
    <div id="pj-out" class="pjv"><p class="loading">Working out the Panchang…</p></div>`);
  const todayAt = tz => { try { return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()); } catch { return todayISO(); } };
  const dayOf = (s, d) => s && s.slice(0, 10) !== d ? ` <span class="muted small">(${nice(s.slice(0, 10)).replace(/ \d{4}$/, "")})</span>` : "";
  /* Only the latest request draws (24 Dec 2026): a dated link (navgraha://panchang?date=, the App Store events)
     asks for its day while the app's own start asks for today, and the answer that came back last used to win. */
  let pjSeq = 0;
  async function loadPanchang(date) {
    const seq = ++pjSeq;
    PJ.date = date || PJ.date || todayAt(PJ.place.timezone);
    document.getElementById("pj-day").value = PJ.date;
    const out = document.getElementById("pj-out");
    out.innerHTML = `<p class="loading">Working out the Panchang…</p>`;
    try {
      const q = new URLSearchParams({ lat: PJ.place.lat, lon: PJ.place.lon, timezone: PJ.place.timezone, date: PJ.date });
      const r = await fetch(`${API}/api/panchang?${q}`, { headers: GL_OWNER ? { "x-gl-test": "1" } : {} });
      if (!r.ok) throw new Error();
      const d = await r.json(); if (seq !== pjSeq) return;
      drawPanchang(d); PJ.loaded = true;
    } catch { if (seq !== pjSeq) return; out.innerHTML = `<div class="card"><p class="loading">The Panchang could not be loaded. Please check the internet connection and try again.</p></div>`; }
  }
  function drawPanchang(d) {
    document.getElementById("pj-out").innerHTML = window.GLPanchang.html(d, PJ.place);   // shared with the website (panchang-view.js)
    yourDay();
  }
  const shift = n => { const d = new Date(PJ.date + "T12:00:00"); d.setDate(d.getDate() + n); loadPanchang(d.toISOString().slice(0, 10)); };
  pj.addEventListener("click", e => {
    if (e.target.id === "pj-prev") shift(-1);
    else if (e.target.id === "pj-next") shift(1);
    else if (e.target.id === "pj-today") loadPanchang(todayAt(PJ.place.timezone));
  });
  document.getElementById("pj-day").addEventListener("change", e => { if (e.target.value) loadPanchang(e.target.value); });
  // place search for the panchang (the same town list as the birth form)
  const pjIn = document.getElementById("pj-place"), pjBox = document.getElementById("pj-suggest");
  let pjT = null, pjItems = [];
  pjIn.addEventListener("focus", () => pjIn.select());
  pjIn.addEventListener("input", () => {
    clearTimeout(pjT); const q = pjIn.value.trim();
    if (q.length < 2) { pjBox.classList.remove("open"); return; }
    pjT = setTimeout(async () => {
      try { const r = await fetch(`${API}/api/places?q=${encodeURIComponent(q)}&limit=8`); pjItems = r.ok ? await r.json() : []; } catch { pjItems = []; }
      pjBox.innerHTML = pjItems.length ? pjItems.map((p, i) => `<button type="button" data-i="${i}">${escH(p.name)}<br><small>${escH([p.state, p.country].filter(Boolean).join(", "))}</small></button>`).join("")
        : `<div class="loading" style="padding:.6rem">No match. Try another spelling.</div>`;
      pjBox.classList.add("open");
    }, 180);
  });
  function setPlace(p) {
    PJ.place = { label: p.label, lat: p.lat, lon: p.lon, timezone: p.timezone };
    try { localStorage.setItem("gl-pj-place", JSON.stringify(PJ.place)); } catch {}
    widgetPlace(); if (window.GL_RM_RESCHEDULE) window.GL_RM_RESCHEDULE();
    pjIn.value = p.label; pjBox.classList.remove("open");
    loadPanchang(todayAt(p.timezone));
  }
  pjBox.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    PJ.picked = true;                                   // a town chosen by hand holds until the app is next opened
    setPlace(pjItems[+b.dataset.i]); pjIn.blur();
  });
  // The Panchang follows the phone (Arcchit, 8 Dec 2026): each time the app opens, and when it comes back after
  // 30 minutes or more, it takes the phone's location and shows the nearest town (/api/nearest; the location goes
  // rounded to about 1 km and only the town is kept). Without location permission the last place stays.
  /* Location (18 Dec 2026, Arcchit): on iPhone and iPad the app asks through Capacitor Geolocation, so iOS shows
     "NavGraha" (not "localhost") and offers approximate location (Info.plist NSLocationDefaultAccuracyReduced).
     Android and the website keep the browser's own geolocation. Errors come back with code 1 when permission is refused. */
  window.GL_GET_POSITION = window.GL_GET_POSITION || function (ok, fail, opts) {
    const C = window.Capacitor, G = C && C.getPlatform && C.getPlatform() === "ios" && C.Plugins && C.Plugins.Geolocation;
    if (G) {
      G.getCurrentPosition({ enableHighAccuracy: false, timeout: (opts && opts.timeout) || 15000, maximumAge: (opts && opts.maximumAge) || 0 })
        .then(ok, e => fail && fail({ code: /denied|0003|permission/i.test(String((e && (e.code || e.message)) || "")) ? 1 : 2, message: e && e.message }));
      return true;
    }
    if (!navigator.geolocation) return false;
    navigator.geolocation.getCurrentPosition(ok, fail, opts);
    return true;
  };
  let lastFix = 0;
  function followPhone() {
    lastFix = Date.now();
    window.GL_GET_POSITION(async pos => {
      try {
        const q = new URLSearchParams({ lat: pos.coords.latitude.toFixed(2), lon: pos.coords.longitude.toFixed(2) });
        const r = await fetch(`${API}/api/nearest?${q}`); if (!r.ok) return;
        const p = await r.json();
        if (PJ.picked || document.activeElement === pjIn) return;   // the user is choosing a town; leave it
        if (PJ.place && PJ.place.label === p.label && PJ.place.timezone === p.timezone) return;
        setPlace(p);
      } catch {}
    }, () => {}, { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 });
  }
  followPhone();
  // Use My Location in the place and date sheet (16 Dec 2026): follow the phone again, even after a town was picked by hand
  document.getElementById("pj-here").addEventListener("click", () => { PJ.picked = false; followPhone(); });
  if (CP.App) CP.App.addListener("resume", () => { if (Date.now() - lastFix > 30 * 60 * 1000) { PJ.picked = false; followPhone(); } });
  document.addEventListener("click", e => { if (!e.target.closest("#scr-panchang .place")) pjBox.classList.remove("open"); });

  /* ------------------------------------------------------------ ephemeris (ephemeris-view.js): daily positions for a month, at the Panchang's place */
  const eph = mk("ephemeris", "");
  mk("transit", '<div id="tx-root"></div>');   // the Transit tab (16 Dec 2026)
  let ephOn = false;
  function showEphemeris() {
    if (!window.GLEphemeris) return;
    if (!ephOn) { ephOn = true; window.GLEphemeris.mount(eph, { api: API, headers: GL_OWNER ? { "x-gl-test": "1" } : {}, getPlace: () => PJ.place }); }
    else requestAnimationFrame(() => window.GLEphemeris.refresh());
  }

  /* ------------------------------------------------------------ reminders (1.2): local notifications on the phone,
     scheduled from /api/widget's festivals of the next 45 days at the Panchang's place; rescheduled whenever the
     app opens, the place changes or a switch changes. Settings in Preferences "gl-remind". Ids 7000–7999. */
  const RM = [["ekadashi", "Ekadashi", "Evening before"], ["pradosh", "Pradosh", "Evening before"],
    ["sankashti", "Sankashti Chaturthi", "Evening before"], ["moon", "Purnima and Amavasya", "Evening before"],
    ["festival", "Major Festivals", "Evening before"], ["rahu", "Rahu Kaal", "5 minutes before it starts, today and tomorrow"]];
  const RM_DEF = { ekadashi: true, pradosh: true, sankashti: false, moon: true, festival: true, rahu: false, time: "18:00" };
  const rmKind = f => /^Gauna /.test(f.name) ? "" : /Ekadashi/.test(f.name) ? "ekadashi" : /Pradosh/.test(f.name) ? "pradosh" : /Sankashti/.test(f.name) ? "sankashti"
    : /Purnima|Amavasya/.test(f.name) ? "moon" : f.kind === "festival" && f.major ? "festival" : "";
  let RMS = { ...RM_DEF };
  const rmLoad = async () => { try { if (CP.Preferences) { const r = await CP.Preferences.get({ key: "gl-remind" }); if (r.value) RMS = { ...RM_DEF, ...JSON.parse(r.value) }; } } catch {} };
  const rmSave = () => { try { if (CP.Preferences) CP.Preferences.set({ key: "gl-remind", value: JSON.stringify(RMS) }); } catch {} };
  const WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  async function rmSchedule(ask) {
    const LN = CP.LocalNotifications; if (!LN) return;
    const any = RM.some(([k]) => RMS[k]);
    try {
      let perm = await LN.checkPermissions();
      if (any && perm.display !== "granted" && ask) perm = await LN.requestPermissions();
      const pend = await LN.getPending();
      const old = (pend.notifications || []).filter(n => n.id >= 7000 && n.id < 8000).map(n => ({ id: n.id }));
      if (old.length) await LN.cancel({ notifications: old });
      if (!any || perm.display !== "granted") { rmNote(any && perm.display !== "granted" ? "Notifications are turned off for NavGraha in the phone's Settings." : ""); return; }
      const p = PJ.place;
      const r = await fetch(`${API}/api/widget?lat=${p.lat}&lon=${p.lon}&timezone=${encodeURIComponent(p.timezone)}`, { headers: GL_OWNER ? { "x-gl-test": "1" } : {} });
      if (!r.ok) return;
      const w = await r.json(), out = [], now = Date.now();
      // a wall-clock time at the Panchang's place, as a real instant (the place's offset that day)
      const at = (date, hhmm) => { const guess = new Date(`${date}T${hhmm}:00Z`);
        const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: p.timezone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(guess).map(x => [x.type, x.value]));
        const shown = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute);
        return new Date(guess.getTime() - (shown - guess.getTime())); };
      const prev = d => { const t = new Date(d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() - 1); return t.toISOString().slice(0, 10); };
      for (const day of w.upcoming || []) {
        const items = (day.festivals || []).filter(f => RMS[rmKind(f)]);
        if (!items.length) continue;
        const when = at(prev(day.date), RMS.time || "18:00"); if (when.getTime() <= now) continue;
        const dt = new Date(day.date + "T12:00:00Z"), dname = `${WD[dt.getUTCDay()]} ${dt.getUTCDate()} ${MONS[dt.getUTCMonth()]}`;
        const others = (day.festivals || []).filter(f => !items.includes(f)).map(f => f.name);
        out.push({ id: 7000 + out.length, title: `${items.map(f => f.name).join(" and ")} tomorrow`,
          body: `${dname}${others.length ? `, with ${others.join(" and ")}` : ""}. ${p.label.split(",")[0]}.`, schedule: { at: when } });
        if (out.length >= 40) break;
      }
      if (RMS.rahu) for (const d of w.days || []) {
        const rk = d.rahu_kaal; if (!rk) continue;
        const when = at(rk.start.slice(0, 10), rk.start.slice(11, 16)); when.setMinutes(when.getMinutes() - 5);
        if (when.getTime() > now) out.push({ id: 7900 + out.length, title: "Rahu Kaal in 5 minutes", body: `${GL_T12(rk.start)} – ${GL_T12(rk.end)}, ${p.label.split(",")[0]}.`, schedule: { at: when } });
      }
      if (out.length) await LN.schedule({ notifications: out });
      rmNote(out.length ? `${out.length} reminder${out.length > 1 ? "s" : ""} set for ${p.label.split(",")[0]}.` : "");
    } catch (e) { /* reminders are a convenience: never break the app */ }
  }
  const rmNote = t => { const n = document.getElementById("rm-note"); if (n) n.textContent = t; };
  const MONS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  /* ------------------------------------------------------------ more */
  const LINKS = [
    ["Book a Consultation", "A personal reading of your chart with Griha Lok", `${SITE}/book-online`],
    ["Courses", "Learn Vedic Astrology, Vastu, Numerology and Graphology", `${SITE}/courses`],
    ["Blog", "Articles on Astrology, Vastu and more", `${SITE}/blog`],
    ["Contact", "Write to us or call", `${SITE}/contact`],
    ["Visit grihalok.com", "", SITE]];
  // Consultations and courses (1.3.2, design A chosen by Arcchit, 17 Dec 2026): a consultation card, the courses
  // as cards to swipe, and Blog, Contact and Website as three tiles. Courses as listed on grihalok.com/courses.
  const MI = {
    astro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3" y="3" width="18" height="18"/><path d="M3 3l18 18M21 3L3 21M12 3l9 9-9 9-9-9z"/></svg>',
    vastu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 11l9-7 9 7"/><rect x="6" y="10" width="12" height="10"/><path d="M12 10v10M6 15h12"/></svg>',
    num: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="12" cy="12" r="9"/><path d="M13.5 16.5l1-4.6a2.6 2.6 0 1 0-1.2 1.4"/></svg>',
    graph: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 17c3-8 5-10 6-8s-2 8 1 8 4-9 6-9 1 6 3 6"/><path d="M3 20h18"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    blog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H4zM20 5h-4"/><path d="M20 5v13h-6"/></svg>',
    call: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
    web: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>' };
  const COURSES = [
    ["Mysteries of Panchang", "Vedic Astrology", "cal", "mc-green", "mysteries-of-panchang"],
    ["The Jaimini Code", "Vedic Astrology", "astro", "mc-navy", "jaimini-astrology"],
];  // two courses here, the rest under See All Courses (Arcchit, 17 Dec)
  const moreConsult = () => `<div class="mc-hero card" id="consult-card">
      <small class="mc-kick">Personal Consultation</small>
      <h2>Your Chart, Read by Arcchit</h2>
      <em class="mc-by">Founder of Griha Lok</em>
      <p>A one to one reading for career, marriage, health, home and timing.</p>
      <div class="mc-chips">${[["Vedic Astrology", "astro"], ["Vastu", "vastu"], ["Numerology", "num"], ["Graphology", "graph"]].map(([n, i]) => `<span class="mc-chip">${MI[i]}<span>${n}</span></span>`).join("")}</div>
      <div class="mc-act"><a class="mc-btn" href="${SITE}/book-online">Book a Consultation</a><a class="mc-how" href="${SITE}/book-online">How it works ›</a></div></div>
    <div class="mc-row"><b>Courses</b></div>
    <div class="mc-car mc-two" role="list">${COURSES.map(([n, s, i, c, u]) => `<a role="listitem" class="mc-co ${c}" href="${SITE}/courses/${u}"><span class="mc-big" aria-hidden="true">${MI[i]}</span><span class="mc-ic" aria-hidden="true">${MI[i]}</span><small>${s}</small><b data-noi18n>${n}</b></a>`).join("")}</div>
    <a class="mc-all" href="${SITE}/courses">See All Courses ›</a>
    <div class="mc-trio">${[["Blog", "Articles", "blog", "/blog"], ["Contact", "Write or call", "call", "/contact"], ["Website", "grihalok.com", "web", ""]].map(([t, d, i, u]) => `<a class="mc-tr" href="${SITE}${u}"><span class="mc-ti" aria-hidden="true">${MI[i]}</span><b>${t}</b><span${u ? "" : " data-noi18n"}>${d}</span></a>`).join("")}</div>`;
  mk("more", `${moreConsult()}
    <div class="card" style="margin-top:1rem" id="follow-card"><h3 style="margin-top:0">Follow Griha Lok</h3>
      <ul class="morelist follow">
        <li><a href="https://www.youtube.com/@GrihaLok"><span class="fl-i fl-yt" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.8 15.1V8.9l5.4 3.1-5.4 3.1z"/></svg></span>
          <span class="fl-t"><b>YouTube</b><span>@GrihaLok</span></span><span class="fl-go">Subscribe</span></a></li>
        <li><a href="https://x.com/GrihaLok"><span class="fl-i fl-x" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.78L17.75 3zm-1.08 16.17h1.7L7.4 4.74H5.58l11.09 14.43z"/></svg></span>
          <span class="fl-t"><b>X</b><span>@GrihaLok</span></span><span class="fl-go">Follow</span></a></li>
      </ul></div>
    <div class="card" style="margin-top:1rem"><h3 style="margin-top:0">Share the App</h3>
      <p class="small muted" style="margin-top:0">Know someone who would like to see their birth chart?</p>
      <button type="button" class="btn" id="share-app">Share NavGraha</button></div>
    <!-- More (Arcchit, 18 Dec 2026): consultation and courses first; Chart Style and Language below Share the App -->
    <div class="card" style="margin-top:1rem" id="style-card"><h3 style="margin-top:0">Chart Style</h3>
      <span class="seg" id="style-seg" role="group" aria-label="Chart style">${[["north", "North Indian"], ["south", "South Indian"], ["east", "East Indian"]].map(([k, l]) => `<button type="button" data-cs="${k}">${l}</button>`).join("")}</span>
      <p class="small muted" style="margin-bottom:0">Used for every chart. You can also change it above any chart.</p></div>
    <div class="card" style="margin-top:1rem" id="lang-card"><h3 style="margin-top:0">Language</h3>
      <span class="seg" id="lang-seg" role="group" aria-label="Language" data-noi18n>${((window.GL_I18N && window.GL_I18N.languages) || [["en", "English"]]).map(([k, n]) => `<button type="button" data-l="${k}" lang="${k}">${n}</button>`).join("")}</span></div>
    <div class="card" style="margin-top:1rem" id="widget-card"><h3 style="margin-top:0">Home Screen Widgets</h3>
      <p class="small muted" style="margin-top:0" id="widget-help"></p>
      <div id="widget-style" hidden><label>Widget Background</label>
        <span class="seg" role="group" aria-label="Widget background"><button type="button" data-w="card">Card</button><button type="button" data-w="clear-light">Clear, Light Text</button><button type="button" data-w="clear-dark">Clear, Dark Text</button></span>
        <label style="margin-top:.8rem" for="widget-bird">Pancha Pakshi Bird</label>
        <select id="widget-bird"><option value="">Not chosen</option><option>Vulture</option><option>Owl</option><option>Crow</option><option>Cock</option><option>Peacock</option></select>
        <p class="small muted" style="margin-bottom:0">Your birth bird is shown on the Pancha Pakshi tab of your chart.</p></div></div>
    <div class="card" style="margin-top:1rem" id="remind-card"><h3 style="margin-top:0">Reminders</h3>
      <p class="small muted" style="margin-top:0">A notification on the evening before, for the place chosen on the Panchang screen.</p>
      <div class="rm-list">${RM.map(([k, t, s]) => `<label class="rm-row"><span><b>${t}</b><small>${s}</small></span><input type="checkbox" data-rm="${k}"></label>`).join("")}</div>
      <label class="rm-time" for="rm-time">Evening reminders at <input type="time" id="rm-time" value="18:00"></label>
      <p class="small muted" id="rm-note" style="margin-bottom:0"></p></div>
    <div class="card" style="margin-top:1rem"><h3 style="margin-top:0">About</h3>
      <p class="small" style="margin-top:0">Charts are calculated with the Swiss Ephemeris (© Astrodienst AG), Lahiri (Chitrapaksha) ayanamsa, true nodes and whole-sign houses. Birth details are used only to calculate the chart and are not stored on our server.</p>
      <ul class="morelist small"><li><a href="${SITE}/privacy"><b>Privacy Policy</b></a></li><li><a href="${SITE}/terms"><b>Terms of Use</b></a></li>
      <li><a href="https://github.com/grihalok/birth-chart"><b>Source Code</b><span>GNU AGPL v3</span></a></li></ul>
      <p class="small muted" id="app-ver" style="margin-bottom:0"></p></div>`);
  const styleSeg = document.getElementById("style-seg");
  const markStyle = () => { let v = "north"; try { v = localStorage.getItem("gl-style") || "north"; } catch {} styleSeg.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.cs === v)); };
  markStyle();
  styleSeg.addEventListener("click", e => { const b = e.target.closest("[data-cs]"); if (!b || !window.GL_SET_STYLE) return; window.GL_SET_STYLE(b.dataset.cs); markStyle(); });
  document.addEventListener("change", e => { if (e.target.matches && e.target.matches("[data-style-sel]")) setTimeout(markStyle); });
  /* the grouped chart tabs stick just under the app header */
  const setAh = () => { const h = document.querySelector(".apphead"); if (h) document.documentElement.style.setProperty("--ah", h.offsetHeight + "px"); };
  setAh(); addEventListener("resize", setAh);
  /* iPhone Duo closed (Arcchit, 18 Dec 2026): iOS keeps a wide strip down the right for the camera and the time;
     upright, the tabs go into that strip below the time instead of along the bottom. */
  const setSideStrip = () => {
    const pr = document.createElement("div"); pr.style.cssText = "position:fixed;visibility:hidden;padding-right:var(--sar)";
    document.body.appendChild(pr); const sar = parseFloat(getComputedStyle(pr).paddingRight) || 0; pr.remove();
    document.body.classList.toggle("sar-wide", sar >= 40 && innerHeight > innerWidth);
  };
  // iOS reports the safe-area insets only after the first layout, so look again once the page has settled
  setSideStrip(); addEventListener("resize", setSideStrip); addEventListener("orientationchange", () => setTimeout(setSideStrip, 300));
  addEventListener("load", setSideStrip); [150, 600, 1500].forEach(t => setTimeout(setSideStrip, t));
  if (window.visualViewport) visualViewport.addEventListener("resize", setSideStrip);
  /* slim chart header: round icon buttons */
  const ico = { edit: '<path d="M4 20h4L19 9l-4-4L4 16z M14 6l4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    another: '<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    pdf: '<path d="M12 4v11m-5-5 5 5 5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' };
  [[".who .edit", "edit", "Edit details"], [".who .another", "another", "New chart"], ["#dl-pdf", "pdf", "PDF report"]].forEach(([q, k, l]) => {
    const b = document.querySelector(q); if (!b) return;
    b.classList.add("ib"); b.setAttribute("aria-label", l); b.title = l;
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ico[k]}</svg>`;
  });
  document.getElementById("share-app").addEventListener("click", async () => {
    const text = "Cast your Vedic birth chart with NavGraha by Griha Lok: Rashi, Navamsa, all Divisional Charts, Dashas, Transits and a PDF Report.";
    // one link for both stores (24 Dec 2026): the server sends iPhones to the App Store and Android phones to Google Play
    const url = window.GL_GET_URL;
    try { if (CP.Share) await CP.Share.share({ title: "NavGraha by Griha Lok", text, url, dialogTitle: "Share NavGraha" }); else if (navigator.share) await navigator.share({ title: "NavGraha by Griha Lok", text, url }); } catch {}
  });
  // themes were taken out (Arcchit, 17 Dec 2026): anyone who picked one goes back to Cream and Navy
  try { localStorage.removeItem("gl-theme"); } catch {}
  // language: the whole app, the Android widgets and the PDF report (static/i18n.js)
  {
    const seg = document.getElementById("lang-seg");
    const cur = () => (window.GL_I18N && window.GL_I18N.lang) || "en";
    const mark = () => seg.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.l === cur()));
    const share = () => { try { if (CP.Preferences) CP.Preferences.set({ key: "widget-lang", value: cur() }); } catch {} };
    mark(); share();
    seg.addEventListener("click", e => {
      const b = e.target.closest("button[data-l]"); if (!b || !window.GL_I18N) return;
      window.GL_I18N.set(b.dataset.l); mark(); share();
    });
  }
  // widgets: Android takes its background from here; iPhone widgets have their own Edit menu
  {
    const plat = window.Capacitor && window.Capacitor.getPlatform ? window.Capacitor.getPlatform() : "web";
    const help = document.getElementById("widget-help");
    if (plat === "ios") {
      help.textContent = "Add NavGraha widgets from the home screen: touch and hold an empty spot, tap Edit, then Add Widget. To choose a widget's place, a clear background or the Pancha Pakshi bird, touch and hold the widget and tap Edit Widget. Your birth bird is shown on the Pancha Pakshi tab of your chart.";
    } else if (plat === "android") {
      help.textContent = "Add NavGraha widgets from the home screen: touch and hold an empty spot and tap Widgets. They show the Panchang for the place chosen on the Panchang screen.";
      const box = document.getElementById("widget-style");
      box.hidden = false;
      const mark = v => box.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.w === v));
      mark("card");
      if (CP.Preferences) CP.Preferences.get({ key: "widget-style" }).then(r => mark(r.value || "card")).catch(() => {});
      box.addEventListener("click", e => {
        const b = e.target.closest("button[data-w]"); if (!b) return;
        mark(b.dataset.w);
        try { if (CP.Preferences) CP.Preferences.set({ key: "widget-style", value: b.dataset.w }); } catch {}
      });
      const sel = document.getElementById("widget-bird");
      if (CP.Preferences) CP.Preferences.get({ key: "widget-bird" }).then(r => { sel.value = r.value || ""; }).catch(() => {});
      sel.addEventListener("change", () => { try { if (CP.Preferences) CP.Preferences.set({ key: "widget-bird", value: sel.value }); } catch {} });
    } else document.getElementById("widget-card").hidden = true;
  }
  // reminders: switches in More; scheduled on the phone (a browser preview just hides the card)
  {
    const card = document.getElementById("remind-card");
    if (!CP.LocalNotifications) card.hidden = true;
    else {
      const boxes = card.querySelectorAll("[data-rm]"), time = document.getElementById("rm-time");
      rmLoad().then(() => { boxes.forEach(b => { b.checked = !!RMS[b.dataset.rm]; }); time.value = RMS.time || "18:00"; rmSchedule(false); });
      card.addEventListener("change", e => {
        if (e.target.matches("[data-rm]")) RMS[e.target.dataset.rm] = e.target.checked;
        else if (e.target === time && time.value) RMS.time = time.value;
        else return;
        rmSave(); rmSchedule(true);
      });
      window.GL_RM_RESCHEDULE = () => rmSchedule(false);
    }
  }
  if (CP.App) CP.App.getInfo().then(i => { document.getElementById("app-ver").textContent = `Version ${i.version} (${i.build})`; }).catch(() => {});

  /* ------------------------------------------------------------ Android back button */
  if (CP.App) CP.App.addListener("backButton", () => {
    const sug = document.querySelector(".suggest.open");
    if (sug) { sug.classList.remove("open"); return; }
    if (window.scrollY > 200) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    if (current !== "panchang") { go("panchang"); return; }   // the Panchang is the home screen
    CP.App.exitApp();
  });
  /* ------------------------------------------------------------ Rating request (1.2.1)
     Asks once for a store rating through the system's own sheet (Apple's SKStoreReviewController, Google's
     in-app review), only for people who use the app: opened on 5 different days, at least 7 days after the
     first open, never in the first 40 seconds of a session, and at most once in 120 days. Apple itself shows
     the sheet at most 3 times a year and may decide not to show it. Kept in Preferences "gl-review". */
  (function askForRating() {
    const IR = CP.InAppReview; if (!IR || !CP.Preferences) return;
    let pending = false;
    const day = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
    const tick = async () => {
      try {
        const r = await CP.Preferences.get({ key: "gl-review" });
        const st = r.value ? JSON.parse(r.value) : { first: Date.now(), days: [], asked: 0 };
        const t = day(); if (!st.days.includes(t)) st.days = [...st.days, t].slice(-10);
        await CP.Preferences.set({ key: "gl-review", value: JSON.stringify(st) });
        const DAY = 86400000;
        if (st.days.length < 5 || Date.now() - st.first < 7 * DAY || Date.now() - (st.asked || 0) < 120 * DAY) return;
        if (pending) return; pending = true;
        setTimeout(async () => {
          pending = false;
          if (document.hidden) return;
          st.asked = Date.now();
          try { await CP.Preferences.set({ key: "gl-review", value: JSON.stringify(st) }); await IR.requestReview(); } catch {}
        }, 40000);
      } catch {}
    };
    tick();
    if (CP.App) CP.App.addListener("resume", tick);
  })();

  /* ------------------------------------------------------------ Update card (1.4.1, Arcchit, 24 Dec 2026, option A)
     When the store has a newer NavGraha than this one (the engine's /api/version, from engine/app_release.json),
     a card slides up once, a few seconds after the app opens on the Panchang: what is new, Update on the App Store
     or Google Play, and Later. Later keeps it away for 3 days for that version. Never while another sheet is open. */
  const newer = (a, b) => { const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number);
    for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
  async function updateCard() {
    try {
      const plat = CP.App && window.Capacitor.getPlatform ? window.Capacitor.getPlatform() : "";
      const mine = window.GL_APP_VER, api = (window.GL_API || "").replace(/\/$/, "");
      if (!mine || !/^(ios|android)$/.test(plat)) return;
      const r = await fetch(`${api}/api/version`); if (!r.ok) return;
      const st = ((await r.json()).apps || {})[plat];
      if (!st || !newer(st.version, mine)) return;
      let snooze = {}; try { snooze = JSON.parse(localStorage.getItem("gl-upd") || "{}"); } catch {}
      if (snooze.v === st.version && Date.now() < snooze.until) return;
      if (current !== "panchang" || document.querySelector(".yd-shade")) return;
      const hi = !!(window.GL_I18N && window.GL_I18N.lang === "hi"), store = plat === "ios" ? "App Store" : "Google Play";
      const T = hi ? { eye: "नया संस्करण", h: `NavGraha ${st.version} आ गया है`, p: `${store} पर नया संस्करण तैयार है।`, b: `${store} पर अपडेट करें`,
          l: "बाद में", v: `आपके पास ${mine} है। आपकी सहेजी कुंडलियाँ वैसी ही रहेंगी।` }
        : { eye: "UPDATE AVAILABLE", h: `NavGraha ${st.version} Is Here`, p: `A new version is ready on ${plat === "ios" ? "the " : ""}${store}.`,
          b: `Update on ${plat === "ios" ? "the " : ""}${store}`, l: "Later", v: `You have ${mine}. Your saved charts stay as they are.` };
      const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
      const items = ((st.new || {})[hi ? "hi" : "en"] || []).map(t => `<li>${esc(t)}</li>`).join("");
      const shade = document.createElement("div"); shade.className = "yd-shade upd-shade"; shade.setAttribute("data-noi18n", "");
      shade.innerHTML = `<div class="yd-sheet upd-sheet${plat === "android" ? " and" : ""}" role="dialog" aria-label="${esc(T.h)}"><div class="upd-grab"></div>
        <img class="upd-icon" src="static/app-share-icon.png" alt=""><div class="upd-eye">${T.eye}</div><h2>${esc(T.h)}</h2><div class="upd-rule"></div>
        <p>${esc(T.p)}</p>${items ? `<ul class="upd-new">${items}</ul>` : ""}
        <button type="button" class="upd-go" data-upd="go">${esc(T.b)}</button><button type="button" class="upd-later" data-upd="later">${T.l}</button>
        <div class="upd-ver">${esc(T.v)}</div></div>`;
      document.body.appendChild(shade);
      const later = () => { try { localStorage.setItem("gl-upd", JSON.stringify({ v: st.version, until: Date.now() + 3 * 86400000 })); } catch {} shade.remove(); };
      shade.addEventListener("click", e => {
        const a = e.target.closest("[data-upd]");
        if (e.target === shade || (a && a.dataset.upd === "later")) later();
        else if (a && a.dataset.upd === "go") { later(); openExternal(st.url); }
      });
    } catch {}
  }
  setTimeout(updateCard, 3000);

  { let o = ""; try { o = sessionStorage.getItem("gl-open") || ""; sessionStorage.removeItem("gl-open"); } catch {}
    go(o === "more" ? "more" : "panchang"); }   // the app opens on today's Panchang

  /* ------------------------------------------------------------ Links into the app (1.2.1)
     navgraha://panchang, navgraha://panchang?date=YYYY-MM-DD, navgraha://chart, navgraha://ephemeris,
     navgraha://saved, navgraha://more. Used by App Store in-app events (e.g. Makar Sankranti opens the
     Panchang on 15 Jan 2027). iPhone: CFBundleURLTypes in ios.yml; Android: intent filter in android.yml. */
  /* Hora alerts (1.3.2): the Horas Ahead widget opens navgraha://alerts when NavGraha may not send notifications yet.
     Ask once, then say what happens next. The alerts themselves are set from the widget. */
  async function allowHoraAlerts() {
    go("more");
    const LN = CP.LocalNotifications, note = document.getElementById("rm-note");
    const say = t => { if (note) { note.textContent = t; const c = document.getElementById("remind-card"); if (c) c.scrollIntoView({ block: "center" }); } };
    if (!LN) return;
    try {
      let p = await LN.checkPermissions();
      if (p.display !== "granted") p = await LN.requestPermissions();
      say(p.display === "granted"
        ? (window.GL_I18N && window.GL_I18N.lang === "hi" ? "होरा अलर्ट चालू हैं। विजेट पर किसी होरा को टैप करें, वह आरंभ होने पर सूचना मिलेगी।" : "Hora alerts are on. Tap a hora on the Horas Ahead widget to be told when it begins.")
        : (window.GL_I18N && window.GL_I18N.lang === "hi" ? "फ़ोन की सेटिंग्स में NavGraha के लिए सूचनाएँ बंद हैं।" : "Notifications are turned off for NavGraha in the phone's Settings."));
    } catch {}
  }
  const openLink = url => {
    const m = /^navgraha:\/\/([a-z]+)\/?(?:\?(.*))?$/i.exec(url || ""); if (!m) return;
    const scr = m[1].toLowerCase();
    if (scr === "alerts") { allowHoraAlerts(); return; }
    if (!SUB[scr]) return;
    const date = new URLSearchParams(m[2] || "").get("date");
    go(scr);
    if (scr === "panchang" && date && /^\d{4}-\d{2}-\d{2}$/.test(date)) loadPanchang(date);
  };
  if (CP.App) {
    CP.App.addListener("appUrlOpen", e => openLink(e && e.url));
    if (CP.App.getLaunchUrl) CP.App.getLaunchUrl().then(r => { if (r && r.url) openLink(r.url); }).catch(() => {});
  }
  if (CP.SplashScreen) setTimeout(() => CP.SplashScreen.hide(), 150);
})();
