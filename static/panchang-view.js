/* Griha Lok Daily Panchang: the result view, shared by the website page (panchang.html) and the phone app.
   GLPanchang.html(data, place) returns the cards for one day from /api/panchang. Plain JavaScript, no build step. */
"use strict";
window.GL_T12 = window.GL_T12 || function (x) {   // "19:04" or "2026-12-06T19:04[:ss]" -> "7:04 pm" (12-hour clock, Arcchit, 6 Dec 2026)
  const m = String(x ?? "").match(/(?:T| |^)(\d{1,2}):(\d{2})(?::(\d{2}))?/); if (!m) return x;
  const h = +m[1]; return `${h % 12 || 12}:${m[2]}${m[3] !== undefined ? ":" + m[3] : ""} ${h < 12 ? "am" : "pm"}`;
};
(function () {
  const PC = { Sun: "#c2410c", Moon: "#3f6ea8", Mars: "#b91c1c", Mercury: "#15803d", Jupiter: "#a16207",
    Venus: "#be185d", Saturn: "#1e3a8a", Rahu: "#4b5563", Ketu: "#7c4a1e" };
  const GL = { Sun: "☉", Moon: "☽", Mars: "♂", Mercury: "☿", Jupiter: "♃", Venus: "♀", Saturn: "♄" };
  const SK = { Sun: "Surya", Moon: "Chandra", Mars: "Mangala", Mercury: "Budha", Jupiter: "Guru", Venus: "Shukra", Saturn: "Shani" };
  const QCOL = { best: "#a16207", good: "#3f6b38", neutral: "#3d4b6d", bad: "#a2492f" };
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nice = d => { const [y, m, dd] = d.split("-"); return `${+dd} ${MON[+m - 1]} ${y}`; };
  const short = d => nice(d).replace(/ \d{4}$/, "");
  const hm = s => s ? GL_T12(s.slice(11, 16)) : "–";
  const sunT = s => hm(s).replace(/ (am|pm)$/, '<small class="pj-ap"> $1</small>');   // the navy box: a smaller am/pm keeps each time on one line
  const nth = n => n + (n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th");
  const dayOf = (s, d) => s && s.slice(0, 10) !== d ? ` <span class="muted small">(${short(s.slice(0, 10))})</span>` : "";
  const nowAt = tz => { try { const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return `${p.year}-${p.month}-${p.day}T${p.hour === "24" ? "00" : p.hour}:${p.minute}`; } catch { return ""; } };

  /* tabs (the chart page has its own copy in app.js; this one is used where app.js is not loaded) */
  window._it = window._it || {};
  const tabs = (id, list) => {
    const on = list.some(t => t[0] === window._it[id]) ? window._it[id] : list[0][0];
    return `<div class="itabs" data-it="${id}"><div class="it-bar" role="tablist">${list.map(([k, l]) =>
      `<button type="button" role="tab" data-itk="${k}" class="${k === on ? "on" : ""}" aria-selected="${k === on}">${l}</button>`).join("")}</div>
      ${list.map(([k, , html]) => `<div class="it-p${k === on ? " on" : ""}" data-itp="${k}">${html}</div>`).join("")}</div>`;
  };
  if (typeof window.itabs !== "function" && !window.GL_IT_BOUND) {
    window.GL_IT_BOUND = true;
    document.addEventListener("click", e => {
      const tb = e.target.closest("[data-itk]"); if (!tb) return;
      const box = tb.closest(".itabs"), k = tb.dataset.itk; window._it[box.dataset.it] = k;
      box.querySelectorAll(":scope > .it-bar [data-itk]").forEach(b => { b.classList.toggle("on", b === tb); b.setAttribute("aria-selected", b === tb); });
      box.querySelectorAll(":scope > .it-p").forEach(p => p.classList.toggle("on", p.dataset.itp === k));
    });
  }

  function horaStrip(H) {
    const cell = (h, kind) => {
      const c = PC[h.lord], lbl = { prev: "Previous Hora", cur: "Current Hora", next: "Next Hora" }[kind];
      let extra = "";
      if (kind === "cur") {
        const pct = Math.max(0, Math.min(100, h.elapsed * 100)), left = Math.max(0, Math.round(h.minutes * (1 - h.elapsed)));
        extra = `<div class="hbar"><i style="width:${pct.toFixed(1)}%"></i></div><div class="hleft">${left} min left of ${h.minutes}</div>`;
      }
      return `<div class="hcell ${kind}"><div class="hlbl">${lbl}</div>
        <div class="hmain"><span class="hglyph" style="color:${c};border-color:${c}">${GL[h.lord]}</span>
        <span><span class="hname">${h.lord}</span><span class="hskt">${SK[h.lord]} Hora</span></span></div>
        <div class="htime">${hm(h.start)} – ${hm(h.end)}</div><div class="hpos">${nth(h.number)} hora of the ${h.part}</div>${extra}</div>`;
    };
    return `<div class="hora"><div class="hora-head"><span><b>${esc(H.vara)}</b> · ruled by ${esc(H.vara_lord)}</span><span>Sunrise ${hm(H.sunrise)} · Sunset ${hm(H.sunset)}</span></div>
      <div class="hora-row">${cell(H.previous, "prev")}${cell(H.current, "cur")}${cell(H.next, "next")}</div></div>`;
  }

  /* what each kind of tithi suits; and the special yogas of weekday, nakshatra and tithi */
  const TT = {
    Nanda: ["the joyful", "Celebrations, music and the arts, festivities, and anything begun for enjoyment.", "Matters that call for hard confrontation."],
    Bhadra: ["the auspicious", "Work meant to last: foundations and building, buying property, vehicles or jewellery, journeys, and ceremonies such as naming.", "Acts meant to harm, or to end things abruptly. (Not to be confused with Bhadra Karana, also called Vishti, which is inauspicious.)"],
    Jaya: ["the victorious", "Competitions, interviews, negotiations, legal matters, and anything that asks for courage or the overcoming of opposition.", "Purely ceremonial beginnings, which sit more comfortably on a Nanda, Bhadra or Purna tithi."],
    Rikta: ["the empty", "Clearing away and closing matters, dealing with opponents, and work that removes obstacles.", "New beginnings, auspicious ceremonies and important purchases."],
    Purna: ["the full", "Completing and fulfilling work, worship, ceremonies and most auspicious beginnings.", ""],
  };
  const SY = {
    "Sarvartha Siddhi Yoga": "Accomplishment in all things: favourable for beginning almost any work.",
    "Amrit Siddhi Yoga": "The nectar of success: among the most auspicious times to begin something new.",
    "Ravi Yoga": "The strength of the Sun is said to clear many faults of the moment: good for important work.",
    "Dwipushkar Yoga": "What is done now is said to happen twice: good for gains and purchases; avoid borrowing, losses and rites for the departed.",
    "Tripushkar Yoga": "What is done now is said to happen three times: good for gains and purchases; avoid borrowing, losses and rites for the departed.",
  };

  let LAST = null;
  setInterval(() => {                                   // a limb that ends while the screen is open moves on by itself
    if (!LAST) return;
    const tmp = document.createElement("div"); tmp.innerHTML = html(LAST.d, LAST.place);
    for (const sel of [".pj-limbs", ".pj-pb"]) {               // the navy box limb rows (% left moves each minute) and Panchak and Bhadra
      const box = document.querySelector(sel), fresh = tmp.querySelector(sel);
      if (box && fresh && fresh.innerHTML !== box.innerHTML) box.innerHTML = fresh.innerHTML;
    }
  }, 60000);

  /* the navy box (Arcchit, 10 Dec 2026): all five limbs, each with how much of it is left, when it ends and what comes next.
     Today: the limb running now; other days: the one running at sunrise. Needs "start" and "next" from the engine;
     an older answer without them still shows the names and end times. */
  const VARA = ["Ravivara", "Somavara", "Mangalavara", "Budhavara", "Guruvara", "Shukravara", "Shanivara"];
  const mins = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), +s.slice(11, 13), +s.slice(14, 16)) / 60000;
  function limbRows(d, now) {
    const live = now && d.sunrise <= now && now < d.next_sunrise, ref = live ? now : d.sunrise;
    const vi = VARA.indexOf(d.vara);
    const sets = [["Vara", [{ name: d.vara, start: d.sunrise, end: d.next_sunrise, next: vi >= 0 ? VARA[(vi + 1) % 7] : "" }]],
      ["Tithi", d.tithi], ["Nakshatra", d.nakshatra], ["Yoga", d.yoga], ["Karana", d.karana]];
    return sets.map(([k, rows]) => {
      if (!rows || !rows.length) return "";
      const i = rows.findIndex(x => x.end > ref), cur = rows[i < 0 ? rows.length - 1 : i];
      const after = cur.next || (rows[rows.indexOf(cur) + 1] || {}).name || "";
      let pct = null;
      if (cur.start && cur.end) { const a = mins(cur.start), b = mins(cur.end), r = mins(ref);
        if (b > a) pct = Math.max(0, Math.min(100, Math.round(100 * (b - r) / (b - a)))); }
      return `<div class="pj-lr"><div class="pj-lk">${k}</div>
        <div class="pj-lt"><b>${esc(cur.name)}</b>${pct != null ? `<em>${pct}% <span>left</span></em>` : ""}</div>
        ${pct != null ? `<div class="pj-lb"><i style="width:${pct}%"></i></div>` : ""}
        <div class="pj-lm"><span>until ${hm(cur.end)}${dayOf(cur.end, d.date)}</span>${after ? `<span>Next: <b>${esc(after)}</b></span>` : ""}</div></div>`;
    }).join("");
  }

  /* Panchak and Bhadra (Arcchit, 10 Dec 2026): replaces the old Panchang section, now that the navy box has the five limbs.
     Panchak: Moon in Kumbha and Meena, named by the weekday its Vedic day begins on; Bhadra: the Vishti karana, with
     where it dwells by the Moon's sign (Prithvi: Karka, Simha, Kumbha, Meena; Swarga: Mesha, Vrishabha, Mithuna,
     Vrishchika; Patala: Kanya, Tula, Dhanu, Makara). Both come from the engine with the day's windows and the next ones. */
  const RASHI = { Aries: "Mesha", Taurus: "Vrishabha", Gemini: "Mithuna", Cancer: "Karka", Leo: "Simha", Virgo: "Kanya",
    Libra: "Tula", Scorpio: "Vrishchika", Sagittarius: "Dhanu", Capricorn: "Makara", Aquarius: "Kumbha", Pisces: "Meena" };
  const VAAS = { Prithvi: ["Prithvi, on Earth", "bad"], Swarga: ["Swarga, above", ""], Patala: ["Patala, below", ""] };
  function panchakBhadra(d, now, span) {
    const live = now && d.sunrise <= now && now < d.next_sunrise;
    const inDay = w => w.start < d.next_sunrise && w.end > d.sunrise, onNow = w => live && w.start <= now && now < w.end;
    const badge = list => { const t = list.filter(inDay); return t.some(onNow) ? '<span class="pb-badge on">On now</span>'
      : t.length ? '<span class="pb-badge on">Today</span>' : '<span class="pb-badge off">Not today</span>'; };
    const rows = (list, title, tag) => { let k = 0; return list.map(w => {
      const lbl = inDay(w) ? (onNow(w) ? "Now" : "Today") : (k++ ? "Then" : "Next");
      return `<div class="pb-up${inDay(w) ? " cur" : ""}"><div class="t"><span class="pb-l">${lbl}</span> <b>${title(w)}</b> ${tag(w)}</div>
        <div class="w">${span(w)}</div></div>`; }).join(""); };
    const P = d.panchak || [], B = d.bhadra || [];
    const moon = `<div class="pb-now"><span>The Moon is now in</span> <b>${esc(RASHI[d.moon_sign] || d.moon_sign)}</b></div>`;
    return `<div class="pb-sec"><div class="pb-h"><b>Panchak</b>${badge(P)}</div>${moon}
        <p class="pb-def">Panchak runs while the Moon passes through Kumbha and Meena.</p>
        ${rows(P, w => esc(w.name), w => `<span class="pb-tag"><span>Starts on</span> ${esc(w.weekday)}</span>`)}
        <p class="pb-note">Traditionally avoided in Panchak: journeys to the south, gathering wood or fuel, building a roof, and making a bed or cot.</p></div>
      <div class="pb-div"></div>
      <div class="pb-sec"><div class="pb-h"><b>Bhadra</b>${badge(B)}</div>
        <p class="pb-def">Bhadra is the Vishti karana. Where it dwells depends on the Moon's sign.</p>
        ${rows(B, () => "Bhadra", w => { const v = VAAS[w.vaas] || [w.vaas, ""]; return `<span class="pb-tag ${v[1]}">${v[0]}</span> <span class="pb-ms"><span>Moon in</span> ${esc(RASHI[w.moon_sign] || w.moon_sign)}</span>`; })}
        <p class="pb-note">Bhadra on Earth is the one to avoid for new beginnings; in Swarga or Patala its effect is held to fall elsewhere.</p></div>`;
  }

  function html(d, place) {
    LAST = { d, place };
    const label = typeof place === "string" ? place : (place && place.label) || "";
    const tz = place && place.timezone;
    const now = tz ? nowAt(tz) : "", isNow = w => w && now && w.start <= now && now < w.end;
    const until = x => x.beyond ? "beyond the next sunrise" : `until ${hm(x.end)}${dayOf(x.end, d.date)}`;
    // a time on another calendar day than the Vedic day's own date carries that date, e.g. "7:04 pm – 2:22 am (7 Dec)"
    const span = w => { const sd = w.start.slice(0, 10), ed = w.end.slice(0, 10), tag = x => ` <span class="muted small">(${short(x)})</span>`;
      return sd === ed ? `${hm(w.start)} – ${hm(w.end)}${sd !== d.date ? tag(sd) : ""}` : `${hm(w.start)}${sd !== d.date ? tag(sd) : ""} – ${hm(w.end)}${tag(ed)}`; };
    const nowTag = w => isNow(w) ? '<i class="pj-now">Now</i>' : "";
    // Today (Arcchit, 8 Dec 2026): each card leads with what is running now, marked Now, with its real end time even past
    // the next sunrise; what ended earlier in the day goes to a small line above it. Other days: in order from sunrise.
    const today = now && d.sunrise && d.next_sunrise && d.sunrise <= now && now < d.next_sunrise;
    const runAt = rows => { if (!today) return -1; const i = rows.findIndex(x => x.end && x.end > now); return i < 0 ? rows.length - 1 : i; };
    const tile = (badge, col, title, rows) => { const i = runAt(rows), m = Math.max(i, 0), cur = rows[m];
      const earlier = i > 0 ? `<div class="pj-earlier"><span>Earlier</span>: ${rows.slice(0, i).map(x => `${esc(x.name)}, until ${hm(x.end)}${dayOf(x.end, d.date)}`).join(" · ")}</div>` : "";
      const end = i >= 0 && cur.end ? `until ${hm(cur.end)}${dayOf(cur.end, d.date)}` : until(cur);
      return `<div class="jt pj-t"><span class="jbadge" style="color:${col};border-color:${col}">${badge}</span><div class="jt-n">${title}</div>${earlier}
      <div class="jt-g"><b>${esc(cur.name)}</b>${i >= 0 ? '<span class="pj-nowpill">Now</span>' : ""}</div><div class="jt-m">${end}</div>
      ${rows.slice(m + 1).map(x => `<div class="pj-next">then <b>${esc(x.name)}</b> ${until(x)}</div>`).join("")}</div>`; };
    const simple = (badge, col, title, val, sub) => `<div class="jt pj-t"><span class="jbadge" style="color:${col};border-color:${col}">${badge}</span><div class="jt-n">${title}</div>
      <div class="jt-g"><b>${val}</b></div><div class="jt-m">${sub}</div></div>`;
    const win = (t, w, cls, note) => w ? `<div class="pj-win ${cls}${isNow(w) ? " now" : ""}"><span class="pj-wn">${t}${note ? `<small>${note}</small>` : ""}</span><b>${span(w)}</b>${nowTag(w)}</div>` : "";
    const many = (t, arr, cls) => (arr || []).map(w => win(t, w, cls, `for ${esc(w.nakshatra)}`)).join("");
    const list = (arr, glyph, col, name, sub) => `<div class="pj-chog">${arr.map(x => `<div class="pj-c ${x.quality ? "q-" + x.quality : "pj-h"}${isNow(x) ? " now" : ""}">
      <span class="pj-cg" style="color:${col(x)};border-color:${col(x)}">${glyph(x)}</span>
      <span class="pj-cn">${name(x)}<small>${sub(x)}</small></span>
      <span class="pj-ct">${hm(x.start)} – ${hm(x.end)}</span>${nowTag(x)}</div>`).join("")}</div>`;
    const QL = { best: "Most auspicious", good: "Auspicious", neutral: "Neutral", bad: "Avoid" };
    const cRows = arr => list(arr, c => GL[c.lord], c => QCOL[c.quality], c => `<b>${c.name}</b>`, c => QL[c.quality]);
    const hRows = arr => list(arr, h => GL[h.lord], h => PC[h.lord], h => `<b style="color:${PC[h.lord]}">${h.lord}</b>`, h => `${nth(h.number)} hora`);
    const night = now && now >= d.sunset && now < d.next_sunrise;
    const open = window._pjOpen || "";
    const sec = k => `pj-s${open === k ? " open" : ""}" data-pjs="${k}`;
    const SECS = [["pan", "Panchak and Bhadra"], ["yog", "Yogas of the Day"], ["good", "Auspicious Times"], ["bad", "Inauspicious Times"],
      ["hora", "Hora"], ["chog", "Choghadiya"]];
    const btns = `<div class="pj-btns">${SECS.map(([k, l]) => `<button type="button" data-pjb="${k}" class="${open === k ? "on" : ""}" aria-expanded="${open === k}">${l}</button>`).join("")}</div>`;
    if (night) { if (!window._it.chog) window._it.chog = "night"; if (!window._it.hor) window._it.hor = "night"; }

    // the cards show the part of each tithi inside this Vedic day; say so when the tithi began before sunrise or runs past the next one
    const edge = t => {
      const full = (d.tithi || []).find(x => x.name === t.tithi), notes = [];
      if (t.start === d.sunrise) notes.push("Already running at sunrise.");
      if (full && t.end === d.next_sunrise && full.end > t.end) notes.push(`Runs on past the next sunrise, until ${hm(full.end)}${full.end.slice(0, 10) !== d.date ? ` (${short(full.end.slice(0, 10))})` : ""}.`);
      return notes.length ? `<p class="pj-edge muted small">${notes.map(n => `<span>${n}</span>`).join(" ")}</p>` : "";
    };
    const tt = (d.tithi_types || []).map(t => {
      const [nick, good, avoid] = TT[t.type] || ["", "", ""];
      const amavasya = /Amavasya/.test(t.tithi);
      const av = amavasya ? "New beginnings, which are traditionally put off on Amavasya." : avoid;
      return `<div class="pj-yt${isNow(t) ? " now" : ""}">${nowTag(t)}<div class="pj-yh"><span class="pj-pill">${t.type} Tithi</span>
        <b>${esc(t.tithi.replace(/^(Shukla|Krishna) /, ""))}</b> <span class="muted">${nick}</span>
        <span class="pj-yw">${span(t)}</span></div>${edge(t)}
        <p><b class="g">Favoured:</b> ${good}</p>${av ? `<p><b class="r">Better avoided:</b> ${av}</p>` : ""}</div>`;
    }).join("");
    const sy = (d.special_yogas || []).map(y => `<div class="pj-sy ${y.kind}${isNow(y) ? " now" : ""}">${nowTag(y)}
      <div class="pj-yh"><b>${esc(y.name)}</b><span class="pj-yw">${span(y)}</span></div>
      <div class="pj-why">${esc(y.why)}</div><p>${SY[y.name] || ""}</p></div>`).join("")
      || `<p class="muted pj-none">No Sarvartha Siddhi, Amrit Siddhi, Ravi, Dwipushkar or Tripushkar yoga falls on this day.</p>`;

    const FK = { festival: "Festival", vrat: "Vrat", observance: "" };
    const fest = (d.festivals || []).length ? `<div class="pj-fest"><span class="pj-fl">Festivals and Vrats</span>${d.festivals.map(f =>
      `<span class="pj-f ${esc(f.kind)}"><b>${esc(f.name)}</b>${f.time ? ` <small>Sun enters at ${hm(f.time)}${dayOf(f.time, d.date)}</small>` : FK[f.kind] ? ` <small>${FK[f.kind]}</small>` : ""}</span>`).join("")}</div>` : "";

    return `
      <div class="card pj-head"><div class="pj-hl"><div class="pj-day">${esc(d.weekday)}, ${nice(d.date)}</div>
        <div class="jchips pj-chips"><span class="jchip" data-month>${esc(d.month_purnimanta)}</span><span class="jchip">Vikram Samvat ${d.vikram_samvat}</span><span class="jchip">Saka ${d.saka_samvat}</span>
        <span class="jchip">${esc(d.ritu)} Ritu</span><span class="jchip">${esc(d.ayana)}</span></div></div>
        <div class="pj-limbs">${limbRows(d, now)}</div>
        <div class="pj-sun">
          <div><span class="pj-si" style="color:#f0a35e">☀</span><span class="k">Sunrise</span><b>${sunT(d.sunrise)}</b></div>
          <div><span class="pj-si" style="color:#f0a35e">☀</span><span class="k">Sunset</span><b>${sunT(d.sunset)}</b></div>
          <div><span class="pj-si" style="color:#a9c3e6">☽</span><span class="k">Moonrise</span><b>${sunT(d.moonrise)}</b></div>
          <div><span class="pj-si" style="color:#a9c3e6">☽</span><span class="k">Moonset</span><b>${sunT(d.moonset)}</b></div></div>${fest}</div>
      ${btns}
      <div class="card pj-pb ${sec("pan")}"><h2>Panchak and Bhadra</h2>${d.panchak || d.bhadra ? panchakBhadra(d, now, span) : '<p class="muted">Not available for this day yet.</p>'}</div>
      <div class="card pj-yogas ${sec("yog")}"><h2>Yogas of the Day</h2><div class="pj-ycols"><div>${tt}</div><div>${sy}</div></div></div>
      <div class="grid2 pj-times">
        <div class="card pj-good ${sec("good")}"><h2>Auspicious Times</h2>
          ${win("Brahma Muhurta", d.brahma_muhurta, "good")}${win("Abhijit Muhurta", d.abhijit, "good")}${win("Vijaya Muhurta", d.vijaya_muhurta, "good")}
          ${many("Amrit Kalam", d.amrit_kalam, "good")}${win("Nishita Muhurta", d.nishita_muhurta, "good")}</div>
        <div class="card pj-bad ${sec("bad")}"><h2>Inauspicious Times</h2>
          ${win("Rahu Kaal", d.rahu_kaal, "bad")}${win("Yamaganda", d.yamaganda, "bad")}${win("Gulika Kaal", d.gulika, "bad")}
          ${(d.dur_muhurta || []).map(w => win("Dur Muhurta", w, "bad", w.start >= d.sunset ? "at night" : "")).join("")}
          ${many("Varjyam", d.varjyam, "bad")}
          <div class="pj-win bad"><span class="pj-wn">Disha Shool<small>avoid setting out towards</small></span><b>${esc(d.disha_shool)}</b></div></div></div>
      ${d.hora ? `<div class="card pj-live ${sec("hora")}"><h2>Hora Now</h2>${d.hora.vara !== d.vara ? `<p class="note" style="margin-top:-.4rem">Before today's sunrise the night horas of ${esc(d.hora.vara)} are still running.</p>` : ""}${horaStrip(d.hora)}</div>` : ""}
      <div class="grid2 pj-hc">
        <div class="card ${sec("hora")}"><h2>Hora</h2>${d.horas ? tabs("hor", [["day", "Day Horas", hRows(d.horas.day)], ["night", "Night Horas", hRows(d.horas.night)]]) : ""}</div>
        <div class="card ${sec("chog")}"><h2>Choghadiya</h2>${d.choghadiya ? tabs("chog", [["day", "Day", cRows(d.choghadiya.day)], ["night", "Night", cRows(d.choghadiya.night)]]) : ""}</div></div>
      <p class="note pj-foot">For ${esc(label)}. Times in local time; the Vedic day runs from sunrise to the next sunrise. Swiss Ephemeris, Lahiri ayanamsa.${window.GL_APP ? "" : ' <a href="https://github.com/grihalok/birth-chart">Source code</a> (GNU AGPL v3).'}</p>`;
  }

  /* phones: the six section buttons under the day's header open one section at a time */
  if (!window.GL_PJB_BOUND) {
    window.GL_PJB_BOUND = true;
    document.addEventListener("click", e => {
      const b = e.target.closest("[data-pjb]"); if (!b) return;
      const k = b.dataset.pjb, open = window._pjOpen === k ? "" : k; window._pjOpen = open;
      document.querySelectorAll("[data-pjb]").forEach(x => { x.classList.toggle("on", x.dataset.pjb === open); x.setAttribute("aria-expanded", x.dataset.pjb === open); });
      document.querySelectorAll("[data-pjs]").forEach(c => c.classList.toggle("open", c.dataset.pjs === open));
      const first = open && document.querySelector(`[data-pjs="${open}"]`);
      if (first && first.getBoundingClientRect().top > window.innerHeight - 80) first.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  window.GLPanchang = { html, nowAt };
})();
