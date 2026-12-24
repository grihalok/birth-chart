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

  /* tabs (the chart page has its own copy in static/js/; this one is used where the chart page is not loaded) */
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

  // Choghadiya meanings (Day's Highlight tiles)
  const SPMEAN = { Amrit: "Good for everything", Shubh: "Good for ceremonies", Labh: "Good for business and study", Char: "Good for travel",
    Udveg: "Better to wait", Rog: "Better to wait", Kaal: "Better to wait" };
  const SPMEAN_HI = { Amrit: "सब कार्यों के लिए शुभ", Shubh: "मांगलिक कार्यों के लिए शुभ", Labh: "व्यापार और अध्ययन के लिए शुभ", Char: "यात्रा के लिए शुभ",
    Udveg: "प्रतीक्षा करना उचित", Rog: "प्रतीक्षा करना उचित", Kaal: "प्रतीक्षा करना उचित" };
  // (the Day Clock dial and the Hora strip were retired on 12 Dec 2026, when Day's Highlight took their place)

  let LAST = null;
  // a change of language redraws the parts whose words come from the engine in both languages (Day's Highlight, Yogas of the Day)
  window.addEventListener("gl-lang", () => {
    if (!LAST) return;
    const tmp = document.createElement("div"); tmp.innerHTML = html(LAST.d, LAST.place);
    for (const sel of [".pj-verdict", ".pj-nowc", ".pj-best", ".pj-yogas"]) {
      const box = document.querySelector(sel), fresh = tmp.querySelector(sel);
      if (box && fresh) box.innerHTML = fresh.innerHTML;
    }
  });
  setInterval(() => {                                   // a limb that ends while the screen is open moves on by itself
    if (!LAST) return;
    const tmp = document.createElement("div"); tmp.innerHTML = html(LAST.d, LAST.place);
    for (const sel of [".pj-limbs", ".pj-pb", ".dh-now", ".bt-rib", ".bt-avoid"]) {     // the navy box limb rows (% left moves each minute), Panchak and Bhadra, Day's Highlight "Now"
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
    // Day's Highlight (Arcchit, 12 Dec 2026; replaces the Day Clock dial in the app): the day read as guidance from
    // the classical texts and the Griha Lok Panchanga course (engine highlight.py), the running Choghadiya and Hora, and
    // the best windows. Heavy days stay heavy: the tab states the facts.
    const dayHighlight = () => {
      const h = d.highlight; if (!h) return { verdict: "", times: "" };
      const HI = !!(window.GL_I18N && window.GL_I18N.lang === "hi" && h.headline_hi), L = (en, hi) => HI ? hi : en;
      const n = Math.max(0, Math.min(5, h.strength));
      const pet = [0, 1, 2, 3, 4].map(i => `<path d="M0,-6 C12,-16 12,-34 0,-44 C-12,-34 -12,-16 0,-6Z" transform="rotate(${i * 72})" ${i < n ? 'fill="#E3BC68"' : 'fill="rgba(227,188,104,.22)" stroke="#E3BC68" stroke-width="1.2"'}/>`).join("");
      const whole = h.strong_from === d.sunrise && h.strong_to === d.sunset;
      const sF = h.strong_from === d.sunrise ? L("sunrise", "सूर्योदय") : hm(h.strong_from), sT = h.strong_to === d.sunset ? L("sunset", "सूर्यास्त") : hm(h.strong_to);
      const strong = n >= 3 ? (whole ? L("Strong from sunrise to sunset", "सूर्योदय से सूर्यास्त तक बलवान") : L(`Strongest from ${sF} to ${sT}`, `${sF} से ${sT} तक सबसे बलवान`)) : "";
      // the Choghadiya and Hora running now (today only)
      let nowRow = "";
      // tapping a tile opens its full day and night list under the tiles (Arcchit, 13 Dec 2026); the old Hora and Choghadiya sections are gone
      const NWO = window._nwOpen || "";
      const MORE = k => `<div class="nw-more">${NWO === k ? L("Hide the list", "सूची छिपाएँ") : k === "chog" ? L("All 16 Choghadiyas", "सभी 16 चौघड़िया") : L("All 24 Horas", "सभी 24 होरा")}<span class="nw-chev" aria-hidden="true"></span></div>`;
      if (today) {
        const ch = [...(d.choghadiya.day || []), ...(d.choghadiya.night || [])].find(isNow);
        const ho = [...(d.horas.day || []), ...(d.horas.night || [])].find(isNow);
        // Now card (Arcchit, 13 Dec 2026): two sub-tiles, the Choghadiya and the Hora running now, each with time left and a bar
        const T0 = x => Date.UTC(+x.slice(0, 4), +x.slice(5, 7) - 1, +x.slice(8, 10), +x.slice(11, 13), +x.slice(14, 16));
        const part = x => { const left = Math.round((T0(x.end) - T0(now)) / 6e4), len = (T0(x.end) - T0(x.start)) / 6e4;
          const lt = left >= 60 ? L(`${Math.floor(left / 60)} h ${left % 60} min`, `${Math.floor(left / 60)} घंटे ${left % 60} मिनट`) : L(`${left} min`, `${left} मिनट`);
          return { done: Math.max(0, Math.min(100, 100 - left / len * 100)).toFixed(0), left: `${L(`${lt} left`, `${lt} शेष`)} · ${L(`ends ${hm(x.end)}`, `${hm(x.end)} पर समाप्त`)}` }; };
        const tiles = [];
        const allC = [...(d.choghadiya.day || []), ...(d.choghadiya.night || [])], allH = [...(d.horas.day || []), ...(d.horas.night || [])];
        const nC = ch && allC.find(x => x.start >= ch.end), nH = ho && allH.find(x => x.start >= ho.end);
        const QC = { best: "g", good: "g", neutral: "n", bad: "r" };
        const rng = (a, b) => { const x = hm(a), y = hm(b), sx = x.split(" "), sy = y.split(" ");
          return sx.length === 2 && sy.length === 2 && sx[1] === sy[1] ? `${sx[0]}–${y}` : `${x}–${y}`; };
        if (ch) {
          const q = { best: "g", good: "g", neutral: "n", bad: "r" }[ch.quality], p = part(ch);
          tiles.push(`<div class="nw-t ${q}${NWO === "chog" ? " open" : ""}" data-nwt="chog" role="button" tabindex="0" aria-expanded="${NWO === "chog"}"><div class="nw-k">${L("Choghadiya", "चौघड़िया")}</div>
            <div class="nw-n"><span class="dh-dot ${q}"></span><b>${esc(ch.name)}</b></div>
            <div class="nw-m">${esc(L(SPMEAN[ch.name] || "", SPMEAN_HI[ch.name] || ""))}</div>
            <div class="dh-bar"><i class="${q}" style="width:${p.done}%"></i></div><div class="nw-l">${p.left}</div>
            ${nC ? `<div class="nw-nx"><span class="nw-nk">${L("Next", "अगला")}</span><span class="dh-dot sm ${QC[nC.quality]}"></span><b>${esc(nC.name)}</b><span class="nw-nt">${rng(nC.start, nC.end)}</span></div>` : ""}${MORE("chog")}</div>`);
        }
        if (ho) {
          const p = part(ho), c = PC[ho.lord] || "#2E3A56", sH = (ho.sub || []).find(isNow);   // the running sub-hora (Arcchit, 15 Dec 2026)
          tiles.push(`<div class="nw-t h${NWO === "hora" ? " open" : ""}" data-nwt="hora" role="button" tabindex="0" aria-expanded="${NWO === "hora"}"><div class="nw-k">${L("Hora", "होरा")}</div>
            <div class="nw-n"><span class="nw-g" style="color:${c};border-color:${c}">${GL[ho.lord] || ""}</span><b>${L(`${esc(ho.lord)}`, `${esc(ho.lord)}`)}</b></div>
            <div class="nw-m">${esc(SK[ho.lord] || "")} ${L("Hora", "होरा")}</div>
            <div class="dh-bar"><i style="width:${p.done}%;background:${c}"></i></div><div class="nw-l">${p.left}</div>
            ${sH ? `<div class="nw-sh"><span class="nw-nk">${L("Sub-hora", "उप-होरा")}</span><span class="nw-gs" style="color:${PC[sH.lord] || "#2E3A56"}">${GL[sH.lord] || ""}</span><b>${esc(sH.lord)}</b><span class="nw-nt">${L(`until ${hm(sH.end)}`, `${hm(sH.end)} तक`)}</span></div>` : ""}
            ${nH ? `<div class="nw-nx"><span class="nw-nk">${L("Next", "अगली")}</span><span class="nw-gs" style="color:${PC[nH.lord] || "#2E3A56"}">${GL[nH.lord] || ""}</span><b>${esc(nH.lord)}</b><span class="nw-nt">${rng(nH.start, nH.end)}</span></div>` : ""}${MORE("hora")}</div>`);
        }
        if (tiles.length) nowRow = `<div class="dh-now"><div class="nw-h">${L("Now", "अभी")}</div><div class="nw-g2">${tiles.join("")}</div></div>`;
      }
      if (!nowRow && d.choghadiya && d.horas) {
        const dl = (d.horas.day || [])[0], c = dl ? PC[dl.lord] : "#2E3A56";
        nowRow = `<div class="dh-now"><div class="nw-h">${L("Choghadiya and Hora", "चौघड़िया और होरा")}</div><div class="nw-g2">
          <div class="nw-t n${NWO === "chog" ? " open" : ""}" data-nwt="chog" role="button" tabindex="0" aria-expanded="${NWO === "chog"}"><div class="nw-k">${L("Choghadiya", "चौघड़िया")}</div>
            <div class="nw-n"><b>${L("16 periods", "16 काल")}</b></div><div class="nw-m">${L("8 by day, 8 by night", "दिन में 8, रात में 8")}</div>${MORE("chog")}</div>
          <div class="nw-t h${NWO === "hora" ? " open" : ""}" data-nwt="hora" role="button" tabindex="0" aria-expanded="${NWO === "hora"}"><div class="nw-k">${L("Hora", "होरा")}</div>
            <div class="nw-n">${dl ? `<span class="nw-g" style="color:${c};border-color:${c}">${GL[dl.lord] || ""}</span>` : ""}<b>${L("24 Horas", "24 होरा")}</b></div><div class="nw-m">${dl ? L(`The day opens with ${esc(dl.lord)}`, `दिन ${esc(dl.lord)} की होरा से आरंभ`) : ""}</div>${MORE("hora")}</div></div></div>`;
      }
      const nwLists = `<div class="nw-x${NWO === "chog" ? " on" : ""}" data-nwx="chog">${d.choghadiya ? tabs("chog", [["day", L("Day", "दिन"), cRows(d.choghadiya.day)], ["night", L("Night", "रात"), cRows(d.choghadiya.night)]]) : ""}</div>
        <div class="nw-x${NWO === "hora" ? " on" : ""}" data-nwx="hora">${d.horas ? tabs("hor", [["day", L("Day Horas", "दिन की होरा"), hRows(d.horas.day)], ["night", L("Night Horas", "रात की होरा"), hRows(d.horas.night)]]) : ""}</div>`;
      const wins = (h.windows || []).map((w, i) => `<div class="dh-win${i === 0 && !w.own ? " best" : ""}${w.own ? " own" : ""}${isNow(w) ? " now" : ""}">
        <div class="dh-wt"><span class="dh-tm">${esc(L(w.time, w.time_hi))}</span><span class="dh-tag">${w.own ? L("For its own work", "केवल दिन के अपने कार्य") : i === 0 ? L("Best window", "सर्वोत्तम समय") : L("Second window", "दूसरा समय")}</span></div>
        ${w.suits && w.suits.length ? `<p>${HI ? esc(w.suits_hi.join(", ")) + "।" : esc(w.suits.join(", ").replace(/^./, c => c.toUpperCase())) + "."}</p>` : ""}
        <div class="dh-why">${(HI ? [w.why_hi, ...(w.lifts_hi || [])] : [w.why, ...(w.lifts || [])]).map(esc).join(" · ")}</div></div>`).join("");
      const none = !(h.windows || []).length ? `<p class="dh-note">${L("No clean window in daylight today.", "आज दिन में कोई निर्दोष समय नहीं है।")}</p>`
        : (h.windows || []).every(w => w.own) ? `<p class="dh-note">${L("Today's windows suit only the work of the day's own limbs, not new beginnings.", "आज के ये समय केवल दिन के अंगों के अपने कार्यों के लिए हैं, नए आरंभ के लिए नहीं।")}</p>`
        : (h.windows || []).length === 1 ? `<p class="dh-note">${L("Only one clean window today.", "आज केवल एक निर्दोष समय है।")}</p>` : "";
      // Best Times layout (Arcchit, 13 Dec 2026): a daylight ribbon (windows above, keep-clear below, a Now marker),
      // then two columns: the windows to use, and the keep-clear list in time order (past ones faded, the running one marked).
      const T = x => Date.UTC(+x.slice(0, 4), +x.slice(5, 7) - 1, +x.slice(8, 10), +x.slice(11, 13), +x.slice(14, 16));
      const r0 = T(d.sunrise), r1 = T(d.sunset), span = r1 - r0;
      const pos = x => Math.max(0, Math.min(100, (T(x) - r0) / span * 100));
      const seg = (x, cls, lbl) => { const a = pos(x.start), b = pos(x.end); return b > a ? `<i class="${cls}" style="left:${a.toFixed(2)}%;width:${(b - a).toFixed(2)}%">${lbl || ""}</i>` : ""; };
      let ticks = `<span class="e0">${L("Sunrise", "सूर्योदय")} ${hm(d.sunrise)}</span><span class="e1">${L("Sunset", "सूर्यास्त")} ${hm(d.sunset)}</span>`;
      for (let hh = +d.sunrise.slice(11, 13) + 1; hh <= +d.sunset.slice(11, 13); hh++) {
        if (hh % 2) continue;
        const x = d.sunrise.slice(0, 11) + String(hh).padStart(2, "0") + ":00", px = pos(x);
        if (px < 14 || px > 86) continue;                      // leave room for the sunrise and sunset labels
        ticks += `<span style="left:${px.toFixed(2)}%">${hh > 12 ? hh - 12 : hh}${hh === 12 ? (HI ? "" : " pm") : ""}</span>`;
      }
      const nowP = today && now >= d.sunrise && now < d.sunset ? pos(now) : null;
      const ribbon = `<div class="bt-rib"><div class="bt-track">${nowP !== null ? `<div class="bt-past" style="width:${nowP.toFixed(2)}%"></div>` : ""}
          <div class="bt-lane up">${(h.windows || []).map((w, i) => seg(w, `bt-g${i === 0 && !w.own ? " best" : ""}`, "")).join("")}</div>
          <div class="bt-lane dn">${(h.keep_clear || []).map(k => seg(k, "bt-r")).join("")}</div>
          ${nowP !== null ? `<div class="bt-nowm" style="left:${nowP.toFixed(2)}%"><b>${L("Now", "अभी")}</b></div>` : ""}</div>
        <div class="bt-ticks">${ticks}</div>
        <div class="bt-key"><span><i class="g"></i>${L("Use", "उपयोग करें")}</span><span><i class="r"></i>${L("Keep clear", "बचें")}</span></div></div>`;
      const keep = (h.keep_clear || []).length ? `<div class="bt-avoid"><div class="bt-k">${L("Keep Clear Of", "इनसे बचें")}</div><ul>${h.keep_clear.map(k => {
          const st = today && now >= k.end ? " past" : isNow(k) ? " on" : "";
          return `<li class="bt-kr${st}"><span class="bt-kn">${esc(L(k.name, k.name_hi))}${st === " on" ? `<em>${L("Now", "अभी")}</em>` : ""}</span><span class="bt-kt">${esc(L(k.time, k.time_hi))}</span></li>`; }).join("")}</ul></div>` : "";
      // Merged into the navy day box (Arcchit, 13 Dec 2026): the reading sits under the date, Best Times under the limbs.
      return {
        verdict: `<div class="pj-verdict dh"><svg class="dh-pet" width="64" height="64" viewBox="-50 -50 100 100" aria-hidden="true">${pet}<circle r="7" fill="#F4EEE2"/></svg>
          <div class="dh-vt"><div class="dh-k">${L(today ? "Today" : "The Day", today ? "आज" : "यह दिन")}</div><div class="dh-h">${esc(L(h.headline, h.headline_hi))}</div>${strong ? `<div class="dh-s">${strong}</div>` : ""}</div>
          <p class="dh-body">${esc(HI ? h.body_hi : (h.line || h.body))}</p>${h.punchline && !HI ? `<p class="dh-punch">${esc(h.punchline)}</p>` : ""}
          <button type="button" class="dh-btn" data-dh-share>${L("Share the Day", "यह दिन साझा करें")}</button></div>`,
        // Now and Best Times as their own light cards under the navy box (Arcchit, 13 Dec 2026)
        times: `${nowRow ? `<div class="card pj-nowc dh">${nowRow}${nwLists}</div>` : ""}
          <div class="card pj-best dh"><h2>${L(today ? "Best Times Today" : "Best Times", today ? "आज के श्रेष्ठ समय" : "श्रेष्ठ समय")}</h2>${ribbon}
          <div class="bt-cols"><div class="bt-use"><div class="bt-k">${L("Use", "उपयोग करें")}</div><div class="pj-bw">${wins}</div>${none}</div>${keep}</div></div>` };
    };
    // Today (Arcchit, 8 Dec 2026): each card leads with what is running now, marked Now, with its real end time even past
    // the next sunrise; what ended earlier in the day goes to a small line above it. Other days: in order from sunrise.
    const today = now && d.sunrise && d.next_sunrise && d.sunrise <= now && now < d.next_sunrise;
    const win = (t, w, cls, note) => w ? `<div class="pj-win ${cls}${isNow(w) ? " now" : ""}"><span class="pj-wn">${t}${note ? `<small>${note}</small>` : ""}</span><b>${span(w)}</b>${nowTag(w)}</div>` : "";
    const many = (t, arr, cls) => (arr || []).map(w => win(t, w, cls, `for ${esc(w.nakshatra)}`)).join("");
    const list = (arr, glyph, col, name, sub) => `<div class="pj-chog">${arr.map(x => `<div class="pj-c ${x.quality ? "q-" + x.quality : "pj-h"}${isNow(x) ? " now" : ""}">
      <span class="pj-cg" style="color:${col(x)};border-color:${col(x)}">${glyph(x)}</span>
      <span class="pj-cn">${name(x)}<small>${sub(x)}</small></span>
      <span class="pj-ct">${hm(x.start)} – ${hm(x.end)}</span>${nowTag(x)}</div>`).join("")}</div>`;
    const QL = { best: "Most auspicious", good: "Auspicious", neutral: "Neutral", bad: "Avoid" };
    const cRows = arr => list(arr, c => GL[c.lord], c => QCOL[c.quality], c => `<b>${c.name}</b>`, c => QL[c.quality]);
    // Sub-horas (Arcchit, 15 Dec 2026): each hora splits into 7 equal parts, the first ruled by its own lord, then the hora
    // order. Tapping a hora shows them; the hora running now is shown open.
    const hRows = arr => `<div class="pj-chog">${arr.map(h => `<details class="pj-hd"${isNow(h) ? " open" : ""}>
      <summary class="pj-c pj-h${isNow(h) ? " now" : ""}"><span class="pj-cg" style="color:${PC[h.lord]};border-color:${PC[h.lord]}">${GL[h.lord]}</span>
        <span class="pj-cn"><b style="color:${PC[h.lord]}">${h.lord}</b><small>${nth(h.number)} hora</small></span>
        <span class="pj-ct">${hm(h.start)} – ${hm(h.end)}</span>${nowTag(h)}<span class="pj-hchev" aria-hidden="true"></span></summary>
      ${(h.sub || []).length ? `<div class="pj-sub"><div class="pj-sk">${window.GL_I18N && window.GL_I18N.lang === "hi" ? "उप-होरा" : "Sub-horas"}</div>${h.sub.map(s => `<div class="pj-sr${isNow(s) ? " now" : ""}">
        <span class="pj-sg" style="color:${PC[s.lord]}">${GL[s.lord]}</span><span class="pj-sn">${s.lord}</span>
        <span class="pj-ct">${hm(s.start)} – ${hm(s.end)}</span></div>`).join("")}</div>` : ""}</details>`).join("")}</div>`;
    const night = now && now >= d.sunset && now < d.next_sunrise;
    const open = window._pjOpen || "";
    const sec = k => `pj-s${open === k ? " open" : ""}" data-pjs="${k}`;
    const SECS = [["pan", "Panchak and Bhadra"], ["yog", "Yogas of the Day"], ["good", "Auspicious Times"], ["bad", "Inauspicious Times"]];
    const btns = `<div class="pj-btns">${SECS.map(([k, l]) => `<button type="button" data-pjb="${k}" class="${open === k ? "on" : ""}" aria-expanded="${open === k}">${l}</button>`).join("")}</div>`;
    if (night) { if (!window._it.chog) window._it.chog = "night"; if (!window._it.hor) window._it.hor = "night"; }

    // the cards show the part of each tithi inside this Vedic day; say so when the tithi began before sunrise or runs past the next one
    const edge = t => {
      const full = (d.tithi || []).find(x => x.name === t.tithi), notes = [];
      if (t.start === d.sunrise) notes.push("Already running at sunrise.");
      if (full && t.end === d.next_sunrise && full.end > t.end) notes.push(`Runs on past the next sunrise, until ${hm(full.end)}${full.end.slice(0, 10) !== d.date ? ` (${short(full.end.slice(0, 10))})` : ""}.`);
      return notes.length ? `<p class="pj-edge muted small">${notes.map(n => `<span>${n}</span>`).join(" ")}</p>` : "";
    };
    const HY = !!(window.GL_I18N && window.GL_I18N.lang === "hi"), LY = (en, hi) => HY ? hi : en;
    const PSH = { low: "निम्न", middle: "मध्यम", high: "उच्च" };
    const tt = (d.tithi_types || []).map(t => ({ at: t.start, rank: 0, html: (() => {
      const [nick, good, avoid] = TT[t.type] || ["", "", ""];
      const amavasya = /Amavasya/.test(t.tithi);
      const av = amavasya ? "New beginnings, which are traditionally put off on Amavasya." : avoid;
      return `<div class="pj-yt${isNow(t) ? " now" : ""}">${nowTag(t)}<div class="pj-yh"><span class="pj-pill">${t.type} Tithi</span>
        <b>${esc(t.tithi.replace(/^(Shukla|Krishna) /, ""))}</b> <span class="muted">${nick}</span>
        <span class="pj-yw">${span(t)}</span></div>${edge(t)}
        <p><b class="g">Favoured:</b> ${good}</p>${av ? `<p><b class="r">Better avoided:</b> ${av}</p>` : ""}
        ${t.paksha_strength ? `<p class="pj-ps muted small">${LY(`Strength in the paksha: <b>${t.paksha_strength}</b>`, `पक्ष में बल: <b>${PSH[t.paksha_strength]}</b>`)}</p>` : ""}</div>`;
    })() }));
    const SYTAG = HY ? { good: "दिन को बल देता है", amplify: "फल बढ़ाता है" } : { good: "Lifts the day", amplify: "Multiplies" };
    const sy = (d.special_yogas || []).map(y => ({ at: y.start, rank: 1, html: `<div class="pj-sy ${y.kind}${isNow(y) ? " now" : ""}">${nowTag(y)}
      <div class="pj-yh"><span class="pj-cyt">${SYTAG[y.kind] || ""}</span><b>${esc(y.name)}</b><span class="pj-yw">${span(y)}</span></div>
      <div class="pj-why">${esc(y.why)}</div><p>${SY[y.name] || ""}</p></div>` }));
    // Classical yogas of the weekday, tithi and nakshatra, and the portions kept clear (12 Dec 2026)
    const CY = d.classical_yogas || [];
    const cyCard = y => {
      const off = (y.cancelled_by || []).length;
      const tag = y.kind === "good" ? LY("Lifts the day", "दिन को बल देता है") : y.kind === "clear" ? LY("Kept clear", "वर्जित") : off ? LY("Cancelled", "निरस्त") : LY("Avoid", "त्याज्य");
      const hi = HY && y.name_hi;
      const and = xs => xs.length > 1 ? xs.slice(0, -1).join(", ") + (hi ? " और " : " and ") + xs[xs.length - 1] : xs.join("");
      return `<div class="pj-cy ${y.kind}${off ? " off" : ""}${isNow(y) ? " now" : ""}">${nowTag(y)}
        <div class="pj-yh"><span class="pj-cyt">${tag}</span><b>${esc(hi ? y.name_hi : y.name)}</b><span class="pj-yw">${span(y)}</span></div>
        <div class="pj-why">${esc(hi ? y.why_hi : y.why)}</div>
        ${(hi ? y.about_hi : y.about) ? `<p>${esc(hi ? y.about_hi : y.about)}</p>` : ""}
        ${off ? (hi ? `<p class="pj-cancel">साथ चल रहे ${esc(and(y.cancelled_by_hi || y.cancelled_by))} से निरस्त।</p>`
          : `<p class="pj-cancel">Cancelled by ${and(y.cancelled_by.map(esc))} running at the same time.</p>`) : ""}</div>`;
    };
    const RANK = { good: 1, bad: 2, clear: 3 };
    // yogas of the same kind over the same hours share one card ("Krakacha and Vishakhya Yoga")
    const grouped = [];
    CY.forEach(y => {
      const g = grouped.find(x => x.kind === y.kind && x.start === y.start && x.end === y.end && !x.cancelled_by === !y.cancelled_by && x.kind !== "clear");
      if (g) {
        g.names.push(y.name.replace(/ Yoga$/, ""));
        if (y.name_hi) g.names_hi.push(y.name_hi.replace(/ योग$/, ""));
        if (y.about) g.abouts.push(y.about);
        if (y.about_hi) g.abouts_hi.push(y.about_hi);
        g.cancelled_by_hi = [...new Set([...(g.cancelled_by_hi || []), ...(y.cancelled_by_hi || [])])];
        if (y.verse) g.verses.push(y.verse);
        g.cancelled_by = [...new Set([...(g.cancelled_by || []), ...(y.cancelled_by || [])])];
      } else grouped.push({ ...y, names: [y.name.replace(/ Yoga$/, "")], abouts: y.about ? [y.about] : [], verses: y.verse ? [y.verse] : [],
        names_hi: y.name_hi ? [y.name_hi.replace(/ योग$/, "")] : [], abouts_hi: y.about_hi ? [y.about_hi] : [] });
    });
    grouped.forEach(g => {
      if (g.names.length > 1) {
        g.name = g.names.slice(0, -1).join(", ") + " and " + g.names.slice(-1) + " Yogas";
        g.verse = g.verses.join(", ");
        g.about = g.abouts.join(" ");
        if (g.names_hi.length === g.names.length) { g.name_hi = g.names_hi.slice(0, -1).join(", ") + " और " + g.names_hi.slice(-1) + " योग"; g.about_hi = g.abouts_hi.join(" "); }
      }
      if (!(g.cancelled_by || []).length) delete g.cancelled_by;
    });
    const cy = grouped.map(y => ({ at: y.start, rank: RANK[y.kind] || 2, html: cyCard(y) }));
    // one list in time order: tithis first at the same moment, then what lifts, then what to avoid
    // two columns (Arcchit, 13 Dec 2026): the tithis of the day on the left, every yoga on the right, each in time order
    const ord = (a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : a.rank - b.rank;
    const ys = [...sy, ...cy].sort(ord);
    const yogaList = `<div class="pj-ycol"><div class="pj-ycolh">${LY("Tithis", "तिथियाँ")}</div>${[...tt].sort(ord).map(x => x.html).join("") || `<p class="muted pj-none">${LY("No tithi data for this day.", "इस दिन का तिथि विवरण नहीं है।")}</p>`}</div>
      <div class="pj-ycol"><div class="pj-ycolh">${LY("Yogas", "योग")}</div>${ys.map(x => x.html).join("") || `<p class="muted pj-none">${LY("No yoga of note falls on this day.", "इस दिन कोई उल्लेखनीय योग नहीं है।")}</p>`}</div>`;

    // the reading has its own navy card and the five limbs a parchment Panchang card (Arcchit, 16 Dec 2026), in the app and on the website
    const SPLIT = true;
    const FK = { festival: "Festival", vrat: "Vrat", observance: "" };
    const HL = dayHighlight();
    const fest = (d.festivals || []).length ? `<div class="pj-fest"><span class="pj-fl">Festivals and Vrats</span>${d.festivals.map(f =>
      `<span class="pj-f ${esc(f.kind)}"><b>${esc(f.name)}</b>${f.time ? ` <small>${LY("Sun enters at", "सूर्य प्रवेश")} ${hm(f.time)}${dayOf(f.time, d.date)}</small>` : FK[f.kind] ? ` <small>${LY(FK[f.kind], { Festival: "त्योहार", Vrat: "व्रत" }[FK[f.kind]])}</small>` : ""}</span>`).join("")}</div>` : "";

    // compact phone header (Arcchit, 16 Dec 2026): the place and date box goes on phones; the date heads this card with
    // arrows either side, the place under it opens a sheet (place, Use My Location, calendar), and a Today pill shows on other dates
    const onToday = d.date === (place && place.timezone ? nowAt(place.timezone).slice(0, 10) : d.date);
    const town = String(label || "").split(",")[0];
    const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z"/></svg>';
    const bar = `<div class="pj-bar"><button type="button" class="pj-arr" data-pj="prev" aria-label="${LY("Previous day", "पिछला दिन")}">‹</button>
      <div class="pj-mid" data-pj="sheet" role="button" tabindex="0" aria-label="${LY("Change the place or date", "स्थान या तिथि बदलें")}"><div class="pj-bd">${esc(window.GL_I18N && window.GL_I18N.lang === "hi" && window.GL_I18N.t ? window.GL_I18N.t(d.weekday) : d.weekday.slice(0, 3))}, ${nice(d.date)}</div>
        <div class="pj-bp">${PIN}<span>${esc(town)}</span><span class="pj-chev" aria-hidden="true">▾</span>${onToday ? "" : `<span class="pj-tp" data-pj="today" role="button" tabindex="0">${LY("Today", "आज")}</span>`}</div></div>
      <button type="button" class="pj-arr" data-pj="next" aria-label="${LY("Next day", "अगला दिन")}">›</button></div>`;
    return `
      <div class="card pj-head"><div class="pj-hl"><div class="pj-day">${esc(d.weekday)}, ${nice(d.date)}</div>${bar}
        <div class="jchips pj-chips"><span class="jchip" data-month>${esc(d.month_purnimanta)}</span><span class="jchip">Vikram Samvat ${d.vikram_samvat}</span><span class="jchip">Saka ${d.saka_samvat}</span>
        <span class="jchip">${esc(d.ritu)} Ritu</span><span class="jchip">${esc(d.ayana)}</span></div></div>
        ${HL.verdict}${SPLIT ? `</div>
      <div class="card pj-head pj-panc"><h2 class="pc-h">${LY("Panchang", "पंचांग")}</h2>` : ""}
        <div class="pj-limbs">${limbRows(d, now)}</div>
        <div class="pj-sun">
          <div><span class="pj-si" style="color:#f0a35e">☀</span><span class="k">Sunrise</span><b>${sunT(d.sunrise)}</b></div>
          <div><span class="pj-si" style="color:#f0a35e">☀</span><span class="k">Sunset</span><b>${sunT(d.sunset)}</b></div>
          <div><span class="pj-si" style="color:#a9c3e6">☽</span><span class="k">Moonrise</span><b>${sunT(d.moonrise)}</b></div>
          <div><span class="pj-si" style="color:#a9c3e6">☽</span><span class="k">Moonset</span><b>${sunT(d.moonset)}</b></div></div>${fest}</div>
      ${HL.times}
      ${btns}
      <div class="card pj-pb ${sec("pan")}"><h2>Panchak and Bhadra</h2>${d.panchak || d.bhadra ? panchakBhadra(d, now, span) : '<p class="muted">Not available for this day yet.</p>'}</div>
      <div class="card pj-yogas ${sec("yog")}"><h2>Yogas of the Day</h2><p class="muted small pj-yi">${LY("The tithis of the day, and beside them, in time order, the yogas that lift the day and the times best kept clear.", "दिन की तिथियाँ, और साथ में समय के क्रम में दिन को बल देने वाले योग और वर्जित समय।")}</p><div class="pj-ylist">${yogaList}</div></div>
      <div class="grid2 pj-times">
        <div class="card pj-good ${sec("good")}"><h2>Auspicious Times</h2>
          ${win("Brahma Muhurat", d.brahma_muhurta, "good")}${win("Abhijit Muhurat", d.abhijit, "good")}${win("Vijaya Muhurat", d.vijaya_muhurta, "good")}
          ${many("Amrit Kalam", d.amrit_kalam, "good")}${win("Nishita Muhurat", d.nishita_muhurta, "good")}</div>
        <div class="card pj-bad ${sec("bad")}"><h2>Inauspicious Times</h2>
          ${win("Rahu Kaal", d.rahu_kaal, "bad")}${win("Yamaganda", d.yamaganda, "bad")}${win("Gulika Kaal", d.gulika, "bad")}
          ${(d.dur_muhurta || []).map(w => win("Dur Muhurat", w, "bad", w.start >= d.sunset ? "at night" : "")).join("")}
          ${many("Varjyam", d.varjyam, "bad")}
          <div class="pj-win bad"><span class="pj-wn">Disha Shool<small>avoid setting out towards</small></span><b>${esc(d.disha_shool)}</b></div></div></div>
      <p class="note pj-foot">For ${esc(label)}. Times in local time; the Vedic day runs from sunrise to the next sunrise. Swiss Ephemeris, Lahiri ayanamsa.${window.GL_APP ? "" : ' <a href="https://github.com/grihalok/birth-chart">Source code</a> (GNU AGPL v3).'}</p>`;
  }

  /* phones: the six section buttons under the day's header open one section at a time */
  if (!window.GL_DH_BOUND) {
    window.GL_DH_BOUND = true;
    document.addEventListener("click", async e => {
      const b = e.target.closest && e.target.closest("[data-dh-share]"); if (!b || !LAST || !LAST.d || !LAST.d.highlight) return;
      const d = LAST.d, h = d.highlight, [y, m, dd] = d.date.split("-");
      const HI = window.GL_I18N && window.GL_I18N.lang === "hi" && h.headline_hi;
      const text = HI ? `${h.headline_hi} (${window.GL_I18N.t(d.weekday)}, ${+dd} ${window.GL_I18N.t(MON[+m - 1])})।\n${h.body_hi}\n${(h.windows || []).filter(w => !w.own).map(w => `श्रेष्ठ समय: ${w.time_hi}`).join("\n")}\nगृह लोक का नवग्रह`
        : `${h.headline} (${d.weekday}, ${+dd} ${MON[+m - 1]}).\n${h.body}\n${(h.windows || []).filter(w => !w.own).map(w => `Best window: ${w.time}`).join("\n")}\nNavGraha by Griha Lok`;
      const CP = (window.Capacitor && window.Capacitor.Plugins) || {};
      if (window.GLShareCards && window.GL_SAVE_FILE) {             // the app: a picture of the day, with the text as a fallback
        try {
          const label = typeof LAST.place === "string" ? LAST.place : (LAST.place && LAST.place.label) || "";
          const blob = await window.GLShareCards.day(d, label);
          if (blob) { await window.GL_SAVE_FILE(blob, `Panchang ${+dd} ${MON[+m - 1]} ${y}.png`, "Share the Day", window.GL_SHARE_CAPTION && window.GL_SHARE_CAPTION()); return; }
        } catch {}
      }
      try { if (CP.Share) await CP.Share.share({ title: "Day's Highlight", text, dialogTitle: "Share the Day" }); else if (navigator.share) await navigator.share({ title: "Day's Highlight", text }); else if (navigator.clipboard) await navigator.clipboard.writeText(text); } catch {}
    });
  }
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

  if (!window.GL_NWT_BOUND) {
    window.GL_NWT_BOUND = true;
    const nwt = t => {
      const k = t.dataset.nwt, open = window._nwOpen === k ? "" : k; window._nwOpen = open;
      const box = t.closest(".pj-nowc"); if (!box) return;
      box.querySelectorAll("[data-nwt]").forEach(x => { x.classList.toggle("open", x.dataset.nwt === open); x.setAttribute("aria-expanded", x.dataset.nwt === open); });
      box.querySelectorAll("[data-nwx]").forEach(x => x.classList.toggle("on", x.dataset.nwx === open));
      if (LAST) { const tmp = document.createElement("div"); tmp.innerHTML = html(LAST.d, LAST.place);   // "Hide the list" wording
        box.querySelectorAll(".nw-more").forEach((m, i) => { const f = tmp.querySelectorAll(".pj-nowc .nw-more")[i]; if (f) m.innerHTML = f.innerHTML; }); }
    };
    document.addEventListener("click", e => { const t = e.target.closest && e.target.closest("[data-nwt]"); if (t) nwt(t); });
    document.addEventListener("keydown", e => { if (e.key !== "Enter" && e.key !== " ") return; const t = e.target.closest && e.target.closest("[data-nwt]"); if (t) { e.preventDefault(); nwt(t); } });
  }

  // the sheet behind the compact header: on phones the page's place and date box (.pj-tools) is hidden and opens as a
  // bottom sheet (in the app and on the page itself) or in place above the card (when the page is embedded in grihalok.com)
  (function compactHeader() {
    const $id = id => document.getElementById(id), tools = () => document.querySelector(".pj-tools");
    const MN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    let ym = null;
    const close = () => { document.body.classList.remove("pj-sheet"); const t = tools(); if (t) t.classList.remove("pj-open"); };
    function drawCal() {
      const t = tools(), c = t && t.querySelector(".pj-cal"); if (!c) return;
      const sel = ($id("pj-day") || {}).value || "", [y, m] = ym.split("-").map(Number);
      const tz = LAST && LAST.place && LAST.place.timezone;
      const td = tz ? nowAt(tz).slice(0, 10) : "";
      const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), days = new Date(Date.UTC(y, m, 0)).getUTCDate(), p2 = n => String(n).padStart(2, "0");
      let cells = ["S", "M", "T", "W", "T", "F", "S"].map(x => `<b>${x}</b>`).join("") + "<i></i>".repeat(first);
      for (let n = 1; n <= days; n++) { const v = `${y}-${p2(m)}-${p2(n)}`;
        cells += `<button type="button" data-pj="d" data-v="${v}" class="${v === sel ? "s" : ""}${v === td ? " t" : ""}">${n}</button>`; }
      c.innerHTML = `<div class="pj-calh"><button type="button" data-pj="m" data-n="-1" aria-label="Previous month">‹</button><span>${MN[m - 1]} ${y}</span>
        <button type="button" data-pj="m" data-n="1" aria-label="Next month">›</button></div><div class="pj-grid">${cells}</div>`;
    }
    function open() {
      const t = tools(); if (!t) return;
      if (!t.querySelector(".pj-cal")) {
        t.insertAdjacentHTML("afterbegin", `<div class="pj-grab" data-pj="close" aria-hidden="true"></div>`);
        t.insertAdjacentHTML("beforeend", `<div class="pj-calw"><div class="pj-calk">Date</div><div class="pj-cal"></div></div>
          <div class="pj-foot"><button type="button" class="btn ghost" data-pj="today">Today</button><button type="button" class="btn" data-pj="close">Done</button></div>`);
      }
      if (!document.querySelector(".pj-shbg")) document.body.insertAdjacentHTML("beforeend", `<div class="pj-shbg" data-pj="close"></div>`);
      ym = (($id("pj-day") || {}).value || new Date().toISOString()).slice(0, 7); drawCal();
      t.classList.add("pj-open"); document.body.classList.add("pj-sheet");
      if (document.body.classList.contains("embed")) t.scrollIntoView({ block: "start", behavior: "smooth" });
    }
    document.addEventListener("click", e => {
      if (e.target.closest && e.target.closest("#pj-suggest button")) { setTimeout(close, 60); return; }
      const b = e.target.closest && e.target.closest("[data-pj]"); if (!b) return;
      const k = b.dataset.pj, click = id => { const x = $id(id); if (x) x.click(); };
      if (k === "prev") click("pj-prev");
      else if (k === "next") click("pj-next");
      else if (k === "today") { click("pj-today"); close(); }
      else if (k === "sheet") open();
      else if (k === "close") close();
      else if (k === "m") { const [y, m] = ym.split("-").map(Number), x = new Date(Date.UTC(y, m - 1 + +b.dataset.n, 1)); ym = x.toISOString().slice(0, 7); drawCal(); }
      else if (k === "d") { const i = $id("pj-day"); if (i) { i.value = b.dataset.v; i.dispatchEvent(new Event("change", { bubbles: true })); } close(); }
    });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape") close();
      if ((e.key === "Enter" || e.key === " ") && e.target.dataset && (e.target.dataset.pj === "sheet" || e.target.dataset.pj === "today")) { e.preventDefault(); e.target.click(); }
    });
  })();

  window.GLPanchang = { html, nowAt };
})();
