/* Griha Lok Daily Panchang, website page (navgraha.grihalok.com/panchang, embedded at grihalok.com/daily-panchang).
   The result cards come from panchang-view.js, shared with the phone app. */
"use strict";
(function () {
  const $ = s => document.querySelector(s);
  const q = new URLSearchParams(location.search);
  if (q.get("embed") === "1" || window.self !== window.top) document.body.classList.add("embed");
  if (q.get("look") === "site") document.body.classList.add("site-look");
  const mb = $(".menu-btn"); if (mb) mb.addEventListener("click", () => $(".sitehead").classList.toggle("open"));
  if (window.self !== window.top && "ResizeObserver" in window)
    new ResizeObserver(() => parent.postMessage({ type: "gl-panchang-height", height: document.documentElement.scrollHeight }, "*")).observe(document.body);

  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const OWNER = (() => { if (q.has("gl-owner")) store.set("glOwner", q.get("gl-owner") === "0" ? "" : "1"); return store.get("glOwner") === "1"; })();
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const todayAt = tz => { try { return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()); }
    catch { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); } };

  const PJ = { place: null, date: null, timer: null };
  try { PJ.place = JSON.parse(store.get("gl-pj-place") || "null"); } catch {}
  if (!PJ.place) PJ.place = { label: "New Delhi, Delhi, India", lat: 28.6139, lon: 77.209, timezone: "Asia/Kolkata" };
  // City pages on grihalok.com (/panchang/<city>, 15 Dec 2026) open the Panchang on that city; it is not remembered,
  // so the visitor's own place is unchanged elsewhere. Same places as the site's src/data/cities.ts.
  const CITY = { delhi: ["New Delhi, Delhi, India", 28.6139, 77.209], gurugram: ["Gurugram, Haryana, India", 28.4595, 77.0266],
    noida: ["Noida, Uttar Pradesh, India", 28.5355, 77.391], faridabad: ["Faridabad, Haryana, India", 28.4089, 77.3178],
    ghaziabad: ["Ghaziabad, Uttar Pradesh, India", 28.6692, 77.4538] }[q.get("city")];
  if (CITY) PJ.place = { label: CITY[0], lat: CITY[1], lon: CITY[2], timezone: "Asia/Kolkata" };
  const inPlace = $("#pj-place"), box = $("#pj-suggest"), day = $("#pj-day"), out = $("#pj-out");
  inPlace.value = PJ.place.label;

  async function load(date) {
    PJ.date = date || PJ.date || todayAt(PJ.place.timezone);
    day.value = PJ.date;
    out.innerHTML = `<p class="loading">Working out the Panchang…</p>`;
    clearInterval(PJ.timer);
    try {
      const p = new URLSearchParams({ lat: PJ.place.lat, lon: PJ.place.lon, timezone: PJ.place.timezone, date: PJ.date });
      const r = await fetch(`/api/panchang?${p}`, { headers: OWNER ? { "x-gl-test": "1" } : {} });
      if (!r.ok) throw new Error();
      const d = await r.json();
      out.innerHTML = window.GLPanchang.html(d, PJ.place);
      // today: keep the "Now" marks and the running hora fresh
      if (PJ.date === todayAt(PJ.place.timezone)) PJ.timer = setInterval(() => refresh(), 5 * 60 * 1000);
    } catch { out.innerHTML = `<div class="card"><p class="loading">The Panchang could not be loaded. Please try again in a moment.</p></div>`; }
  }
  async function refresh() {
    try {
      const p = new URLSearchParams({ lat: PJ.place.lat, lon: PJ.place.lon, timezone: PJ.place.timezone, date: PJ.date });
      const r = await fetch(`/api/panchang?${p}`, { headers: { "x-gl-test": "1" } }); if (r.ok) out.innerHTML = window.GLPanchang.html(await r.json(), PJ.place);
    } catch {}
  }
  const shift = n => { const d = new Date(PJ.date + "T12:00:00"); d.setDate(d.getDate() + n); load(d.toISOString().slice(0, 10)); };
  $("#pj-prev").addEventListener("click", () => shift(-1));
  $("#pj-next").addEventListener("click", () => shift(1));
  $("#pj-today").addEventListener("click", () => load(todayAt(PJ.place.timezone)));
  day.addEventListener("change", () => { if (day.value) load(day.value); });

  function choose(p) {
    PJ.place = p; store.set("gl-pj-place", JSON.stringify(p));
    inPlace.value = p.label; box.classList.remove("open"); inPlace.blur();
    load(todayAt(p.timezone));
  }
  let t = null, items = [], active = -1;
  inPlace.addEventListener("focus", () => inPlace.select());
  inPlace.addEventListener("input", () => {
    clearTimeout(t); const s = inPlace.value.trim();
    if (s.length < 2) { box.classList.remove("open"); return; }
    t = setTimeout(async () => {
      try { const r = await fetch(`/api/places?q=${encodeURIComponent(s)}&limit=8`); items = r.ok ? await r.json() : []; } catch { items = []; }
      active = -1;
      box.innerHTML = items.length ? items.map((p, i) => `<button type="button" data-i="${i}">${esc(p.name)}<br><small>${esc([p.state, p.country].filter(Boolean).join(", "))}</small></button>`).join("")
        : `<div class="loading" style="padding:.6rem">No match. Try another spelling.</div>`;
      box.classList.add("open");
    }, 180);
  });
  inPlace.addEventListener("keydown", e => {
    if (!box.classList.contains("open") || !items.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); active = (active + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      box.querySelectorAll("button").forEach((b, i) => b.classList.toggle("active", i === active));
    } else if (e.key === "Enter" && active >= 0) { e.preventDefault(); choose(items[active]); }
  });
  box.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { const p = items[+b.dataset.i]; choose({ label: p.label, lat: p.lat, lon: p.lon, timezone: p.timezone }); } });
  document.addEventListener("click", e => { if (!e.target.closest(".pj-tools .place")) box.classList.remove("open"); });

  $("#pj-here").addEventListener("click", () => {
    if (!navigator.geolocation) return;
    const btn = $("#pj-here"); btn.disabled = true; btn.textContent = "Finding you…";
    navigator.geolocation.getCurrentPosition(pos => {
      btn.disabled = false; btn.textContent = "Use My Location";
      const lat = +pos.coords.latitude.toFixed(4), lon = +pos.coords.longitude.toFixed(4);
      let tz = "UTC"; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch {}
      choose({ label: `Your location (${lat.toFixed(2)}, ${lon.toFixed(2)})`, lat, lon, timezone: tz });
    }, () => { btn.disabled = false; btn.textContent = "Use My Location"; }, { timeout: 10000 });
  });
  load();
})();
