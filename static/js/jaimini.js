/* Griha Lok chart page, part 4 of 8: Jaimini: karakas, Karakamsha, Arudhas, Raja Yogas, Argala, Chara Dasha and the readings.
   One of the files that together were app.js (split 23 Dec 2026); they load in this order and share their names:
   core, charts, panes, jaimini, kp, transits, pakshi, render. */
/* ================================================================ Jaimini and special points */
const KAR = [["Atmakaraka", "AK", "The soul, the self"], ["Amatyakaraka", "AmK", "Career, counsel"], ["Bhratrikaraka", "BK", "Siblings, courage"],
  ["Matrikaraka", "MK", "Mother, education"], ["Putrakaraka", "PK", "Children, intellect"], ["Gnatikaraka", "GK", "Rivals, obstacles"], ["Darakaraka", "DK", "Spouse, partners"]];
const splitPos = s => { const m = String(s || "").match(/^(\S+)\s*(.*)$/); return m ? [m[1], (m[2] || "").replace(/"$/, "").replace(/'\d\d$/, "'")] : [s, ""]; };
const gc = g => `<b style="color:${PCOL[g] || "#2F2B26"}">${g}</b>`;
const specials = sp => [["Hora Lagna", "HL", sp.hora_lagna], ["Ghati Lagna", "GL", sp.ghati_lagna], ["Bhava Lagna", "BL", sp.bhava_lagna],
  ["Sree Lagna", "SL", sp.sree_lagna], ["Pranapada", "PP", sp.pranapada_lagna], ["Varnada Lagna", "VL", sp.varnada_lagna],
  ["Gulika", "Gk", sp.gulika], ["Mandi", "Md", sp.mandi], ["Bhrigu Bindu", "BB", sp.bhrigu_bindu.position]];

/* a sign chart with short labels in each sign (Arudha padas, special lagnas) */
function labelSVG(items, title) {
  const lag = si(pos("Ascendant").sign), by = Array.from({ length: 12 }, () => []);
  items.forEach(([lab, sign, cls]) => { const k = si(sign); if (k >= 0) by[k].push([lab, cls]); });
  // nameY: in an East corner triangle the stack keeps 18 units clear of the sign name (14 Dec 2026)
  // an East corner triangle narrows quickly, so more than two labels go two to a line (23 Dec 2026, picture checks)
  const stack = (x, y, arr, nameY) => { const per = arr.length > 4 || (nameY != null && arr.length > 2) ? 2 : 1, lines = [];
    for (let i = 0; i < arr.length; i += per) lines.push(arr.slice(i, i + per));
    const half = (lines.length - 1) * 11;
    if (nameY != null) y = nameY < y ? Math.max(y, nameY + 18 + half) : Math.min(y, nameY - 18 - half);
    return lines.map((l, i) => `<text x="${x}" y="${y + (i - (lines.length - 1) / 2) * 22}" text-anchor="middle" dominant-baseline="middle">${l.map(([t, c]) => `<tspan class="lb ${c || ""}">${t}</tspan>`).join('<tspan class="gp"> </tspan>')}</text>`).join(""); };
  let g = "";
  if (STYLE === "north") {
    for (let h = 1; h <= 12; h++) { const s = (lag + h - 1) % 12;
      g += `<polygon points="${N_POLY[h]}" class="hs${h === 1 ? " lg" : ""}"/><text x="${N_NUM[h][0]}" y="${N_NUM[h][1]}" class="num" text-anchor="middle" dominant-baseline="middle">${s + 1}</text>`;
      const [x, y] = h === 1 ? [200, 88] : N_TXT[h]; g += stack(x, y, by[s]); }
  } else {
    for (let s = 0; s < 12; s++) { const cell = signCell(s, lag);
      g += cell.shape + cell.num + stack(cell.c[0], cell.c[1], by[s], STYLE === "east" && cell.tri ? cell.nameY : null); }
    g += `<text x="200" y="200" class="ttl" text-anchor="middle" dominant-baseline="middle">${title}</text>`;
  }
  return `<svg viewBox="-2 -2 404 404" xmlns="http://www.w3.org/2000/svg"><style>.hs{fill:#fff;stroke:#a97c2f;stroke-width:1.2}.hs.lg{fill:#f7ecd4}
  text.num{font:600 12px 'EB Garamond',serif;fill:#a97c2f}.lb{font:700 17px 'EB Garamond',serif;fill:#2E3A56}.lb.al{fill:#a97c2f}.lb.ul{fill:#be185d}
  .gp{font-size:10px}.ascl{stroke:#a97c2f;stroke-width:1.2}.ttl{font:800 16px 'EB Garamond',serif;fill:#2F2B26}</style>
  <rect x="0" y="0" width="400" height="400" fill="#fff" stroke="#2E3A56" stroke-width="2"/>${g}</svg>`;
}
const aspectChips = sp => (sp.jaimini_aspects || []).map(a => { const [x, y] = a.split("-"); return `<span class="jchip">${gc(x)}<span class="jx">⇄</span>${gc(y)}</span>`; }).join("");

function paneJaimini() {
  const sp = C.special_points;
  const spec = specials(sp).map(([n, , v]) => { const [s, d] = splitPos(v); return `<div class="jt small"><div class="jt-n">${n}</div><div class="jt-g"><b>${s}</b> <span class="muted">${d}</span></div></div>`; }).join("");
  const pts = [["Yogi", sp.yogi], ["Duplicate Yogi", sp.duplicate_yogi], ["Avayogi", sp.avayogi], ["Maheshwara", sp.maheshwara], ["Karakamsha", sp.karakamsha]]
    .map(([n, v]) => `<div class="jt small"><div class="jt-n">${n}</div><div class="jt-g">${PCOL[v] ? gc(v) : `<b>${v}</b>`}</div></div>`).join("");
  const items = Object.entries(sp.arudha_padas).map(([k, v]) => [k === "A1" ? "AL" : k === "A12" ? "UL" : k, v, k === "A1" ? "al" : k === "A12" ? "ul" : ""]);
  // Chara Karakas, option E (Arcchit, 18 Dec 2026): name and meaning, then the graha with its degree and sign; two columns on wide screens
  const kpos = {}; C.positions.forEach(p => { kpos[p.body] = p; });
  const kdm = d => String(d || "").replace(/^(\d+)°(\d+)'.*$/, "$1° $2′");
  const kel = `<div class="ke-list">${KAR.map(([n, ab, m], i) => { const g = C.chara_karakas[n], p = kpos[g] || {};
    return `<div class="ke-r${i === 0 ? " ak" : ""}"><span class="ke-ab">${ab}</span><span class="ke-nm"><b>${n}</b><small>${m}</small></span>`
      + `<span class="ke-g">${gc(g)}<small>${kdm(p.degree)} ${p.sign || ""}</small></span></div>`; }).join("")}</div>`;
  return `<div class="card" data-js="jk"><h2>Chara Karakas</h2>${kel}</div>
    <div class="grid2" data-js="jp" style="margin-top:1.1rem"><div class="card"><div class="chart-tools"><h2 style="margin:0">Arudha Padas</h2>${styleSwitch("jm")}</div>
      <div class="chartbox">${labelSVG(items, "Arudha")}<div class="cap">AL Arudha Lagna · UL Upapada · A2 to A11</div></div></div>
      <div class="card"><h2>Special Lagnas</h2><div class="jtiles k3">${spec}</div>
      <h3>Yogi and Karakamsha</h3><div class="jtiles k3">${pts}</div>
      <h3>Dagdha Rashis</h3><div class="jchips">${(sp.dagdha_rashis || []).map(r => `<span class="jchip">${r}</span>`).join("") || "None"}</div></div></div>
    <div class="card" data-js="jp" style="margin-top:1.1rem"><h2>Jaimini Sign Aspects</h2><div class="jchips">${aspectChips(sp)}</div></div>${jaiminiReadings()}`;
}

/* Jaimini readings (17 Dec 2026), from the engine's "jaimini" block. Rules: Arcchit's course, The Jaimini Code.
   Charts calculated before the engine had the block simply show nothing extra. */
const JSIGN_FROM = (s, n) => SIGNS[(si(s) + n - 1 + 120) % 12];
const JHOUSE = (a, b) => ((si(b) - si(a) + 12) % 12) + 1;
const jord = n => n + ({ 1: "st", 2: "nd", 3: "rd" }[n] || "th");
function jsees(a, b) {
  const i = si(a), j = si(b); if (i === j) return false;
  if (i % 3 === 2) return j % 3 === 2;
  if (i % 3 === 0) return j % 3 === 1 && j !== (i + 1) % 12;
  return j % 3 === 0 && j !== (i + 11) % 12;
}
const JHI = () => !!(window.GL_I18N && window.GL_I18N.lang === "hi");
const JKAB = { AK: "आका", AmK: "अमाका", BK: "भ्राका", MK: "माका", PK: "पुका", GK: "ज्ञाका", DK: "दाका" };
const JWORD_HI = { "Exalted": "उच्च", "Debilitated": "नीच", "Own sign": "स्वराशि", "Moolatrikona": "मूलत्रिकोण", "Vargottama": "वर्गोत्तम",
  "in the Navamsa": "नवांश में", "in Jaimini raja yogas": "जैमिनी राजयोगों में", "with a natural benefic": "नैसर्गिक शुभ ग्रह के साथ" };
const JFACT_HI = [[/^(\d+)th from the Lagna$/, "लग्न से $1वाँ"], [/^(\d+)th from the Karakamsha$/, "कारकांश से $1वाँ"],
  [/^AK (\d+)th from it$/, "आका इससे $1वाँ"], [/^holds an afflicted Moon$/, "पीड़ित चंद्र इसमें"],
  [/^GK (\w+) in or aspecting it$/, "ज्ञाका $1 इसमें या इस पर दृष्टि"], [/^hemmed by malefics$/, "पाप ग्रहों से घिरा"], [/^pada (.+)$/, "पद $1"]];
function jaiminiReadings() {
  const J = C.jaimini; if (!J) return "";
  return `<div id="jread">${jaiminiHTML(J)}</div>`;
}
window.addEventListener("gl-lang", () => { const box = document.getElementById("jread"); if (box && C && C.jaimini) box.innerHTML = jaiminiHTML(C.jaimini); });
// phones: the Karakamsha | Swamsha switch shows one chart at a time (Arcchit, 18 Dec 2026)
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest(".kk-sw [data-kk]"); if (!b) return;
  const card = b.closest(".card"), two = card && card.querySelector(".kk-two"); if (!two) return;
  two.dataset.show = b.dataset.kk;
  card.querySelectorAll(".kk-sw [data-kk]").forEach(x => x.classList.toggle("on", x === b));
});
function jaiminiHTML(J) {
  const hi = JHI(), H = (en, h) => hi ? h : en;
  const ab = k => hi ? (JKAB[k] || k) : k;
  const yname = n => hi ? n.replace(/\b(AK|AmK|PK|DK)\b/g, m => JKAB[m]).replace("5th lord", "पंचमेश").replace("Moon and Venus", "चंद्र और शुक्र")
    .replace("Moon with four or more grahas", "चार या अधिक ग्रहों से युक्त चंद्र").replace("Maharaja Yoga", "महाराज योग") : n;
  const wd = x => hi ? x.replace(/^(.+?) in the Navamsa$/, (m, d) => `${JWORD_HI["in the Navamsa"]} ${JWORD_HI[d] || d}`).replace(/^.+$/, m => JWORD_HI[m] || m) : x.charAt(0).toLowerCase() + x.slice(1);
  const hn = n => hi ? `${n}वाँ` : jord(n);
  const pos = {}; C.positions.forEach(p => { pos[p.body] = p.sign; });
  const list = a => a && a.length ? a.map(gc).join(", ") : `<span class="muted">${H("None", "कोई नहीं")}</span>`;
  const KL = J.karakamsha.sign, AK = J.karakamsha.from_atmakaraka;
  const today = new Date().toISOString().slice(0, 10);
  const range = m => `<span class="pd">${fmtDate(m.start).slice(3)}<small>${hi ? `${fmtDate(m.end).slice(3)} तक` : `to ${fmtDate(m.end).slice(3)}`}</small></span>`;
  const yrs = n => `<small>${n} ${H(n === 1 ? "year" : "years", "वर्ष")}</small>`;
  const isNow = m => m.start <= today && today < m.end;

  // Karakamsha: the Swamsha (D9 from the Karakamsha) and what is present from it
  const d9 = C.varga_charts.D9;
  const d9b = C.positions.map(p => ({ b: p.body === "Ascendant" ? "Lagna" : p.body, sign: si(d9.positions[p.body].sign), deg: d9.positions[p.body].degree }));
  const d1 = C.varga_charts.D1;
  const d1b = C.positions.map(p => ({ b: p.body === "Ascendant" ? "Lagna" : p.body, sign: si(d1.positions[p.body].sign), deg: d1.positions[p.body].degree }));
  const JRES_HI = { "work connected with government": "सरकार से जुड़ा कार्य", "renowned in one's line of work": "अपने कार्यक्षेत्र में प्रसिद्धि",
    "renowned in one's line of work, firm and lasting": "अपने कार्यक्षेत्र में स्थिर और स्थायी प्रसिद्धि" };
  const cap = x => x.charAt(0).toUpperCase() + x.slice(1);
  const ind = J.karakamsha.indications || [];
  const sut = ind.map(x => `<li class="yes"><span>${gc(x.graha)}<span class="yt">${hi ? JRES_HI[x.result] || x.result : cap(x.result)}</span></span></li>`).join("");
  const kk = `<div class="card jr" data-js="jm"><h2>${H("Karakamsha", "कारकांश")}</h2>
    <div class="jlead"><span>${H("Atmakaraka", "आत्मकारक")}</span> ${gc(AK)} <span>${H("in the Navamsa:", "नवांश में:")}</span> <b>${KL}</b></div>
    <div class="seg kk-sw" role="tablist"><button type="button" class="on" data-kk="k">${H("Karakamsha", "कारकांश")}</button><button type="button" data-kk="s">${H("Swamsha", "स्वांश")}</button></div>
    <div class="kk-two" data-show="k">
      <div class="chartbox kk-k">${chartSVG(si(KL), d1b, "Karakamsha", true)}<div class="cap">${H("Karakamsha: the Rashi chart from the Karakamsha", "कारकांश: कारकांश से राशि कुंडली")}</div></div>
      <div class="chartbox kk-s">${chartSVG(si(KL), d9b, "Swamsha", true)}<div class="cap">${H("Swamsha: the Navamsa from the Karakamsha", "स्वांश: कारकांश से नवांश")}</div></div>
    </div>
    ${sut ? `<h3>${H("From the Karakamsha", "कारकांश से")}</h3><ul class="ylist kres">${sut}</ul>` : ""}</div>`;

  // Raja yogas
  const st = y => Object.entries(y.strength || {}).filter(([, v]) => v.length).map(([g, v]) => `${g} ${v.map(wd).join(", ")}`).join("; ");
  const how = y => y.name === "Maharaja Yoga" ? (hi ? `${({ Karakamsha: "कारकांश", Lagna: "लग्न", Swamsha: "स्वांश" })[y.from]} से ${hn(y.house)}` : `${jord(y.house)} from the ${y.from}`)
    : y.link === "conjunction" ? H(`together in ${y.signs[0]}`, `${y.signs[0]} में युति`)
    : y.signs.length > 1 ? H(`mutual aspect, ${y.signs[0]} and ${y.signs[1]}`, `परस्पर दृष्टि, ${y.signs[0]} और ${y.signs[1]}`)
    : H(`aspected by ${(y.influences || []).join(", ")}`, `${(y.influences || []).join(", ")} की दृष्टि या युति`);
  const yl = J.raja_yogas.map(y => `<li class="yes"><span class="yk">${y.chart}</span><span><span class="yt"><b>${yname(y.name)}</b> · ${y.grahas.map(gc).join(H(" and ", " और "))}</span><small>${how(y)}${y.note ? " · " + H(y.note, "राजयोग और धनयोग") : ""}${st(y) ? " · " + st(y) : ""}</small></span></li>`).join("");
  const ry = `<div class="card jr" data-js="jy"><h2>${H("Jaimini Raja Yogas", "जैमिनी राजयोग")}</h2>
    <p class="note">${H("AK, AmK, PK, DK and the 5th lord joined or in mutual sign aspect, in the Rashi and the Navamsa, with the Moon and Venus yogas and Maharaja Yoga.",
      "आत्मकारक, अमात्यकारक, पुत्रकारक, दारकारक और पंचमेश की युति या परस्पर राशि दृष्टि, राशि और नवांश दोनों में; साथ में चंद्र-शुक्र योग और महाराज योग।")}</p>
    <div class="jlead"><span>${H("5th lord", "पंचमेश")}</span> ${gc(J.fifth_lord)}</div>
    <ul class="ylist">${yl || `<li><span class="muted">${H("None of these yogas is formed.", "इनमें से कोई योग नहीं बनता।")}</span></li>`}</ul></div>`;

  // Argala onto each house from the Lagna
  const gclass = { "Superior": "gS", "Above Average": "gA", "Average": "gV" };
  const gname = { "Superior": "उत्तम", "Above Average": "मध्यम से ऊपर", "Average": "सामान्य" };
  const kind = x => x.kind === "Principal" ? hn(x.house) : `${H(x.kind, { Vipareeta: "विपरीत", Trikona: "त्रिकोण" }[x.kind])} ${hn(x.house)}`;
  const ag = J.argala.map(h => {
    const rows = h.argalas.map(x => `<div class="ag-r"><i>${kind(x)}</i><span>${x.grahas.map(gc).join(", ")}${x.obstructed_by.length ? ` <span class="muted">${H("obstructed by", "विरोध:")}</span> ${x.obstructed_by.map(gc).join(", ")}` : ""}${x.holds ? "" : ` <em class="neg">${H("Blocked", "बाधित")}</em>`}</span></div>`).join("")
      || `<div class="ag-r"><span class="muted">${H("No argala", "कोई अर्गला नहीं")}</span></div>`;
    return `<div class="ag"><div class="ag-h"><b>${H(`${jord(h.house)} house`, `${h.house}वाँ भाव`)}</b> <small>${h.sign}</small>${h.grade ? `<em class="gr ${gclass[h.grade]}">${H(h.grade, gname[h.grade])}</em>` : ""}</div>${rows}</div>`;
  }).join("");
  const arg = `<div class="card jr" data-js="ja"><h2>${H("Argala", "अर्गला")}</h2>
    <p class="note">${H("The 2nd, 4th and 11th intervene; the 12th, 10th and 3rd obstruct. Three malefics in the 3rd form Vipareeta argala. Benefics alone in the 5th or 9th, with the other trine empty, form Trikona argala. Rahu and Ketu are not counted.",
      "दूसरे, चौथे और ग्यारहवें भाव के ग्रह अर्गला देते हैं; बारहवें, दसवें और तीसरे के ग्रह विरोध करते हैं। तीसरे भाव में तीन पाप ग्रह विपरीत अर्गला बनाते हैं। पाँचवें या नौवें में केवल शुभ ग्रह हों और दूसरा त्रिकोण खाली हो, तो त्रिकोण अर्गला बनती है। राहु और केतु नहीं गिने जाते।")}</p>
    <div class="ags">${ag}</div></div>`;

  // Reading the running Chara Dasha period
  const md = (C.chara_dasha.mahadashas || []).find(isNow);
  let cd = "";
  if (md) {
    const S = md.sign, ad = (md.antardashas || []).find(isNow);
    const G9 = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];
    const G7 = G9.slice(0, 7);
    const inS = G9.filter(g => pos[g] === S), asp = G7.filter(g => pos[g] !== S && jsees(pos[g], S));
    const kIn = Object.entries(J.karakas_short).filter(([g]) => pos[g] === S || (G7.includes(g) && jsees(pos[g], S))).map(([g, k]) => `${gc(g)} <small>${ab(k)}</small>`);
    const pads = Object.entries(C.special_points.arudha_padas).filter(([, v]) => v === S).map(([k]) => k === "A1" ? "AL" : k === "A12" ? "UL" : k);
    const arS = (J.argala.find(h => h.sign === S) || { argalas: [] }).argalas.filter(x => x.holds);
    const ryK = [...new Set(J.raja_yogas.filter(y => y.chart === "Rashi" && [1, 4, 7, 10].includes(JHOUSE(S, y.signs[0]))).map(y => yname(y.name)))];
    const none = `<span class="muted">${H("None", "कोई नहीं")}</span>`;
    // option H (Arcchit, 18 Dec 2026): the running period beside the seven facts on wide screens, stacked on phones
    const pct = m => { const t = Date.now(), s0 = Date.parse(m.start), e0 = Date.parse(m.end); return Math.max(0, Math.min(100, (t - s0) / (e0 - s0) * 100)).toFixed(1); };
    const yrs1 = n => H(`${n} ${n === 1 ? "year" : "years"}`, `${n} वर्ष`);
    const per = (lab, m, len) => `<div><span class="cdn-l">${lab}</span><span class="cdn-v">${m.sign}${len ? ` <small>${len}</small>` : ""}</span>`
      + `<span class="cdn-d">${hi ? `${fmtDate(m.start)} से ${fmtDate(m.end)} तक` : `${fmtDate(m.start)} to ${fmtDate(m.end)}`}</span><span class="cdn-bar"><i style="width:${pct(m)}%"></i></span></div>`;
    const facts = [
      [H("House", "भाव"), H(`${jord(JHOUSE(pos.Ascendant, S))} from the Lagna`, `लग्न से ${JHOUSE(pos.Ascendant, S)}वाँ`)],
      [H("Grahas in it", "इसमें स्थित ग्रह"), list(inS)],
      [H("Aspected by", "दृष्टि"), list(asp)],
      [H("Chara karakas", "चर कारक"), kIn.join(", ") || none],
      [H("Arudha padas", "आरूढ़ पद"), pads.join(", ") || none],
      [H("Argala onto it", "इस पर अर्गला"), arS.map(x => `${x.grahas.map(gc).join(", ")} <small>${hn(x.house)}</small>`).join(" · ") || none],
      [H("Raja yogas in kendras", "केंद्रों में राजयोग"), ryK.join(", ") || none],
    ];
    cd = `<div class="card jr" data-js="jd"><h2>${H("Reading the Chara Dasha", "चर दशा का विश्लेषण")}</h2><div class="cdh">
      <div class="cdn"><div class="cdn-k">${H("Running Now", "अभी चल रही")}</div><div class="cdn-row">
        ${per(H("Mahadasha", "महादशा"), md, yrs1(md.years))}${ad ? per(H("Antardasha", "अंतर्दशा"), ad, "") : ""}</div></div>
      <div class="cdf">${facts.map(([l, v], i) => `<div class="cdf-r"><span class="cdf-n">${i + 1}</span><span class="cdf-l">${l}</span><span class="cdf-v">${v}</span></div>`).join("")}</div>
    </div></div>`;
  }

  // Career periods from the Amatyakaraka
  const CP = J.career_periods;
  const cr = `<div class="card jr" data-js="jd"><h2>${H("Career Periods", "करियर के काल")}</h2>
    <p class="note">${H("Chara Dasha periods of the sign holding the Amatyakaraka, or with it 9th, 10th or 11th from them. The 10th is the strongest.",
      "चर दशा के वे काल जिनकी राशि में अमात्यकारक हो, या जिनसे अमात्यकारक नौवें, दसवें या ग्यारहवें भाव में हो। दसवाँ सबसे बलवान है।")}</p>
    <div class="jlead"><span>${H("Amatyakaraka", "अमात्यकारक")}</span> ${gc(CP.amatyakaraka)}${CP.qualifiers.length ? ` <small>${CP.qualifiers.map(wd).join(", ")}</small>` : ""}</div>
    <ul class="plist">${CP.periods.map(p => `<li class="${isNow(p) ? "now" : ""}">${range(p)}<span><b>${p.sign}</b> ${yrs(p.years)}<span class="why">${p.amk_house === 1 ? H("Contains the AmK", "अमाका इसमें") : H(`AmK ${jord(p.amk_house)} from it`, `अमाका इससे ${p.amk_house}वाँ`)}${p.strongest ? H(" · the strongest", " · सबसे बलवान") : ""}</span></span></li>`).join("")
      || `<li><span class="muted">${H("None in this life cycle.", "इस चक्र में कोई नहीं।")}</span></li>`}</ul></div>`;

  // Periods needing care (Jaimini arishta)
  const CA = J.care_periods;
  const fact = f => { if (!hi) return f; for (const [re, rep] of JFACT_HI) if (re.test(f)) return f.replace(re, rep); return f; };
  const ak = `<div class="card jr" data-js="jd"><h2>${H("Periods Needing Care", "सावधानी के काल")}</h2>
    <p class="note">${H("Chara Dasha periods where two or more Jaimini arishta factors meet: the 6th, 8th or 12th from the Lagna or the Karakamsha, the AK 6th, 8th or 12th from the period's sign, the Gnatikaraka and the malefics, hemming by malefics, and the padas of the 6th, 8th and 12th.",
      "चर दशा के वे काल जिनमें जैमिनी के दो या अधिक अरिष्ट कारक मिलते हैं: लग्न या कारकांश से छठा, आठवाँ या बारहवाँ भाव; दशा राशि से छठे, आठवें या बारहवें में आत्मकारक; ज्ञातिकारक और पाप ग्रह; पाप ग्रहों से घिराव; और छठे, आठवें व बारहवें भाव के पद।")}</p>
    <div class="jlead"><span>${H("Gnatikaraka", "ज्ञातिकारक")}</span> ${gc(CA.gnatikaraka)}</div>
    <ul class="plist">${CA.periods.map(p => `<li class="${isNow(p) ? "now" : ""}">${range(p)}<span><b>${p.sign}</b> ${yrs(p.years)}<span class="why">${p.factors.map(fact).join(" · ")}</span></span></li>`).join("")
      || `<li><span class="muted">${H("No period brings two factors together.", "किसी काल में दो कारक एक साथ नहीं मिलते।")}</span></li>`}</ul>
    <p class="note">${H("Not every such period brings difficulty. Look for confluence with the Vimshottari dasha before reading it.",
      "ऐसा हर काल कठिनाई नहीं लाता। फलादेश से पहले विंशोत्तरी दशा से मेल अवश्य देखें।")}</p></div>`;

  // Upapada
  const U = J.upapada;
  const up = `<div class="card jr" data-js="jp"><h2>${H("Upapada and Marriage", "उपपद और विवाह")}</h2><div class="jtiles k2">
      <div class="jt small"><div class="jt-n">${H("Upapada (UL)", "उपपद (UL)")}</div><div class="jt-g"><b>${U.sign}</b> · ${list(U.occupants)}</div></div>
      <div class="jt small"><div class="jt-n">${H("2nd from the UL", "उपपद से दूसरा")}</div><div class="jt-g"><b>${U.second_from}</b> · ${list(U.second_occupants)}</div></div>
      <div class="jt small"><div class="jt-n">${H("Lord of the UL", "उपपद का स्वामी")}</div><div class="jt-g">${gc(U.lord)} · <b>${U.lord_sign}</b></div></div>
      <div class="jt small"><div class="jt-n">${H("Darakaraka", "दारकारक")}</div><div class="jt-g">${gc(U.darakaraka)} · <b>${U.darakaraka_sign}</b></div></div></div></div>`;

  const course = `<a class="card mc-hero jcourse" href="https://www.grihalok.com/courses/jaimini-astrology" target="_top">
    <span class="mc-kick" data-noi18n>The Jaimini Code</span><h2>${H("Learn to read all of this with Arcchit", "यह सब पढ़ना सीखें, अर्चित के साथ")}</h2>
    <p>${H("Chara Karakas, Arudhas, Argala, Raja Yogas and Chara Dasha, taught live with real charts.", "चर कारक, आरूढ़, अर्गला, राजयोग और चर दशा, वास्तविक कुंडलियों के साथ लाइव कक्षाओं में।")}</p><span class="mc-btn">${H("See the Course", "पाठ्यक्रम देखें")}</span></a>`;
  return kk + ry + arg + cd + cr + ak + up + course;
}
