/* Griha Lok chart page, part 2 of 8: Chart drawing (North, South and East Indian; labels; the transit band) and small helpers.
   One of the files that together were app.js (split 23 Dec 2026); they load in this order and share their names:
   core, charts, panes, jaimini, kp, transits, pakshi, render. */
/* ================================================================ chart drawings */
// North Indian: houses fixed, signs rotate. Box 0..400.
const N_POLY = {
  1: "200,0 300,100 200,200 100,100", 2: "0,0 200,0 100,100", 3: "0,0 100,100 0,200", 4: "0,200 100,100 200,200 100,300",
  5: "0,200 100,300 0,400", 6: "0,400 100,300 200,400", 7: "200,400 100,300 200,200 300,300", 8: "200,400 300,300 400,400",
  9: "400,400 300,300 400,200", 10: "400,200 300,300 200,200 300,100", 11: "400,200 300,100 400,0", 12: "400,0 300,100 200,0" };
const N_TXT = { 1: [200, 92], 2: [100, 38], 3: [36, 100], 4: [100, 192], 5: [36, 300], 6: [100, 362], 7: [200, 292], 8: [300, 362],
  9: [364, 300], 10: [300, 192], 11: [364, 100], 12: [300, 38] };
const N_NUM = { 1: [200, 182], 2: [100, 86], 3: [84, 104], 4: [182, 204], 5: [84, 304], 6: [100, 324], 7: [200, 226], 8: [300, 324],
  9: [316, 304], 10: [218, 204], 11: [316, 104], 12: [300, 86] };
// South Indian: signs fixed. [col,row] in a 4x4 grid of 100.
const S_CELL = [[1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0]];
// East Indian: signs fixed, Aries in the top middle box and the signs running anticlockwise; the four corner boxes are
// split by diagonals from the outer corners. Per sign: polygon, safe box for labels, and the sign name's [x, y, anchor].
const E_CELL = [
  ["133.3,0 266.7,0 266.7,133.3 133.3,133.3", [137, 20, 263, 129], [139, 14, "start"]],            // Aries
  ["0,0 133.3,0 133.3,133.3", [72, 18, 131, 70], [128, 14, "end"]],                                // Taurus
  ["0,0 133.3,133.3 0,133.3", [4, 66, 64, 116], [6, 128, "start"]],                                // Gemini
  ["0,133.3 133.3,133.3 133.3,266.7 0,266.7", [4, 153, 129, 263], [6, 147, "start"]],              // Cancer
  ["0,266.7 133.3,266.7 0,400", [4, 284, 62, 336], [6, 280, "start"]],                             // Leo
  ["133.3,266.7 133.3,400 0,400", [70, 334, 130, 384], [128, 394, "end"]],                         // Virgo
  ["133.3,266.7 266.7,266.7 266.7,400 133.3,400", [137, 286, 263, 396], [139, 280, "start"]],      // Libra
  ["266.7,266.7 400,400 266.7,400", [270, 334, 330, 384], [272, 394, "start"]],                    // Scorpio
  ["266.7,266.7 400,266.7 400,400", [336, 284, 396, 334], [394, 280, "end"]],                      // Sagittarius
  ["266.7,133.3 400,133.3 400,266.7 266.7,266.7", [271, 153, 396, 263], [273, 147, "start"]],      // Capricorn
  ["400,0 400,133.3 266.7,133.3", [336, 70, 396, 120], [394, 128, "end"]],                         // Aquarius
  ["266.7,0 400,0 266.7,133.3", [270, 18, 328, 70], [272, 14, "start"]]];                          // Pisces
// one sign's box in the South or East Indian chart: shape, sign name, label box, centre
function signCell(s, lag) {
  if (STYLE === "east") {
    const [p, box, [nx, ny, an]] = E_CELL[s];
    return { shape: `<polygon points="${p}" class="hs${s === lag ? " lg" : ""}"/>`,
      num: `<text x="${nx}" y="${ny}" class="num" text-anchor="${an}">${SAB[s]}</text>`,
      box, c: [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], nameY: ny, tri: p.split(" ").length === 3 };
  }
  const [c, r] = S_CELL[s], x = c * 100, y = r * 100;
  return { shape: `<rect x="${x}" y="${y}" width="100" height="100" class="hs${s === lag ? " lg" : ""}"/>`,
    num: `<text x="${x + 6}" y="${y + 14}" class="num">${SAB[s]}</text>` + (s === lag ? `<line x1="${x}" y1="${y + 26}" x2="${x + 26}" y2="${y}" class="ascl"/>` : ""),
    box: [x + 4, y + 20, x + 96, y + 96], c: [x + 50, y + 58] };
}

// graha colours, chosen to stay readable on the cream chart background
const PCOL = { Sun: "#c2410c", Moon: "#3f6ea8", Mars: "#b91c1c", Mercury: "#15803d", Jupiter: "#a16207",
  Venus: "#be185d", Saturn: "#1e3a8a", Rahu: "#4b5563", Ketu: "#7c4a1e", Ascendant: "#a97c2f", Lagna: "#a97c2f", BB: "#111111" };
const degDM = d => { const m = String(d || "").match(/(\d+)°\s*(\d+)?/); return m ? `${+m[1]}:${String(m[2] || 0).padStart(2, "0")}` : ""; };
/* Widths are measured, in the language shown (the Hindi words are measured, not the English), so the pieces of a
   label never overlap; without a canvas (tests outside a browser) they fall back to an estimate. */
let MSVG = null;      // a hidden SVG text, so widths come out exactly as the chart draws them (Devanagari included)
const MTXT = () => { if (MSVG && MSVG.isConnected) return MSVG; try { const ns = "http://www.w3.org/2000/svg", sv = document.createElementNS(ns, "svg");
  sv.setAttribute("style", "position:absolute;left:-9999px;top:0;width:10px;height:10px;visibility:hidden"); sv.setAttribute("aria-hidden", "true");
  MSVG = document.createElementNS(ns, "text"); sv.appendChild(MSVG); document.body.appendChild(sv); return MSVG; } catch { return null; } };
const MCTX = (() => { try { return document.createElement("canvas").getContext("2d"); } catch { return null; } })();
const F_PN = "700 26px 'EB Garamond', serif", F_RT = "700 15px 'EB Garamond', serif", F_SM = "600 10.5px Inter, sans-serif",
  F_DG = "600 11.5px Inter, sans-serif", F_DGL = "600 13px 'EB Garamond', serif", F_KT = "700 11.5px Inter, sans-serif", F_NK = "600 12.5px 'EB Garamond', serif";
/* Measured widths are kept (24 Dec 2026, speed): measuring an SVG text makes the browser lay the page out, and a chart
   measures the same few dozen labels many times over. The store is emptied when the chart fonts arrive (render.js). */
const TW_MEMO = new Map();
const TW = (t, font, per) => { const s = window.GL_I18N && GL_I18N.lang !== "en" ? GL_I18N.t(t) : t;
  const key = font + "\u0001" + s, hit = TW_MEMO.get(key); if (hit !== undefined) return hit;
  const t2 = MTXT(); if (t2) { t2.setAttribute("style", `font:${font}`); t2.textContent = s; const w = t2.getComputedTextLength(); if (w > 0) { TW_MEMO.set(key, w); return w; } }
  if (MCTX) { MCTX.font = font; const w = MCTX.measureText(s).width; if (w > 0) { TW_MEMO.set(key, w); return w; } } return s.length * per; };
/* Graha label (Arcchit, 20 Dec 2026): two lines. The name and degree (degrees and minutes) on the first; the nakshatra
   in Cinzel capitals beneath, followed by the chara karaka (7-karaka scheme) in gold when karakas are switched on, so
   the layout stays the same with karakas on or off. Returns its width, its height and a function that draws it from a
   left edge x, centred on y. */
const F_CZ = "600 11.5px Cinzel, serif";
function labelFor(b, deg, retro, showDeg, nk, kar) {
  const c = PCOL[b] || "#2F2B26", dm = showDeg && deg ? degDM(deg) : "", d2 = dm ? dm.replace(":", "°") + "′" : "";
  const nw = TW(PAB[b], F_PN, 11), rw = retro ? TW("(R)", F_RT, 7) : 0, dw = d2 ? TW(d2, F_DGL, 6.5) : 0;
  const l1 = nw + rw + (d2 ? 4 + dw : 0);
  const nkw = nk ? TW(nk, F_CZ, 7.5) + nk.length * 0.5 + 3 : 0, kw = kar ? TW((nk ? "·\u00a0" : "") + kar, F_KT, 7) + (nk ? 2 : 0) : 0, l2 = nkw + kw;
  const w = Math.max(l1, l2), two = l2 > 0;
  const at = (x, y) => {
    const cx = x + w / 2, x1 = cx - l1 / 2, y1 = two ? y - 7 : y;
    let o = `<text x="${x1.toFixed(1)}" y="${y1.toFixed(1)}" class="pn" fill="${c}" dominant-baseline="middle">${PAB[b]}${retro ? `<tspan class="rt">(R)</tspan>` : ""}</text>`;
    if (d2) o += `<text x="${(x1 + nw + rw + 4).toFixed(1)}" y="${(y1 + 1).toFixed(1)}" class="dg" dominant-baseline="middle">${d2}</text>`;
    if (two) { const x2 = cx - l2 / 2;
      if (nk) o += `<text x="${x2.toFixed(1)}" y="${(y + 13).toFixed(1)}" class="nkc" dominant-baseline="middle">${nk}</text>`;
      if (kar) o += `<text x="${(x2 + nkw + (nk ? 2 : 0)).toFixed(1)}" y="${(y + 13).toFixed(1)}" class="kk kt" dominant-baseline="middle">${nk ? "·\u00a0" : ""}${kar}</text>`; }
    return o;
  };
  return { w, h: two ? 44 : 30, at };
}
/* The main chart style. A <style> inside an SVG applies to the whole page, so these rules also reach the Arudha,
   Ashtakavarga and other charts drawn on the same page; the chart page also adds them once at its end (render.js),
   so every chart looks the same whichever sections are drawn (23 Dec 2026). */
const CHART_STYLE = `<style>.hs{fill:#ffffff;stroke:#a97c2f;stroke-width:1.2}.hs.lg{fill:#f7ecd4}text.num{font:700 16px 'EB Garamond',serif;fill:#7a5418}
  .pn{font:700 26px 'EB Garamond',serif}.rt{font:700 15px 'EB Garamond',serif}.kk{font:700 10.5px Inter,'EB Garamond',sans-serif;fill:#8a6223}.pd{font:600 11px Inter,'EB Garamond',sans-serif;fill:#8f877b}.pd.key{font:800 11.5px Inter,'EB Garamond',sans-serif;fill:#ffffff}.pdbg{fill:#a97c2f}.pdbg.ul{fill:#2E3A56}
  .dg{font:600 13px 'EB Garamond',serif;fill:#6b645a}.kk.kt{font-size:11.5px}.nkc{font:600 11.5px Cinzel,'EB Garamond',serif;letter-spacing:.04em;fill:#2F2B26}.gap{font-size:14px}.nk{font:600 12.5px 'EB Garamond',serif;fill:#2F2B26}.asc{font:700 13px 'EB Garamond',serif;fill:#a97c2f}
  .ascl{stroke:#a97c2f;stroke-width:1.2}.nt{font:italic 600 13.5px 'EB Garamond',serif;fill:#111111}.nt.tr{font:700 15px 'EB Garamond',serif;fill:#c8641a}.nt .tt{font-size:9.5px;font-weight:800}.ttl{font:800 16px 'EB Garamond',serif;fill:#2F2B26}.sub{font:italic 14px 'EB Garamond',serif;fill:#6b645a}</style>`;
function chartSVG(lagnaSign, bodies, title, showDeg = true, bhava = null, natal = null, jai = null) {
  // jai (Rashi D1 only): {kar: {graha: "AK"…}, pads: [[{t, key}] per sign]}: karakas beside the grahas, Arudha padas in each house
  // bodies: [{b, sign, deg, retro, h?}]. bhava = {sign: [madhya sign of bhava 1..12]}: place by bhava, label by madhya sign
  // natal: optional [{b, sign}] drawn under the main grahas in small black italics (transits over the birth chart)
  const natBy = Array.from({ length: 12 }, () => []);
  // transits over the Rashi chart (16 Dec 2026): {b, sign, tr: true}, drawn in saffron with a small T above each graha
  const natTr = !!(natal && natal.some(x => x.tr));
  if (natal) natal.forEach(x => { if (x.b !== "Ascendant") natBy[x.sign].push(x.tr ? `<tspan class="tt" dy="-6">T</tspan><tspan dy="6">${PAB[x.b]}${x.retro ? "(R)" : ""}</tspan>` : PAB[x.b]); });
  const bySign = Array.from({ length: 12 }, () => []);
  const byHouse = Array.from({ length: 13 }, () => []);
  bodies.forEach(x => { bySign[bhava ? (lagnaSign + x.h - 1) % 12 : x.sign].push(x); if (x.h) byHouse[x.h].push(x); });   // South: bhava counted from the Lagna box
  /* Fit each house's labels inside a safe box: try one, two or three grahas per line, keep the layout that needs the
     least shrinking, and scale the whole stack down only if it still does not fit. Widths are estimated in chart units. */
  const kOf = b => (jai && jai.kar[b]) || "";
  /* Fit each house's labels inside its own shape (Arcchit, 19 Dec 2026): rows are stacked inside the house's safe box,
     and in the North Indian triangles each row is kept as narrow as the shape is at that height, centred on it. The
     layout (one, two or three grahas a row, widest row first) and the vertical position that allow the largest size win. */
  const ptsMemo = {}, polyPts = h => ptsMemo[h] || (ptsMemo[h] = N_POLY[h].split(" ").map(p => p.split(",").map(Number)));
  // a house's width at a height, kept per house and height (24 Dec 2026, speed): the fitting asks the same heights often
  const spanMemo = new Map();
  const spanAt = (pts, y) => {
    let m = spanMemo.get(pts); if (!m) { m = new Map(); spanMemo.set(pts, m); }
    if (m.has(y)) return m.get(y);
    const xs = []; for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
      if ((y >= Math.min(ay, by)) && (y <= Math.max(ay, by)) && ay !== by) xs.push(ax + (y - ay) * (bx - ax) / (by - ay)); }
    const r = xs.length ? [Math.min(...xs), Math.max(...xs)] : null; m.set(y, r); return r;
  };
  const place = (box, arr, nat, pref, h) => {
    const [x0, y0, x1, y1] = box;
    if (!arr.length && !(nat && nat.length)) return "";
    const pts = STYLE === "north" && h ? polyPts(h) : null, M = 5;
    const avail = (ya, yb) => {
      let l = x0, r = x1;
      if (pts) for (const y of [ya, yb]) { const sp = spanAt(pts, Math.min(Math.max(y, 0.01), 399.99)); if (!sp) return [0, -1]; l = Math.max(l, sp[0] + M); r = Math.min(r, sp[1] - M); }
      return [l, r];
    };
    const lab = arr.map(x => { const L = labelFor(x.b, x.deg, x.retro, showDeg, x.nk, kOf(x.b)); return { L, w: L.w }; });
    const natItems = []; if (nat && nat.length) { const n = nat.length > 4 ? 3 : 4; for (let i = 0; i < nat.length; i += n) natItems.push({ h: nat.slice(i, i + n).join(" "), w: Math.min(n, nat.length - i) * 18, lh: natTr ? 19 : 17, c: natTr ? "nt tr" : "nt" }); }
    // flip: the shorter row first (degree order kept), for the houses that narrow towards the top
    const rowsOf = (per, flip) => { const r = [], cut = []; let i = 0; const rem = lab.length % per;
      if (flip && rem) { cut.push([0, rem]); i = rem; } for (; i < lab.length; i += per) cut.push([i, i + per]);
      for (const [a, b] of cut) { const l = lab.slice(a, b); r.push({ parts: l.map(z => z.L), w: l.reduce((a, z) => a + z.w, 0) + 7 * (l.length - 1), lh: Math.max(...l.map(z => z.L.h)), c: "" }); } return r.concat(natItems); };
    const tryFit = (rows, k) => {     // the highest start that fits every row at size k, or null
      const tot = rows.reduce((a, r) => a + r.lh * k, 0); if (tot > y1 - y0) return null;
      const order = [];
      for (let ys = y0; ys + tot <= y1 + 0.01; ys += 1) order.push(ys);
      const mid = (y0 + y1 - tot) / 2; order.sort((p, q) => Math.abs(p - mid) - Math.abs(q - mid));
      for (const ys of order) {
        let y = ys, ok = true; const pos = [];
        for (const r of rows) { const [l, rr] = avail(y, y + r.lh * k); if (rr - l < r.w * k) { ok = false; break; } pos.push([(l + rr) / 2, y + r.lh * k / 2]); y += r.lh * k; }
        if (ok) return pos;
      }
      return null;
    };
    const fit = rows => { let lo = 0.2, hi = 1; if (tryFit(rows, 1)) return 1; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (tryFit(rows, m)) lo = m; else hi = m; } return tryFit(rows, lo) ? lo : 0.2; };
    let best = null;
    for (const per of [1, 2, 3]) for (const flip of [false, true]) {
      if (per > Math.max(1, lab.length)) continue;
      // flipped: the short last row goes first, for the houses that narrow towards the top
      const rows = rowsOf(per, flip), k = fit(rows);
      const prefBonus = per === Math.min(pref, Math.max(1, lab.length)) && !flip ? 0.005 : 0;
      if (!best || k + prefBonus > best.k + 0.01) best = { rows, k };
    }
    UNI.need = Math.min(UNI.need, best.k);
    const k = +Math.min(best.k, UNI.k).toFixed(3), pos = tryFit(best.rows, k) || best.rows.map((r, i) => [(x0 + x1) / 2, (y0 + y1) / 2 + (i - best.rows.length / 2 + 0.5) * r.lh * k]);
    return best.rows.map((r, i) => { const [rx, ry] = pos[i];
      let t; if (r.parts) { let x = rx - r.w / 2; t = r.parts.map(L => { const o = L.at(x, ry); x += L.w + 7; return o; }).join(""); }
      // a transit row's raised T sits above its letters: the row is centred on the whole, T included (23 Dec 2026)
      else t = `<text x="${rx.toFixed(1)}" y="${(ry + (r.c === "nt tr" ? 3 * k : 0)).toFixed(1)}"${r.c ? ` class="${r.c}"` : ""} text-anchor="middle" dominant-baseline="middle">${r.h}</text>`;
      return k < 1 ? `<g transform="translate(${rx.toFixed(1)} ${ry.toFixed(1)}) scale(${k}) translate(${(-rx).toFixed(1)} ${(-ry).toFixed(1)})">${t}</g>` : t; }).join("");
  };
  const prefPer = arr => (arr.some(x => x.nk) ? 1 : showDeg ? 2 : 3);
  /* One size for every graha in the chart (Arcchit, 19 Dec 2026): the houses are laid out twice, first to find the
     most any crowded house must shrink, then drawn with every house at that same size. */
  const UNI = { k: 1, need: 1 };
  const drawAll = () => {
  // safe box for the labels of each North Indian house: [x0, y0, x1, y1]
  const N_BOX = { 1: [135, 22, 265, 144], 2: [30, 6, 170, 68], 3: [4, 42, 70, 158], 4: [35, 132, 165, 258], 5: [4, 242, 70, 358],
    6: [30, 332, 170, 394], 7: [135, 232, 265, 356], 8: [230, 332, 370, 394], 9: [330, 242, 396, 358], 10: [235, 132, 365, 258],
    11: [330, 42, 396, 158], 12: [230, 6, 370, 68] };
  const SIDE = { 3: 1, 5: 1, 9: 1, 11: 1 };      // narrow side triangles of the North Indian chart
  let g = "";
  if (STYLE === "north") {
    let lab = "";
    for (let h = 1; h <= 12; h++) {
      const s = bhava ? bhava.sign[h] : (lagnaSign + h - 1) % 12;
      g += `<polygon points="${N_POLY[h]}" class="hs${h === 1 ? " lg" : ""}"/>`;
      g += `<text x="${N_NUM[h][0]}" y="${N_NUM[h][1]}" class="num" text-anchor="middle" dominant-baseline="middle">${s + 1}</text>`;
      const arr = (bhava ? byHouse[h] : bySign[s]).filter(x => x.b !== "Ascendant");
      lab += place(jai ? padBox(jai.pads[s], h, N_BOX[h]) : N_BOX[h], arr, natBy[s], SIDE[h] ? 1 : prefPer(arr), h);
    }
    g += lab;   // labels after all house shapes, so a crowded house never hides under its neighbour
    if (jai) for (let h = 1; h <= 12; h++) g += padTags(jai.pads[(lagnaSign + h - 1) % 12], "n", h);
  } else {
    let lab = "";
    for (let s = 0; s < 12; s++) {
      const cell = signCell(s, lagnaSign);
      g += cell.shape + cell.num;
      const inBox = bySign[s].filter(x => x.b !== "Ascendant");
      // East corner triangles: the padas go on the side away from the sign name, and the grahas keep clear of the name
      const nameTop = STYLE === "east" && cell.nameY < (cell.box[1] + cell.box[3]) / 2;
      let bx = cell.box.slice();
      if (STYLE === "east" && cell.tri) { if (nameTop) bx[1] += 6; else bx[3] -= 6; }
      const padTop = cell.tri && !nameTop, hasPads = jai && jai.pads[s].length;
      /* A crowded East corner (Arcchit, 24 Dec 2026, option A): what does not fit goes on the sign name's line, where
         the corner is widest. The Arudha tags, when their row is wider than the corner's label box; otherwise the
         transits, when two or more grahas already share the corner. Corners that fit are drawn as before. */
      const east = STYLE === "east" && cell.tri;
      const padW = hasPads ? jai.pads[s].reduce((a, p) => a + p.w, 0) + 4 * (jai.pads[s].length - 1) : 0;
      const padsByName = east && hasPads && padW > cell.box[2] - cell.box[0] - 4 && byName(s, padW);
      const trByName = east && !padsByName && natBy[s].length && inBox.length >= 2 && byName(s, natBy[s].length * 20);
      if (hasPads && !padsByName) { if (padTop) bx[1] += 16; else bx[3] -= 16; }
      lab += place(bx, inBox, trByName ? [] : natBy[s], inBox.some(z => z.nk) || inBox.length <= 3 ? 1 : 2);
      if (padsByName) lab += padTags(jai.pads[s], "name", s);
      else if (hasPads) lab += padTags(jai.pads[s], padTop ? "st" : "s", cell.box);
      if (trByName) { const [, , [nx, ny, an]] = E_CELL[s];
        lab += `<text x="${an === "start" ? nx + 22 : nx - 22}" y="${ny - 1.5}" class="nt tr" text-anchor="${an}">${natBy[s].join(" ")}</text>`; }
    }
    g += lab;
    g += `<text x="200" y="192" class="ttl" text-anchor="middle"${STYLE === "east" && title.length > 15 ? ' style="font-size:12.5px"' : ""}>${esc(title)}</text><text x="200" y="214" class="sub" text-anchor="middle">Lagna ${SIGNS[lagnaSign]}</text>`;
  }
  return g; };
  drawAll(); UNI.k = Math.max(UNI.need, 0.72); const g = drawAll();
  return `<svg viewBox="-2 -2 404 404" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(title)}">
  ${CHART_STYLE}
  <rect x="0" y="0" width="400" height="400" fill="#ffffff" stroke="#2E3A56" stroke-width="2"/>${g}</svg>`;
}
// Jaimini marks for the Rashi chart: each graha's chara karaka, and the twelve Arudha padas by sign (AL = A1, UL = A12)
const KAR_AB = { Atmakaraka: "AK", Amatyakaraka: "AmK", Bhratrikaraka: "BK", Matrikaraka: "MK", Putrakaraka: "PK", Gnatikaraka: "GK", Darakaraka: "DK" };
/* app: today's transits over the Rashi chart, with the Transits toggle (16 Dec 2026) */
function trOverlay() {
  if (!APPUI || store.get("gl-trn") !== "1") return null;
  if (!C._transit) { if (!C._trLoading) { C._trLoading = true; loadTransit().then(() => { C._trLoading = false; const sec = document.querySelector('.pane[data-pane="overview"]'); if (sec) { sec.innerHTML = paneOverview(); applySub(); requestAnimationFrame(fitOv); } }); } return null; }
  return C._transit.positions.filter(p => p.body !== "Ascendant").map(p => ({ b: p.body, sign: si(p.sign), deg: p.degree, retro: p.retrograde, tr: true }));
}
/* app: the karaka and Arudha labels can be switched off (remembered) */
function jaiShown() {
  if (!APPUI) return jaiMarks();
  const k = store.get("gl-kar") !== "0", a = store.get("gl-aru") !== "0";
  if (!k && !a) return null;
  const j = jaiMarks(); return { kar: k ? j.kar : {}, pads: a ? j.pads : j.pads.map(() => []) };
}
function jaiMarks() {
  const kar = {}, pads = Array.from({ length: 12 }, () => []);
  Object.entries(C.chara_karakas || {}).forEach(([k, p]) => { if (KAR_AB[k]) kar[p] = KAR_AB[k]; });
  const ap = (C.special_points && C.special_points.arudha_padas) || {};
  Object.keys(ap).map(k => +k.slice(1)).sort((a, b) => a - b).forEach(n => {
    const t = n === 1 ? "AL" : n === 12 ? "UL" : "A" + n;
    pads[si(ap["A" + n])].push({ t, key: n === 1 || n === 12, ul: n === 12, w: n === 1 || n === 12 ? 22 : t.length * 6.6 + 1 });
  });
  pads.forEach(a => a.sort((x, y) => x.key - y.key));          // the grey padas first, AL and UL last
  return { kar, pads };
}
// where the pada tags sit in each North Indian house: a band by its outer edge, so the grahas keep the rest
const N_PAD = { 1: ["row", 200, 33], 2: ["row", 100, 15], 12: ["row", 300, 15], 6: ["row", 100, 386], 8: ["row", 300, 386], 7: ["row", 200, 368],
  4: ["rowS", 8, 200], 10: ["rowE", 392, 200], 3: ["colS", 5, 40], 5: ["colS", 5, 360], 9: ["colE", 395, 360], 11: ["colE", 395, 40] };   // side houses: a column from the outer corner
// the diamonds of houses 1 and 7 narrow to a point at the chart's edge: a wider row of padas sits further in
const padAt = (h, w) => h === 1 ? ["row", 200, Math.max(33, 14 + w / 2)] : h === 7 ? ["row", 200, Math.min(368, 386 - w / 2)] : N_PAD[h];
function padBox(t, h, box) {
  if (!t.length) return box;
  const [x0, y0, x1, y1] = box, w = t.reduce((a, p) => a + p.w, 0) + 4 * (t.length - 1), mw = Math.max(...t.map(p => p.w)), [k, , y] = padAt(h, w);
  if (k === "row") {
    const tri = h !== 1 && h !== 7, n = tri ? 30 : 0, gap = tri ? 8 : 10;   // the top and bottom triangles narrow towards the centre
    return y < 200 ? [x0 + n, Math.max(y0, y + gap), x1 - n, y1] : [x0 + n, y0, x1 - n, Math.min(y1, y - gap)];
  }
  if (k === "rowS") return [Math.max(x0, 14 + w), y0, x1, y1];
  if (k === "rowE") return [x0, y0, Math.min(x1, 386 - w), y1];
  const span = 17 * t.length;                       // side houses: the column takes the corner, the grahas keep the middle
  return y < 200 ? [x0, Math.max(y0, y + span), x1, y1] : [x0, y0, x1, Math.min(y1, y - span)];
}
// room on an East corner's sign-name line, beside the name and inside the triangle, for a row this wide
function byName(s, w) {
  const [p, , [nx, ny, an]] = E_CELL[s], pts = p.split(" ").map(q => q.split(",").map(Number));
  const y = ny - 5, x0 = an === "start" ? nx + 22 : nx - 22 - w, x1 = x0 + w;
  const inside = (x, yy) => { let c = false;           // point in the triangle
    for (let i = 0, j = 2; i < 3; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > yy) !== (yj > yy) && x < (xj - xi) * (yy - yi) / (yj - yi) + xi) c = !c; } return c; };
  return [y - 7, y + 7].every(yy => inside(x0, yy) && inside(x1, yy));
}
function padTags(t, kind, where) {
  if (!t.length) return "";
  const tag = (p, x, y) => p.key
    ? `<rect x="${x}" y="${y - 7.5}" width="${p.w}" height="15" rx="7.5" class="pdbg${p.ul ? " ul" : ""}"/><text x="${x + p.w / 2}" y="${y + .5}" class="pd key" text-anchor="middle" dominant-baseline="middle">${p.t}</text>`
    : `<text x="${x}" y="${y + .5}" class="pd" dominant-baseline="middle">${p.t}</text>`;
  const row = (x, y, an) => { const tw = t.reduce((a, p) => a + p.w, 0) + 4 * (t.length - 1); let cx = an === "start" ? x : an === "end" ? x - tw : x - tw / 2;
    return t.map(p => { const o = tag(p, cx, y); cx += p.w + 4; return o; }).join(""); };
  if (kind === "name") { const [, , [nx, ny, an]] = E_CELL[where];      // an East corner: on the sign name's line
    return an === "start" ? row(nx + 22, ny - 4.5, "start") : row(nx - 22, ny - 4.5, "end"); }
  if (kind === "s") return row((where[0] + where[2]) / 2, where[3] - 6, "middle");
  if (kind === "st") return row((where[0] + where[2]) / 2, where[1] + 6, "middle");
  const [k, x, y] = padAt(where, t.reduce((a, p) => a + p.w, 0) + 4 * (t.length - 1));
  if (k === "row") return row(x, y, "middle");
  if (k === "rowS") return row(x, y, "start");
  if (k === "rowE") return row(x, y, "end");
  const step = y < 200 ? 17 : -17;
  let yy = y;
  // a column read top to bottom in either corner
  return (step < 0 ? t.slice().reverse() : t).map(p => { const o = tag(p, k === "colE" ? x - p.w : x, yy); yy += step; return o; }).join("");
}
function vargaBodies(n) {
  const vc = C.varga_charts[n];
  return C.positions.map(p => ({ b: p.body, sign: si(vc.positions[p.body].sign), deg: n === "D1" ? p.degree : vc.positions[p.body].degree, retro: p.retrograde }));
}
const degNum = d => { const m = String(d || "").match(/(\d+)°(\d+)'(\d+)?/); return m ? +m[1] + m[2] / 60 + (m[3] || 0) / 3600 : 0; };
// Rasi chart (D1) in full: Lagna, grahas and Bhrigu Bindu, each with degree and nakshatra, in degree order within a house
function rasiBodies(X = C) {
  const bb = X.special_points && X.special_points.bhrigu_bindu;
  const out = X.positions.map(p => ({ b: p.body === "Ascendant" ? "Lagna" : p.body, sign: si(p.sign), deg: p.degree, retro: p.retrograde, nk: NAK_AB[p.nakshatra] || "" }));
  if (bb && bb.position) { const [sg, dg] = bb.position.split(" "); out.push({ b: "BB", sign: si(sg), deg: dg, nk: NAK_AB[bb.nakshatra] || "" }); }
  return out.sort((a, b) => degNum(a.deg) - degNum(b.deg));
}
function vargaSVG(n, showDeg = true) {
  const vc = C.varga_charts[n], L = si(vc.lagna), tr = n === "D1" && showDeg ? trOverlay() : null, ring = !!(tr && STYLE === "north");
  const svg = chartSVG(L, n === "D1" && showDeg ? rasiBodies() : vargaBodies(n), `${VARGA_NAMES[n]} · ${n}`, showDeg, null, ring ? null : tr, n === "D1" ? jaiShown() : null);
  return ring ? trRingSVG(svg, L, tr) : svg;
}
/* North Indian Rashi chart with the transits in an outer ring (Arcchit, 19 Dec 2026, from a senior astrologer's sketch):
   the birth chart inside, a band around it divided by its diagonals carried outwards, and each transiting graha in the
   band beside the house it occupies, in saffron with a small T. South and East charts keep the transits in the houses. */
function trRingSVG(inner, L, tr, label = "Rashi chart with today's transits in the outer ring") {
  // with degrees (23 Dec 2026, from users): each transiting graha with its degree and minutes beneath it, in a wider band
  const B = 68, W = 400 + 2 * B, m = 100 + B / 2, by = Array.from({ length: 13 }, () => []);
  tr.forEach(x => by[(x.sign - L + 12) % 12 + 1].push(x));
  const nm = x => `<tspan class="tt" dy="-6">T</tspan><tspan dy="6">${PAB[x.b]}</tspan>${x.retro ? "<tspan>(R)</tspan>" : ""}`;   // (R) on its own, so Hindi shows (व)
  const dg = x => shortDeg(x.deg || "").replace(/'$/, "′");
  // [x, y, "r" row | "c" column] at the middle of each house's part of the band
  const P = { 1: [B + 200, B * .3, "r"], 2: [m, B / 2, "r"], 12: [W - m, B / 2, "r"], 3: [B / 2, m, "c"], 4: [B * .3, B + 200, "c"], 5: [B / 2, W - m, "c"],
    6: [m, W - B / 2, "r"], 7: [B + 200, W - B * .3, "r"], 8: [W - m, W - B / 2, "r"], 9: [W - B / 2, W - m, "c"], 10: [W - B * .3, B + 200, "c"], 11: [W - B / 2, m, "c"] };
  let t = "";
  /* The four triangles of the band (houses 1, 4, 7, 10) narrow towards the birth chart, so two or more transits there
     are fitted (23 Dec 2026, found by the picture checks): each one's name and degree are measured, kept towards the
     wide edge, and the group made only as much smaller as it needs to stay clear of the lines. One transit alone is
     drawn as before. */
  const TRI = { 1: [[200, 0], [2 * B + 200, 0], [B + 200, B]], 7: [[200, W], [2 * B + 200, W], [B + 200, W - B]],
    4: [[0, 200], [0, 2 * B + 200], [B, B + 200]], 10: [[W, 200], [W, 2 * B + 200], [W - B, B + 200]] };
  const inTri = (T, [px, py], m) => T.every(([ax, ay], i) => { const [bx, by2] = T[(i + 1) % 3], [cx, cy] = T[(i + 2) % 3];
    const side = (qx, qy) => (bx - ax) * (qy - ay) - (by2 - ay) * (qx - ax), s0 = Math.sign(side(cx, cy)), L = Math.hypot(bx - ax, by2 - ay);
    return s0 * side(px, py) / L >= m; });
  const fitTri = (h, a) => {
    const T = TRI[h], col = h === 4 || h === 10, wn = a.map(g => TW(PAB[g.b] + (g.retro ? "(R)" : ""), "700 17px 'EB Garamond', serif", 9) + 5),
      wd = a.map(g => TW(dg(g), "600 12px 'EB Garamond', serif", 6.5)), wmax = Math.max(...wn, ...wd);
    for (let k = 1; k >= 0.55; k -= 0.025) {
      // item centres before scaling, then scaled towards the wide edge's middle
      const o = { 1: [B + 200, 0], 7: [B + 200, W], 4: [0, B + 200], 10: [W, B + 200] }[h];
      // side by side, each pair as far apart as their own widths need; the name's top 4 units in from the frame
      const wi = a.map((g, i) => Math.max(wn[i], wd[i])), xs = [0];
      for (let i = 1; i < a.length; i++) xs.push(xs[i - 1] + (wi[i - 1] + wi[i]) / 2 + 4);
      const mid = (xs[0] + xs[xs.length - 1]) / 2;
      const pts = a.map((g, i) => col
        ? [h === 4 ? wmax / 2 + 6 : -(wmax / 2 + 6), (i - (a.length - 1) / 2) * 34]
        : [xs[i] - mid, h === 1 ? 22 : -21]).map(([dx, dy]) => [o[0] + dx * k, o[1] + dy * k]);
      const ok = a.every((g, i) => { const [cx, cy] = pts[i];
        const boxes = [[cx - wn[i] / 2 * k, cy - 18 * k, cx + wn[i] / 2 * k, cy + 2 * k], [cx - wd[i] / 2 * k, cy + 6 * k, cx + wd[i] / 2 * k, cy + 17 * k]];
        return boxes.every(([x0, y0, x1, y1]) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].every(q => inTri(T, q, 2))); });
      if (ok || k < 0.575) return { k, pts };
    }
  };
  for (let h = 1; h <= 12; h++) {
    const [x, y, k] = P[h], a = by[h]; if (!a.length) continue;
    if (TRI[h] && a.length > 1) {
      const { k: sc, pts } = fitTri(h, a);
      a.forEach((g, i) => { const [cx, cy] = pts[i];
        t += `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(${sc.toFixed(3)})"><text x="0" y="-6" class="rg" text-anchor="middle" dominant-baseline="middle">${nm(g)}</text>`
          + `<text x="0" y="12" class="rd" text-anchor="middle" dominant-baseline="middle">${dg(g)}</text></g>`; });
      continue;
    }
    const tight = (h === 1 || h === 7) ? a.length > 2 : a.length > 3, gap = tight ? 40 : 50, fs = tight ? ' style="font-size:14.5px"' : "";
    const one = (g, cx, cy) => `<text x="${cx}" y="${cy - 6}" class="rg"${fs} text-anchor="middle" dominant-baseline="middle">${nm(g)}</text>`
      + `<text x="${cx}" y="${cy + 12}" class="rd" text-anchor="middle" dominant-baseline="middle">${dg(g)}</text>`;
    if (k === "r") a.forEach((g, i) => { t += one(g, x + (i - (a.length - 1) / 2) * gap, y + 2); });
    else { const st = a.length > 4 ? 30 : 34, y0 = y - (a.length - 1) * st / 2; a.forEach((g, i) => { t += one(g, x, y0 + i * st); }); }
  }
  const ln = (a, b, c, d) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" class="rl"/>`;
  const lines = ln(0, 0, B, B) + ln(W, 0, W - B, B) + ln(0, W, B, W - B) + ln(W, W, W - B, W - B)
    + ln(B + 200, B, 200, 0) + ln(B + 200, B, 2 * B + 200, 0) + ln(B + 200, W - B, 200, W) + ln(B + 200, W - B, 2 * B + 200, W)
    + ln(B, B + 200, 0, 200) + ln(B, B + 200, 0, 2 * B + 200) + ln(W - B, B + 200, W, 200) + ln(W - B, B + 200, W, 2 * B + 200);
  return `<svg viewBox="-2 -2 ${W + 4} ${W + 4}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}" class="trring">
  <style>.rl{stroke:#a97c2f;stroke-width:1.1}.rg{font:700 17px 'EB Garamond',serif;fill:#c8641a}.rg .tt{font-size:11px;font-weight:800}.rd{font:600 12px 'EB Garamond',serif;fill:#9a5a1c}</style>
  <rect x="0" y="0" width="${W}" height="${W}" fill="#fbf6ea" stroke="#2E3A56" stroke-width="2"/>${lines}
  <svg x="${B}" y="${B}" width="400" height="400" viewBox="-2 -2 404 404">${inner.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "")}</svg>${t}</svg>`;
}
// Rasi tulya Navamsa: navamsa signs of the grahas, read from the Rasi (D1) Lagna
function rtnSVG() {
  const d9 = C.varga_charts.D9;
  const bodies = C.positions.map(p => ({ b: p.body, sign: si(d9.positions[p.body].sign), deg: d9.positions[p.body].degree, retro: p.retrograde }));
  return chartSVG(si(C.varga_charts.D1.lagna), bodies, "Rashi Tulya Navamsa");
}
function bhavaSVG() {
  const bv = C.bhava_sripati.bhavas, sign = [null], houseOf = {};
  bv.forEach(b => { sign[b.bhava] = si(b.middle.split(" ")[0]); b.planets.forEach(p => { houseOf[p] = b.bhava; }); });
  const bodies = C.positions.filter(p => p.body !== "Ascendant").map(p => ({ b: p.body, sign: si(p.sign), deg: p.degree, retro: p.retrograde, h: houseOf[p.body] }));
  return chartSVG(sign[1], bodies, "Bhava · Sripati", true, { sign });
}
function styleSwitch(id) {
  if (APPUI) return `<select class="st-sel" data-style-sel aria-label="Chart style">${[["north", "North"], ["south", "South"], ["east", "East"]].map(([k, l]) => `<option value="${k}"${STYLE === k ? " selected" : ""}>${l}</option>`).join("")}</select>`;
  return `<span class="seg" data-style-switch="${id}"><button data-s="north" class="${STYLE === "north" ? "on" : ""}">North</button><button data-s="south" class="${STYLE === "south" ? "on" : ""}">South</button><button data-s="east" class="${STYLE === "east" ? "on" : ""}">East</button></span>`;
}
document.addEventListener("click", e => {
  const tb = e.target.closest("[data-itk]");
  if (tb) {   // information tabs: one panel at a time
    const box = tb.closest(".itabs");
    // Overview only: the open tab, tapped again, closes its panel; any tab opens it again
    const k = box.dataset.it === "ov" && tb.classList.contains("on") ? "" : tb.dataset.itk; window._it[box.dataset.it] = k;
    box.classList.toggle("closed", !k);
    box.querySelectorAll(":scope > .it-bar [data-itk]").forEach(b => { const on = !!k && b === tb; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
    box.querySelectorAll(":scope > .it-p").forEach(p => p.classList.toggle("on", p.dataset.itp === k));
    return;
  }
  const ob = e.target.closest("[data-ov]");
  if (ob) {   // phones: one small chart at a time under the Rasi chart; tap again to close
    const k = ob.dataset.ov, open = window._ovOpen === k ? "" : k; window._ovOpen = open;
    document.querySelectorAll("[data-ov]").forEach(b => { b.classList.toggle("on", b.dataset.ov === open); b.setAttribute("aria-expanded", b.dataset.ov === open); });
    document.querySelectorAll("[data-ovc]").forEach(c => c.classList.toggle("open", c.dataset.ovc === open));
    return;
  }
  if (APPUI && C) {
    const re = (k, f) => { const sec = document.querySelector(`.pane[data-pane="${k}"]`); if (sec && !sec.hasAttribute("data-todo")) { sec.innerHTML = f(); applySub(); } };
    if (e.target.closest("[data-chshare]") && window.GLShareCards) {   // Share Your Chart: Rashi, Navamsa and Bhava Chalit as a picture
      const asc = pos("Ascendant"), moon = pos("Moon"), hi = window.GL_I18N && window.GL_I18N.lang === "hi", T = x => (hi && window.GL_I18N.t ? window.GL_I18N.t(x) : x);
      const nm = (document.getElementById("r-name") || {}).textContent || "", mt = (document.getElementById("r-meta") || {}).textContent || "";
      window.GLShareCards.openChart({ name: nm.trim(), meta: mt.trim(),
        sub: hi ? `लग्न ${T(asc.sign)} · चंद्र ${T(moon.sign)}` : `Lagna ${asc.sign} · Moon in ${moon.sign}`,
        charts: { d1: { svg: vargaSVG("D1"), label: hi ? "राशि · D1" : "Rashi · D1", chip: T("Rashi"), small: "D1" },
          d9: { svg: vargaSVG("D9"), label: hi ? "नवमांश · D9" : "Navamsa · D9", chip: T("Navamsa"), small: "D9" },
          bh: { svg: bhavaSVG(), label: hi ? "भाव चलित" : "Bhava Chalit", chip: T("Bhava Chalit"), small: hi ? "श्रीपति" : "Sripati" } } });
      return;
    }
    const jt = e.target.closest("[data-jt]");
    if (jt) { const k = { kar: "gl-kar", aru: "gl-aru", trn: "gl-trn" }[jt.dataset.jt];
      store.set(k, jt.dataset.jt === "trn" ? (store.get(k) === "1" ? "0" : "1") : (store.get(k) === "0" ? "1" : "0")); re("overview", paneOverview); requestAnimationFrame(fitOv); return; }
    const ng = e.target.closest("[data-nadig]"); if (ng) { window._nadiG = ng.dataset.nadig; re("nadi", paneNadi); return; }
    if (e.target.closest("[data-nadiall]")) { window._nadiAll = true; re("nadi", paneNadi); return; }
    const vg = e.target.closest("[data-vg]"); if (vg) { window._varga = vg.dataset.vg; const sel = $("#vsel"); if (sel) sel.value = vg.dataset.vg; drawVarga(vg.dataset.vg); return; }
    const av = e.target.closest("[data-av]"); if (av) { window._avView = av.dataset.av; re("ashtaka", paneAshtaka); return; }
    const kc = e.target.closest("[data-kpc]"); if (kc) { window._kpChart = kc.dataset.kpc; re("kp", paneKP); return; }
    const tv = e.target.closest("[data-trv]"); if (tv) { window._trView = tv.dataset.trv; re("transit", paneTransit); return; }
    if (e.target.closest("[data-trall]")) { window._trAll = true; re("transit", paneTransit); return; }
  }
  if (e.target.id === "tr-now" && C) { loadTransit(); return; }
  if (e.target.id === "asp-now" && C) { loadAspTransit(); return; }
  if (e.target.id === "pp-now" && C) { loadPakshi(null, true); return; }
  const b = e.target.closest("[data-style-switch] button");
  if (!b) return;
  STYLE = b.dataset.s; store.set("gl-style", STYLE);
  renderAll(currentTab());
});

/* ================================================================ helpers */
const table = (heads, rows, cls = "") => `<div class="tbl-wrap"><table class="${cls}"><thead><tr>${heads.map(h => `<th${h.startsWith(">") ? ' class="num"' : ""}>${esc(h.replace(/^>/, ""))}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
const kv = pairs => `<dl class="kv">${pairs.filter(p => p[1] !== undefined && p[1] !== "").map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join("")}</dl>`;
const GRAHA_RE = /\b(Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn|Rahu|Ketu)\b/g;
const colourG = t => String(t ?? "").replace(GRAHA_RE, g => `<b style="color:${PCOL[g]}">${g}</b>`);   // graha names in their chart colours
const key = (k, v, d, badge) => `<div class="key${badge ? " kb" : ""}">${badge ? `<span class="jbadge">${badge}</span>` : ""}<div class="k">${esc(k)}</div><div class="v">${v}</div><div class="d">${d || ""}</div></div>`;
const pos = b => C.positions.find(p => p.body === b);
const SMALL = new Set(["a", "an", "and", "as", "at", "by", "for", "from", "in", "of", "on", "or", "the", "to", "with"]);
const titleCase = t => String(t || "").replace(/[A-Za-z][A-Za-z'’-]*/g, (w, i) => (i > 0 && SMALL.has(w.toLowerCase())) ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1));

function currentVim(date) {
  const md = C.vimshottari.find(x => x.start <= date && date < x.end); if (!md) return {};
  const ad = md.antardashas.find(x => x.start <= date && date < x.end) || {};
  const pd = (ad.pratyantars || []).find(x => x.start <= date && date < x.end) || {};
  return { md, ad, pd };
}
function currentYogini(date) {
  const md = ((C.yogini_dasha || {}).mahadashas || []).find(x => x.start <= date && date < x.end); if (!md) return null;
  return { md, ad: md.antardashas.find(x => x.start <= date && date < x.end) || {} };
}
const currentChara = date => C.chara_dasha.mahadashas.find(x => x.start <= date && date < x.end);
