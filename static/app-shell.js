/* Griha Lok phone app: the screens around the birth chart calculator.
   Loaded only in the app build (app/build-www.mjs), after app.js. The website never loads this file.
   Native features come from Capacitor plugins through window.Capacitor.Plugins (no build step). */
"use strict";
(function () {
  const CP = (window.Capacitor && window.Capacitor.Plugins) || {};
  const SITE = "https://www.grihalok.com";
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
    more: '<circle cx="5" cy="12" r="1.9" fill="currentColor"/><circle cx="12" cy="12" r="1.9" fill="currentColor"/><circle cx="19" cy="12" r="1.9" fill="currentColor"/>'
  };
  const TABS = [["panchang", "Panchang"], ["chart", "Chart"], ["saved", "Saved"], ["more", "More"]];
  const head = document.createElement("header");
  head.className = "apphead";
  head.innerHTML = `<div class="ah-brand"><img src="static/app-logo.png" alt="Griha Lok" width="120" height="31"></div><div class="ah-sub" id="ah-sub">Vedic Birth Chart</div>`;
  document.body.prepend(head);
  const main = document.querySelector("main");
  main.id = "scr-chart"; main.classList.add("scr", "on");
  const note = document.querySelector(".calcnote"); if (note) main.appendChild(note);   // the calculation note belongs to the chart screen
  const mk = (id, html) => { const s = document.createElement("section"); s.id = `scr-${id}`; s.className = "scr wrap"; s.innerHTML = html; main.after(s); return s; };
  const nav = document.createElement("nav");
  nav.className = "appnav";
  nav.innerHTML = TABS.map(([k, l]) => `<button type="button" data-scr="${k}" class="${k === "chart" ? "on" : ""}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg><span>${l}</span></button>`).join("");
  document.body.appendChild(nav);
  const SUB = { chart: "Vedic Birth Chart", saved: "Saved Charts", panchang: "Daily Panchang", more: "More from Griha Lok" };
  let current = "chart";
  function go(k) {
    current = k;
    document.querySelectorAll(".scr").forEach(s => s.classList.toggle("on", s.id === `scr-${k}`));
    nav.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.scr === k));
    document.getElementById("ah-sub").textContent = SUB[k];
    if (k === "saved") drawSaved();
    if (k === "panchang" && !PJ.loaded) loadPanchang();
    window.scrollTo(0, 0);
    if (k === "chart") requestAnimationFrame(() => { if (typeof fitOv === "function") fitOv(); });
  }
  nav.addEventListener("click", e => { const b = e.target.closest("button"); if (b) go(b.dataset.scr); });

  /* "Cast another chart": back to an empty form */
  const another = document.querySelector(".another");
  if (another) another.addEventListener("click", e => {
    e.preventDefault(); e.stopPropagation();
    document.getElementById("birth").reset(); place = null;
    const pi = document.getElementById("placeinfo"); if (pi) pi.textContent = "";
    document.getElementById("result").hidden = true;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, true);

  /* ------------------------------------------------------------ share the PDF report (and any file) */
  const toB64 = blob => new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = bad; r.readAsDataURL(blob); });
  window.GL_SAVE_FILE = async (blob, name) => {
    if (!CP.Filesystem || !CP.Share) {                          // preview in a browser: plain download
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); return;
    }
    const w = await CP.Filesystem.writeFile({ path: name, data: await toB64(blob), directory: "CACHE" });
    try { await CP.Share.share({ title: name.replace(/\.pdf$/, ""), files: [w.uri], dialogTitle: "Share the PDF report" }); }
    catch (err) { if (!/cancel/i.test(String(err && err.message))) throw err; }
  };

  /* ------------------------------------------------------------ saved charts (kept only on this phone) */
  const KEY = "gl-saved";
  const loadAll = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
  const saveAll = a => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch {} };
  window.GL_ON_CHART = c => {
    const [date, time] = c.birth_local.split(" ");
    const inp = c.input || {};
    const rec = { name: c.name === "Chart" ? "" : c.name, date, time, place: inp.place || "", lat: +c.lat, lon: +c.lon,
      timezone: inp.timezone && inp.timezone !== "entered by hand" ? inp.timezone : null,
      utc_offset: inp.timezone === "entered by hand" ? +c.tz : null, saved: new Date().toISOString(),
      lagna: (c.positions.find(p => p.body === "Ascendant") || {}).sign || "", moon: (c.positions.find(p => p.body === "Moon") || {}).sign || "" };
    const id = `${rec.date} ${rec.time} ${rec.lat.toFixed(3)} ${rec.lon.toFixed(3)}`;
    const all = loadAll(), prev = all.find(x => x.id === id);
    if (prev && prev.name && !rec.name) rec.name = prev.name;      // reopening a saved chart keeps its name
    const rest = all.filter(x => x.id !== id);
    rest.unshift(Object.assign({ id }, rec));
    const all2 = rest;
    saveAll(all2.slice(0, 200));
  };
  const nice = d => { const [y, m, dd] = d.split("-"); return `${+dd} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][+m - 1]} ${y}`; };
  const escH = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const saved = mk("saved", "");
  function drawSaved(filter = (document.getElementById("sv-q") || {}).value || "") {
    const all = loadAll(), q = filter.trim().toLowerCase();
    const list = q ? all.filter(x => `${x.name} ${x.place}`.toLowerCase().includes(q)) : all;
    saved.innerHTML = `<div class="card"><h2>Saved Charts</h2>
      <p class="note" style="margin-top:-.4rem">Every chart you cast is kept here, on this phone only. Nothing is sent to Griha Lok.</p>
      ${all.length > 5 ? `<input id="sv-q" type="search" placeholder="Search by name or place" value="${escH(filter)}" style="margin-bottom:.8rem">` : ""}
      ${list.length ? `<ul class="svlist">${list.map(x => `<li data-id="${escH(x.id)}"><button type="button" class="sv-open"><b>${escH(x.name || "Unnamed chart")}</b>
        <span>${nice(x.date)} · ${escH(x.time.slice(0, 5))} · ${escH(x.place.split(",")[0])}</span>
        ${x.lagna ? `<span class="sv-k">Lagna ${escH(x.lagna)} · Moon ${escH(x.moon)}</span>` : ""}</button>
        <button type="button" class="sv-del" aria-label="Delete">✕</button></li>`).join("")}</ul>`
        : `<p class="muted" style="text-align:center;padding:1.4rem 0">${all.length ? "No chart matches that search." : "Charts you cast will appear here."}</p>`}</div>`;
    const qi = document.getElementById("sv-q");
    if (qi) { qi.oninput = () => { const v = qi.value, pos = qi.selectionStart; drawSaved(v); const n = document.getElementById("sv-q"); n.focus(); n.setSelectionRange(pos, pos); }; }
  }
  saved.addEventListener("click", e => {
    const li = e.target.closest("li[data-id]"); if (!li) return;
    const all = loadAll(), rec = all.find(x => x.id === li.dataset.id); if (!rec) return;
    if (e.target.closest(".sv-del")) {
      if (confirm(`Delete the chart${rec.name ? " of " + rec.name : ""} from this phone?`)) { saveAll(all.filter(x => x.id !== rec.id)); drawSaved(); }
      return;
    }
    openSaved(rec);
  });
  function openSaved(r) {
    document.getElementById("f-name").value = r.name || "";
    document.getElementById("f-date").value = r.date; document.getElementById("f-time").value = r.time;
    document.getElementById("f-place").value = r.place; document.getElementById("f-lat").value = r.lat; document.getElementById("f-lon").value = r.lon;
    document.getElementById("f-off").value = r.utc_offset ?? "";
    place = r.timezone ? { label: r.place, lat: r.lat, lon: r.lon, timezone: r.timezone } : null;
    go("chart");
    document.getElementById("birth").requestSubmit();
  }

  /* ------------------------------------------------------------ daily panchang */
  const PJ = { loaded: false, place: null, date: null };
  try { PJ.place = JSON.parse(localStorage.getItem("gl-pj-place") || "null"); } catch {}
  if (!PJ.place) PJ.place = { label: "New Delhi, Delhi, India", lat: 28.6139, lon: 77.209, timezone: "Asia/Kolkata" };
  const pj = mk("panchang", `<div class="card pj-tools">
      <div class="place"><label for="pj-place">Place</label><input id="pj-place" autocomplete="off" value="${escH(PJ.place.label)}"><div class="suggest" id="pj-suggest"></div></div>
      <div class="pj-date"><button type="button" class="btn ghost" id="pj-prev" aria-label="Previous day">‹</button>
        <input type="date" id="pj-day"><button type="button" class="btn ghost" id="pj-next" aria-label="Next day">›</button>
        <button type="button" class="btn ghost" id="pj-today">Today</button></div></div>
    <div id="pj-out"><p class="loading">Working out the Panchang…</p></div>`);
  const todayAt = tz => { try { return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()); } catch { return todayISO(); } };
  const hm = s => s ? s.slice(11, 16) : "—";
  const dayOf = (s, d) => s && s.slice(0, 10) !== d ? ` <span class="muted small">(${nice(s.slice(0, 10)).replace(/ \d{4}$/, "")})</span>` : "";
  async function loadPanchang(date) {
    PJ.date = date || PJ.date || todayAt(PJ.place.timezone);
    document.getElementById("pj-day").value = PJ.date;
    const out = document.getElementById("pj-out");
    out.innerHTML = `<p class="loading">Working out the Panchang…</p>`;
    try {
      const q = new URLSearchParams({ lat: PJ.place.lat, lon: PJ.place.lon, timezone: PJ.place.timezone, date: PJ.date });
      const r = await fetch(`${API}/api/panchang?${q}`, { headers: GL_OWNER ? { "x-gl-test": "1" } : {} });
      if (!r.ok) throw new Error();
      drawPanchang(await r.json()); PJ.loaded = true;
    } catch { out.innerHTML = `<div class="card"><p class="loading">The Panchang could not be loaded. Please check the internet connection and try again.</p></div>`; }
  }
  const nowAt = tz => { try { const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`; } catch { return ""; } };
  const QCOL = { best: "#a16207", good: "#3f6b38", neutral: "#3d4b6d", bad: "#a2492f" };
  const GL = { Sun: "☉", Moon: "☽", Mars: "♂", Mercury: "☿", Jupiter: "♃", Venus: "♀", Saturn: "♄" };
  function drawPanchang(d) {
    const now = nowAt(PJ.place.timezone), isNow = w => w && now && w.start <= now && now < w.end;
    const until = x => x.beyond ? "beyond the next sunrise" : `until ${hm(x.end)}${dayOf(x.end, d.date)}`;
    const tile = (badge, col, title, rows) => `<div class="jt pj-t"><span class="jbadge" style="color:${col};border-color:${col}">${badge}</span><div class="jt-n">${title}</div>
      <div class="jt-g"><b>${escH(rows[0].name)}</b></div><div class="jt-m">${until(rows[0])}</div>
      ${rows.slice(1).map(x => `<div class="pj-next">then <b>${escH(x.name)}</b> ${until(x).replace(/^until/, "until")}</div>`).join("")}</div>`;
    const simple = (badge, col, title, val, sub) => `<div class="jt pj-t"><span class="jbadge" style="color:${col};border-color:${col}">${badge}</span><div class="jt-n">${title}</div>
      <div class="jt-g"><b>${val}</b></div><div class="jt-m">${sub}</div></div>`;
    const span = w => `${hm(w.start)} – ${hm(w.end)}${w.end.slice(0, 10) !== d.date && w.start.slice(0, 10) !== w.end.slice(0, 10) ? ' <span class="muted small">(next day)</span>' : w.start.slice(0, 10) !== d.date ? ' <span class="muted small">(' + nice(w.start.slice(0, 10)).replace(/ \d{4}$/, "") + ")</span>" : ""}`;
    const win = (t, w, cls, note) => w ? `<div class="pj-win ${cls}${isNow(w) ? " now" : ""}"><span class="pj-wn">${t}${note ? `<small>${note}</small>` : ""}</span><b>${span(w)}</b>${isNow(w) ? '<i class="pj-now">Now</i>' : ""}</div>` : "";
    const many = (t, arr, cls) => (arr || []).map(w => win(t, w, cls, `for ${escH(w.nakshatra)}`)).join("");
    const ch = d.choghadiya, cRows = arr => `<div class="pj-chog">${arr.map(c => `<div class="pj-c q-${c.quality}${isNow(c) ? " now" : ""}">
      <span class="pj-cg" style="color:${QCOL[c.quality]};border-color:${QCOL[c.quality]}">${GL[c.lord]}</span>
      <span class="pj-cn"><b>${c.name}</b><small>${c.quality === "best" ? "Most auspicious" : c.quality === "good" ? "Auspicious" : c.quality === "neutral" ? "Neutral" : "Avoid"}</small></span>
      <span class="pj-ct">${hm(c.start)} – ${hm(c.end)}</span>${isNow(c) ? '<i class="pj-now">Now</i>' : ""}</div>`).join("")}</div>`;
    const night = now >= d.sunset && now < d.next_sunrise;
    if (window._it && !window._it.chog && night) window._it.chog = "night";
    if (window._it && !window._it.hor && night) window._it.hor = "night";
    const hRows = arr => `<div class="pj-chog">${arr.map(h => `<div class="pj-c pj-h${isNow(h) ? " now" : ""}">
      <span class="pj-cg" style="color:${PCOL[h.lord]};border-color:${PCOL[h.lord]}">${GL[h.lord]}</span>
      <span class="pj-cn"><b style="color:${PCOL[h.lord]}">${h.lord}</b><small>${nth(h.number)} hora</small></span>
      <span class="pj-ct">${hm(h.start)} – ${hm(h.end)}</span>${isNow(h) ? '<i class="pj-now">Now</i>' : ""}</div>`).join("")}</div>`;
    document.getElementById("pj-out").innerHTML = `
      <div class="card pj-head"><div class="pj-day">${escH(d.weekday)}, ${nice(d.date)}</div>
        <div class="pj-sub">${escH(d.vara)} · ${escH(d.paksha)} Paksha · ${escH(d.month_purnimanta)} (Purnimanta) / ${escH(d.month_amanta)} (Amanta)</div>
        <div class="jchips pj-chips"><span class="jchip">Vikram Samvat ${d.vikram_samvat}</span><span class="jchip">Saka ${d.saka_samvat}</span>
        <span class="jchip">${escH(d.ritu)} Ritu</span><span class="jchip">${escH(d.ayana)}</span></div></div>
      <div class="card pj-sun">
        <div><span class="pj-si" style="color:#c2410c">☀</span><span class="k">Sunrise</span><b>${hm(d.sunrise)}</b></div>
        <div><span class="pj-si" style="color:#c2410c">☀</span><span class="k">Sunset</span><b>${hm(d.sunset)}</b></div>
        <div><span class="pj-si" style="color:#3f6ea8">☽</span><span class="k">Moonrise</span><b>${hm(d.moonrise)}</b></div>
        <div><span class="pj-si" style="color:#3f6ea8">☽</span><span class="k">Moonset</span><b>${hm(d.moonset)}</b></div></div>

      <div class="card"><h2>Panchang</h2><div class="jtiles pj-tiles">
        ${tile("Ti", "#a97c2f", "Tithi", d.tithi)}${tile("Nk", "#3f6ea8", "Nakshatra", d.nakshatra)}
        ${tile("Yo", "#15803d", "Yoga", d.yoga)}${tile("Ka", "#be185d", "Karana", d.karana)}
        ${simple("Va", PCOL[d.vara_lord] || "#2E3A56", "Vara", escH(d.vara), `Lord <b style="color:${PCOL[d.vara_lord] || "inherit"}">${escH(d.vara_lord)}</b>`)}
        ${simple("Mo", "#3f6ea8", "Moon Sign", escH(d.moon_sign), `Sun in <b style="color:#c2410c">${escH(d.sun_sign)}</b>`)}</div></div>
      <div class="grid2 pj-times">
        <div class="card pj-good"><h2>Auspicious Times</h2>
          ${win("Brahma Muhurta", d.brahma_muhurta, "good")}${win("Abhijit Muhurta", d.abhijit, "good")}${win("Vijaya Muhurta", d.vijaya_muhurta, "good")}
          ${many("Amrit Kalam", d.amrit_kalam, "good")}${win("Nishita Muhurta", d.nishita_muhurta, "good")}</div>
        <div class="card pj-bad"><h2>Inauspicious Times</h2>
          ${win("Rahu Kaal", d.rahu_kaal, "bad")}${win("Yamaganda", d.yamaganda, "bad")}${win("Gulika Kaal", d.gulika, "bad")}
          ${(d.dur_muhurta || []).map(w => win("Dur Muhurta", w, "bad", w.start >= d.sunset ? "at night" : "")).join("")}
          ${many("Varjyam", d.varjyam, "bad")}
          <div class="pj-win bad"><span class="pj-wn">Disha Shool<small>avoid setting out towards</small></span><b>${escH(d.disha_shool)}</b></div></div></div>
      <div class="card"><h2>Hora</h2>${d.hora && d.hora.vara !== d.vara ? `<p class="note" style="margin-top:-.4rem">Before today's sunrise the night horas of ${escH(d.hora.vara)} are still running.</p>` : ""}${d.hora ? horaStrip(d.hora) : ""}
        ${d.horas ? itabs("hor", [["day", "Day Horas", hRows(d.horas.day)], ["night", "Night Horas", hRows(d.horas.night)]]) : ""}</div>
      <div class="card"><h2>Choghadiya</h2>${itabs("chog", [["day", "Day", cRows(ch.day)], ["night", "Night", cRows(ch.night)]])}</div>
      <p class="note" style="text-align:center">For ${escH(PJ.place.label)}. Times in local time; the day runs from sunrise to the next sunrise. Swiss Ephemeris, Lahiri ayanamsa.</p>`;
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
  pjBox.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const p = pjItems[+b.dataset.i];
    PJ.place = { label: p.label, lat: p.lat, lon: p.lon, timezone: p.timezone };
    try { localStorage.setItem("gl-pj-place", JSON.stringify(PJ.place)); } catch {}
    pjIn.value = p.label; pjBox.classList.remove("open"); pjIn.blur();
    loadPanchang(todayAt(p.timezone));
  });
  document.addEventListener("click", e => { if (!e.target.closest("#scr-panchang .place")) pjBox.classList.remove("open"); });

  /* ------------------------------------------------------------ more */
  const LINKS = [
    ["Book a Consultation", "A personal reading of your chart with Griha Lok", `${SITE}/book-online`],
    ["Courses", "Learn Vedic astrology, Vastu, numerology and graphology", `${SITE}/courses`],
    ["Blog", "Articles on astrology, Vastu and more", `${SITE}/blog`],
    ["Contact", "Write to us or call", `${SITE}/contact`],
    ["Visit grihalok.com", "", SITE]];
  mk("more", `<div class="card"><ul class="morelist">${LINKS.map(([t, d, u]) => `<li><a href="${u}"><b>${t}</b>${d ? `<span>${d}</span>` : ""}</a></li>`).join("")}</ul></div>
    <div class="card" style="margin-top:1rem"><h3 style="margin-top:0">Share the App</h3>
      <p class="small muted" style="margin-top:0">Know someone who would like to see their birth chart?</p>
      <button type="button" class="btn" id="share-app">Share Griha Lok</button></div>
    <div class="card" style="margin-top:1rem"><h3 style="margin-top:0">About</h3>
      <p class="small" style="margin-top:0">Charts are calculated with the Swiss Ephemeris (© Astrodienst AG), Lahiri (Chitrapaksha) ayanamsa, true nodes and whole-sign houses. Birth details are used only to calculate the chart and are not stored on our server.</p>
      <ul class="morelist small"><li><a href="${SITE}/privacy"><b>Privacy Policy</b></a></li><li><a href="${SITE}/terms"><b>Terms of Use</b></a></li>
      <li><a href="https://github.com/grihalok/birth-chart"><b>Source Code</b><span>GNU AGPL v3</span></a></li></ul>
      <p class="small muted" id="app-ver" style="margin-bottom:0"></p></div>`);
  document.getElementById("share-app").addEventListener("click", async () => {
    const text = "Cast your Vedic birth chart with the Griha Lok app: Rashi, Navamsa, all divisional charts, dashas, transits and a PDF report.";
    const url = "https://play.google.com/store/apps/details?id=com.grihalok.app";
    try { if (CP.Share) await CP.Share.share({ title: "Griha Lok", text, url, dialogTitle: "Share Griha Lok" }); else if (navigator.share) await navigator.share({ title: "Griha Lok", text, url }); } catch {}
  });
  if (CP.App) CP.App.getInfo().then(i => { document.getElementById("app-ver").textContent = `Version ${i.version} (${i.build})`; }).catch(() => {});

  /* ------------------------------------------------------------ Android back button */
  if (CP.App) CP.App.addListener("backButton", () => {
    const sug = document.querySelector(".suggest.open");
    if (sug) { sug.classList.remove("open"); return; }
    if (window.scrollY > 200) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    if (current !== "panchang") { go("panchang"); return; }   // the Panchang is the home screen
    CP.App.exitApp();
  });
  go("panchang");   // the app opens on today's Panchang
  if (CP.SplashScreen) setTimeout(() => CP.SplashScreen.hide(), 150);
})();
