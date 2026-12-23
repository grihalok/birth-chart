/* Griha Lok chart page, part 5 of 8: KP (Krishnamurti Paddhati) and the Western aspects tables.
   One of the files that together were app.js (split 23 Dec 2026); they load in this order and share their names:
   core, charts, panes, jaimini, kp, transits, pakshi, render. */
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
