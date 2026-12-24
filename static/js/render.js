/* Griha Lok chart page, part 8 of 8: Drawing the chart page, and the app's five grouped tabs.
   One of the files that together were app.js (split 23 Dec 2026); they load in this order and share their names:
   core, charts, panes, jaimini, kp, transits, pakshi, render. */
/* ================================================================ render */
const PANES = { overview: paneOverview, vargas: paneVargas, dashas: paneDashas, transit: paneTransit, pakshi: panePakshi, nadi: paneNadi, varsha: paneVarsha,
  strength: paneStrength, ashtaka: paneAshtaka, jaimini: paneJaimini, kp: paneKP };
const currentTab = () => ($("#tabs button.on") || {}).dataset?.p || "overview";
/* Only the section on screen is drawn (Step 2, 23 Dec 2026): the others are drawn the first time they are opened, and
   all of them before printing. Drawing all eleven took about half a second on a mid-range phone at every redraw. */
const paneTitle = k => (($(`#tabs button[data-p="${k}"]`) || {}).textContent || "");
function fillPane(k) {
  const sec = document.querySelector(`.pane[data-pane="${k}"]`); if (!sec || !sec.hasAttribute("data-todo")) return;
  sec.removeAttribute("data-todo");
  sec.innerHTML = `<h2 class="pane-title print-only">${esc(paneTitle(k))}</h2>${PANES[k]()}`;
  if (k === "vargas") { const sel = $("#vsel"); if (sel) { sel.value = window._varga || "D9"; drawVarga(sel.value); sel.onchange = () => { window._varga = sel.value; drawVarga(sel.value); }; } }
}
function showPane(k) {
  document.querySelectorAll(".pane").forEach(p => p.classList.toggle("on", p.dataset.pane === k));
  fillPane(k);
}
function renderAll(tab) {
  if (window.GL_FONTS && !window.GL_FONTS_DONE) _fontRedraw = true;
  $("#panes").innerHTML = Object.keys(PANES).map(k => `<section class="pane ${k === tab ? "on" : ""}" data-pane="${k}" data-todo></section>`).join("")
    + `<svg class="chart-css" width="0" height="0" aria-hidden="true" style="position:absolute">${CHART_STYLE}</svg>`;   // last, as the KP chart's was
  fillPane(tab);
  $("#tabs").querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.p === tab));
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
window.addEventListener("beforeprint", () => Object.keys(PANES).forEach(fillPane));   // printing shows every section
window.addEventListener("beforeprint", () => document.querySelectorAll(".ov-s svg, #vchart svg").forEach(x => { x.style.width = ""; x.style.maxWidth = ""; x.style.marginTop = ""; }));
window.addEventListener("afterprint", () => { fitOv(); fitVarga(); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitOv);
/* The chart fonts are loaded as soon as the page opens (core.js, GL_FONTS), so charts are measured with the true
   widths. Only a chart drawn before they arrived (a chart opened straight from a link) is drawn once more when they
   have loaded (23 Dec 2026, found by the picture checks on the build server). */
let _fontRedraw = false;
if (document.fonts && window.GL_FONTS) window.GL_FONTS.then(() => {
  if (typeof TW_MEMO !== "undefined") TW_MEMO.clear();   // widths measured before the fonts came are measured again
  if (!_fontRedraw) return; _fontRedraw = false;
  if (MSVG && MSVG.parentNode) { MSVG.parentNode.remove(); MSVG = null; }      // measure afresh
  if (C && $("#panes .pane")) renderAll(currentTab());
  if (typeof TX !== "undefined" && TX.data && TX.el && TX.el.isConnected) txDraw();
});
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
  showPane(pane);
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
  showPane(b.dataset.p);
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
