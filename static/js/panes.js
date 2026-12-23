/* Griha Lok chart page, part 3 of 8: The chart page's sections: overview, divisional charts, positions, dashas, strengths and the rest.
   One of the files that together were app.js (split 23 Dec 2026); they load in this order and share their names:
   core, charts, panes, jaimini, kp, transits, pakshi, render. */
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
