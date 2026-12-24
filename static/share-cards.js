/* Griha Lok share cards (15 Dec 2026): pictures to send on WhatsApp, drawn on a canvas at 1080 × 1350.
   GLShareCards.day(panchangData, placeLabel) and GLShareCards.match(milanResult) both resolve to a PNG Blob.
   Every card ends with the NavGraha wordmark, both stores and navgraha.grihalok.com/get (24 Dec 2026, Arcchit).
   17 Dec 2026 (Arcchit): the day card is now the daily X post's card (social/x-card/xcard.js): message, Panchang panel with
   Moonrise, best window, keep clear, Choghadiya and the footer with the app icon and the App Store badge. */
"use strict";
(function () {
  const W = 1080, NAVY = "#2E3A56", NAVY_D = "#1F2940", BRASS = "#a97c2f", GOLD = "#e3bc68", CREAM = "#FFFEF9",
    INK = "#2F2B26", SOFT = "#6b645a", GOOD = "#3f6b38", WARN = "#a2492f";
  const HI = () => !!(window.GL_I18N && window.GL_I18N.lang === "hi");
  const L = (en, hi) => (HI() && hi ? hi : en);
  const F = (w, px, it) => `${it ? "italic " : ""}${w} ${px}px "EB Garamond", "Noto Serif Devanagari", Georgia, serif`;
  const spaced = t => /^[\x00-\x7F]*$/.test(t) ? t.toUpperCase().split("").join(String.fromCharCode(8202)) : t;   // letter-spacing for Latin only; it breaks Devanagari
  const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  let wordmark = null, icon = null, badge = null, play = null, H = 1350;
  // one short link for both stores (24 Dec 2026): the server sends iPhones to the App Store and Android phones to Google Play
  const GET = "navgraha.grihalok.com/get";   // H grows for a chart picture with more than one chart

  async function ready() {
    try { await Promise.all([document.fonts.load(F(800, 40)), document.fonts.load(F(600, 30)), document.fonts.load(F(400, 30, true))]); } catch {}
    if (!wordmark) {
      wordmark = new Image(); wordmark.src = "static/app-wordmark.png";
      try { await wordmark.decode(); } catch { wordmark = null; }
      icon = new Image(); icon.src = "static/app-share-icon.png"; try { await icon.decode(); } catch { icon = null; }
      badge = new Image(); badge.src = "static/badge-app-store-en.svg"; try { await badge.decode(); } catch { badge = null; }
      play = new Image(); play.src = "static/badge-google-play-en.png"; try { await play.decode(); } catch { play = null; }
    }
  }
  function canvas(h = 1350) { H = h; const c = document.createElement("canvas"); c.width = W; c.height = H; return [c, c.getContext("2d")]; }
  const blob = (c, type = "image/png") => new Promise(ok => c.toBlob(b => ok(b), type, .92));
  function rr(x, c, X, Y, w, h, r) { c.beginPath(); c.moveTo(X + r, Y); c.arcTo(X + w, Y, X + w, Y + h, r); c.arcTo(X + w, Y + h, X, Y + h, r); c.arcTo(X, Y + h, X, Y, r); c.arcTo(X, Y, X + w, Y, r); c.closePath(); }
  function wrap(c, text, x, y, maxW, lh) {
    const words = String(text).split(" "); let line = "", yy = y;
    for (const w of words) { const t = line ? line + " " + w : w; if (c.measureText(t).width > maxW && line) { c.fillText(line, x, yy); line = w; yy += lh; } else line = t; }
    if (line) c.fillText(line, x, yy); return yy + lh;
  }
  function foot(c) {   // both stores and the short link (24 Dec 2026): the picture may reach an iPhone or an Android phone
    c.fillStyle = NAVY_D; c.fillRect(0, H - 128, W, 128);
    if (wordmark) { const h = 44, w = wordmark.width * h / wordmark.height; c.drawImage(wordmark, 72, H - 64 - h / 2, w, h); }
    c.textAlign = "right"; c.fillStyle = GOLD; c.font = F(600, 27); c.fillText(L("On the App Store and Google Play", "ऐप स्टोर और गूगल प्ले पर"), W - 72, H - 76);
    c.fillStyle = "#d5d9e4"; c.font = F(400, 25); c.fillText(GET, W - 72, H - 40); c.textAlign = "left";
  }
  /* the footer of the day card, as on the daily X post (17 Dec 2026): app icon, Download the app, App Store badge */
  const FOOT = 236;
  function footApp(c) {
    const y0 = H - FOOT, g = c.createLinearGradient(0, y0, W, H); g.addColorStop(0, NAVY_D); g.addColorStop(1, NAVY);
    c.fillStyle = g; c.fillRect(0, y0, W, FOOT);
    const r = c.createLinearGradient(72, 0, W - 72, 0); r.addColorStop(0, "rgba(227,188,104,0)"); r.addColorStop(.5, GOLD); r.addColorStop(1, "rgba(227,188,104,0)");
    c.fillStyle = r; c.fillRect(72, y0, W - 144, 3);
    const s = 132, ix = 72, iy = y0 + (FOOT - s) / 2;
    if (icon) { c.save(); rr(0, c, ix, iy, s, s, 30); c.clip(); c.drawImage(icon, ix, iy, s, s); c.restore(); c.strokeStyle = "rgba(227,188,104,.6)"; c.lineWidth = 2; rr(0, c, ix, iy, s, s, 30); c.stroke(); }
    const tx = ix + s + 30;
    if (wordmark) { const h = 52, w = wordmark.width * h / wordmark.height; c.drawImage(wordmark, tx, iy + 4, w, h); }
    c.fillStyle = "#d5d9e4"; c.font = F(400, 26); c.fillText(L("Panchang, Kundli and Muhurat, every day", "पंचांग, कुंडली और मुहूर्त, हर दिन"), tx, iy + 94);
    c.fillStyle = GOLD; c.font = F(600, 27); c.fillText(L("Download the app", "ऐप डाउनलोड करें"), tx, iy + 130);
    // both store badges, one above the other, and the short link that opens the right store (24 Dec 2026)
    const bh = 58;
    if (badge) { const bw = badge.width * bh / badge.height; c.drawImage(badge, W - 72 - bw, y0 + 34, bw, bh); }
    if (play) { const ph = bh * 1.1, pw = play.width * ph / play.height; c.drawImage(play, W - 72 - pw + pw * .035, y0 + 34 + bh + 10 - (ph - bh) / 2, pw, ph); }
    c.textAlign = "right"; c.fillStyle = "#d5d9e4"; c.font = F(400, 22); c.fillText(GET, W - 72, y0 + 206); c.textAlign = "left";
  }
  function top(c, eyebrow, title, sub, h = 288) {
    const g = c.createLinearGradient(0, 0, W, h); g.addColorStop(0, "#24304a"); g.addColorStop(.55, NAVY); g.addColorStop(1, "#3a4766");
    c.fillStyle = CREAM; c.fillRect(0, 0, W, H); c.fillStyle = g; c.fillRect(0, 0, W, h);
    c.fillStyle = GOLD; c.font = F(600, 26); c.fillText(spaced(eyebrow), 72, 92);
    c.fillStyle = CREAM; c.font = F(600, 62); c.fillText(title, 72, 172);
    c.fillStyle = "#d5d9e4"; c.font = F(400, 32, true); c.fillText(sub, 72, 226);
    const r = c.createLinearGradient(72, 0, W - 72, 0); r.addColorStop(0, "rgba(227,188,104,0)"); r.addColorStop(.5, GOLD); r.addColorStop(1, "rgba(227,188,104,0)");
    c.fillStyle = r; c.fillRect(72, h - 3, W - 144, 3);
  }
  const hm = iso => { const [h, m] = iso.slice(11, 16).split(":").map(Number); return `${(h % 12) || 12}:${String(m).padStart(2, "0")} ${HI() ? (h < 12 ? "पूर्वाह्न" : "अपराह्न") : (h < 12 ? "am" : "pm")}`; };
  const hmShort = iso => { const [h, m] = iso.slice(11, 16).split(":").map(Number); return `${(h % 12) || 12}:${String(m).padStart(2, "0")}`; };
  const span = w => HI() ? `${hm(w.start)} से ${hm(w.end)}`.replace(/ (पूर्वाह्न|अपराह्न) से (.*) \1$/, " से $2 $1") : `${hm(w.start)} to ${hm(w.end)}`.replace(/ am to (.*) am$/, " to $1 am").replace(/ pm to (.*) pm$/, " to $1 pm");

  /* Today's Panchang for a town. Updated 16 Dec 2026 to the app's new look: the day's message and the gold punchline in the
     navy, then the limbs with sunrise, sunset and moonrise in a parchment Panchang panel. */
  async function day(d, label) {
    await ready(); const [cv, c] = canvas(), h = d.highlight || {};
    const [y, m, dd] = d.date.split("-"), hi = HI();
    const msg = hi && h.body_hi ? h.body_hi : (h.line || h.body || ""), punch = hi ? "" : (h.punchline || "");
    // measure the navy block first
    // a long message is set a little smaller, so the Choghadiya always fits
    const split = px => { c.font = F(400, px, true); const out = []; let ln = "";
      for (const w of msg.split(" ")) { const t = ln ? ln + " " + w : w; if (c.measureText(t).width > W - 144 && ln) { out.push(ln); ln = w; } else ln = t; }
      if (ln) out.push(ln); return out; };
    let MP = 31, LH = 42, lines = split(MP);
    if (lines.length > 3) { MP = 28; LH = 37; lines = split(MP); }
    const msgY = 338, navyH = msgY + lines.length * LH + (punch ? 52 : 0) + 34;
    const g = c.createLinearGradient(0, 0, W, navyH); g.addColorStop(0, "#24304a"); g.addColorStop(.55, NAVY); g.addColorStop(1, "#3a4766");
    c.fillStyle = CREAM; c.fillRect(0, 0, W, H); c.fillStyle = g; c.fillRect(0, 0, W, navyH);
    c.fillStyle = GOLD; c.font = F(600, 26); c.fillText(hi ? L("Today's Panchang", "आज का पंचांग") : "TODAY'S PANCHANG".split("").join(String.fromCharCode(8202)), 72, 84);
    c.fillStyle = CREAM; c.font = F(600, 62); c.fillText(`${hi ? window.GL_I18N.t(d.weekday) : d.weekday}, ${+dd} ${hi ? window.GL_I18N.t(MON[+m - 1]) : MON[+m - 1]}`, 72, 160);
    c.fillStyle = "#d5d9e4"; c.font = F(400, 32, true);
    c.fillText((() => { const base = `${label.split(",")[0]} · ${d.month_amanta} ${d.tithi[0].name}`;
        const fest = (d.festivals || []).filter(f => ["festival", "observance", "vrat"].includes(f.kind)).map(f => f.name);
        const short = `${label.split(",")[0]} · ${d.tithi[0].name}`;
        for (let k = fest.length; k > 0; k--) for (const head of [base, short]) { const t = `${head} · ${fest.slice(0, k).join(", ")}`; if (c.measureText(t).width <= W - 144) return t; }
        return base; })(), 72, 210);
    const r = c.createLinearGradient(72, 0, W - 72, 0); r.addColorStop(0, "rgba(227,188,104,0)"); r.addColorStop(.5, GOLD); r.addColorStop(1, "rgba(227,188,104,0)");
    c.fillStyle = r; c.fillRect(72, 240, W - 144, 2);
    if (h.headline) { c.fillStyle = CREAM; c.font = F(700, 40); c.fillText(hi && h.headline_hi ? h.headline_hi : h.headline.replace(/\b\w/g, s => s.toUpperCase()), 72, 296); }
    c.fillStyle = "#e6e9f0"; c.font = F(400, MP, true); lines.forEach((ln, i) => c.fillText(ln, 72, msgY + 10 + i * LH));
    if (punch) { c.fillStyle = GOLD; c.font = F(600, 23); c.fillText(punch.toUpperCase().split("").join(String.fromCharCode(8202)), 72, msgY + 10 + lines.length * LH + 28); }
    // the Panchang panel, in parchment
    let yy = navyH + 22; const ph = 200;
    const pg = c.createLinearGradient(0, yy, 0, yy + ph); pg.addColorStop(0, "#FBF4E4"); pg.addColorStop(1, "#F3E6C8");
    c.fillStyle = pg; c.strokeStyle = "#dcc79c"; c.lineWidth = 1.5; rr(0, c, 48, yy, W - 96, ph, 18); c.fill(); c.stroke();
    c.fillStyle = NAVY; c.font = F(700, 34); c.fillText(L("Panchang", "पंचांग"), 72, yy + 46);
    const mr = d.moonrise ? hm(d.moonrise) : "–";
    const sun = [[L("Sunrise", "सूर्योदय"), hm(d.sunrise)], [L("Sunset", "सूर्यास्त"), hm(d.sunset)], [L("Moonrise", "चंद्रोदय"), mr]];
    c.textAlign = "right"; let sx = W - 72;
    for (const [k, v] of sun.slice().reverse()) { c.fillStyle = NAVY; c.font = F(700, 26); c.fillText(v, sx, yy + 44); sx -= c.measureText(v).width + 10;
      c.fillStyle = SOFT; c.font = F(400, 22); c.fillText(k, sx, yy + 44); sx -= c.measureText(k).width + 26; }
    c.textAlign = "left";
    const limbs = [["Tithi", "तिथि", d.tithi], ["Nakshatra", "नक्षत्र", d.nakshatra], ["Yoga", "योग", d.yoga], ["Karana", "करण", d.karana]];
    const at = d.sunrise;   // the post goes out in the morning: the limbs running at sunrise
    const now = list => list.find(x => x.start <= at && at < x.end) || list.find(x => x.end > at) || list[0];
    const tw = (W - 144 - 3 * 14) / 4;
    limbs.forEach(([k, khi, list], i) => {
      const x = 72 + i * (tw + 14), it = now(list), ty = yy + 66; c.fillStyle = "#fff"; c.strokeStyle = "#eadcbd"; c.lineWidth = 1.5; rr(0, c, x, ty, tw, 116, 12); c.fill(); c.stroke();
      c.fillStyle = "#8a6420"; c.font = F(600, 19); c.fillText(L(k.toUpperCase(), khi), x + 16, ty + 32);
      c.fillStyle = NAVY; const nm = it.name.replace(/^(Shukla|Krishna) /, ""); let fs = 29; c.font = F(700, fs);
      while (c.measureText(nm).width > tw - 28 && fs > 18) { fs -= 1; c.font = F(700, fs); }
      c.fillText(nm, x + 16, ty + 68);
      c.fillStyle = SOFT; c.font = F(400, 21, true); c.fillText(HI() ? `${hm(it.end)} तक` : `till ${hm(it.end)}`, x + 16, ty + 98);
    });
    yy += ph + 20;
    // best window and times to keep clear of
    const best = (h.windows || []).find(w => !w.own) || (h.windows || [])[0], bw = 457, bh = 184;
    c.fillStyle = "#eef3ea"; rr(0, c, 72, yy, bw, bh, 8); c.fill(); c.fillStyle = GOOD; c.fillRect(72, yy, 6, bh);
    c.font = F(700, 22); c.fillText(L("BEST WINDOW", "श्रेष्ठ समय"), 102, yy + 40);
    if (best) { c.fillStyle = INK; c.font = F(700, 36); c.fillText(span(best), 102, yy + 86); c.fillStyle = SOFT; c.font = F(400, 25, true); c.fillText(HI() && best.why_hi ? best.why_hi : best.why, 102, yy + 122); }
    else { c.fillStyle = SOFT; c.font = F(400, 26, true); wrap(c, L("No standout window today. Keep to routine work.", "आज कोई विशेष श्रेष्ठ समय नहीं। नियमित काम करें।"), 102, yy + 86, bw - 60, 34); }
    if (d.abhijit && d.weekday !== "Wednesday") { c.fillStyle = SOFT; c.font = F(400, 27); c.fillText(L("Abhijit", "अभिजित"), 102, yy + 164); c.textAlign = "right"; c.fillStyle = INK; c.font = F(600, 27); c.fillText(span(d.abhijit), 72 + bw - 22, yy + 172); c.textAlign = "left"; }
    const bx = 72 + bw + 22; c.fillStyle = "#f6ece8"; rr(0, c, bx, yy, W - 72 - bx, bh, 8); c.fill(); c.fillStyle = WARN; c.fillRect(bx, yy, 6, bh);
    c.font = F(700, 22); c.fillText(L("KEEP CLEAR", "इनसे बचें"), bx + 30, yy + 40);
    [[L("Rahu Kaal", "राहुकाल"), d.rahu_kaal], [L("Yamaganda", "यमगण्ड"), d.yamaganda], [L("Gulika", "गुलिक"), d.gulika]].forEach(([n, w], i) => {
      c.fillStyle = SOFT; c.font = F(400, 27); c.fillText(n, bx + 30, yy + 84 + i * 40);
      c.textAlign = "right"; c.fillStyle = INK; c.font = F(600, 27); c.fillText(span(w), W - 96, yy + 84 + i * 40); c.textAlign = "left";
    });
    yy += bh + 34;
    // the day's Choghadiya, if there is room above the footer
    const segs = (d.choghadiya && d.choghadiya.day) || [], sw = (W - 144 - 7 * 6) / 8;
    if (yy + 78 <= H - FOOT - 12) {
      c.fillStyle = NAVY; c.font = F(700, 22); c.fillText(L("DAY CHOGHADIYA", "दिन का चौघड़िया"), 72, yy);
      segs.slice(0, 8).forEach((s, i) => {
        const x = 72 + i * (sw + 6), q = s.quality, bg = q === "bad" ? "#f4e6e1" : q === "neutral" ? "#f1eee6" : "#e4eedf", fg = q === "bad" ? "#8f3b25" : q === "neutral" ? "#5a5348" : "#2f5228";
        c.fillStyle = bg; rr(0, c, x, yy + 12, sw, 66, 6); c.fill(); c.textAlign = "center";
        c.fillStyle = fg; c.font = F(700, 24); c.fillText(s.name, x + sw / 2, yy + 42); c.fillStyle = SOFT; c.font = F(400, 19); c.fillText(hmShort(s.start), x + sw / 2, yy + 68); c.textAlign = "left";
      });
    }
    footApp(c);
    return blob(cv);
  }

  /* the result of a Kundli Milan: names, score and the three doshas, never the birth details */
  async function match(r) {
    await ready(); const [cv, c] = canvas(), [nb, ng] = r.names;
    top(c, L("Marriage Matching", "कुंडली मिलान"), `${nb} & ${ng}`, L("Ashtakoota and Mangal Dosha", "अष्टकूट और मंगल दोष"));
    const v = window.GLMilan ? window.GLMilan.verdict(r.total) : ["", "good"], ring = 200, cx = W / 2, cy = 520;
    c.lineWidth = 26; c.strokeStyle = "#eee9dd"; c.beginPath(); c.arc(cx, cy, ring, 0, 7); c.stroke();
    c.strokeStyle = BRASS; c.lineCap = "round"; c.beginPath(); c.arc(cx, cy, ring, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * r.total / 36); c.stroke(); c.lineCap = "butt";
    c.textAlign = "center"; c.fillStyle = NAVY; c.font = F(800, 120);
    const t = r.total % 1 ? `${Math.floor(r.total)}½` : String(r.total); c.fillText(t, cx, cy + 30);
    c.fillStyle = SOFT; c.font = F(400, 36); c.fillText(L("of 36 gunas", "36 में से गुण"), cx, cy + 86);
    c.fillStyle = v[1] === "bad" ? WARN : v[1] === "mid" ? BRASS : GOOD; c.font = F(800, 58); c.fillText(v[0], cx, 830);
    const ks = r.kootas.filter(k => k.dosha !== null);
    ks.forEach((k, i) => {
      const x = 72 + i * 319, y = 890; c.textAlign = "left"; c.fillStyle = k.dosha ? "#f6ece8" : "#eef3ea"; rr(0, c, x, y, 298, 130, 8); c.fill();
      c.fillStyle = k.dosha ? WARN : GOOD; c.font = F(700, 24); c.fillText(k.koota.toUpperCase(), x + 24, y + 44);
      c.fillStyle = INK; c.font = F(600, 32); c.fillText(k.dosha ? L("Dosha", "दोष") : L("No dosha", "दोष नहीं"), x + 24, y + 96);
    });
    c.textAlign = "center"; c.fillStyle = SOFT; c.font = F(400, 30, true);
    const m = r.mangal ? r.mangal.result : "none";
    c.fillText(m === "none" ? L("Neither is Mangalik.", "कोई मांगलिक नहीं।") : m === "cancelled" ? L("Mangal dosha cancelled.", "मंगल दोष का परिहार।") : L("Mangal dosha present.", "मंगल दोष है।"), cx, 1100);
    c.fillText(L("Match your own kundlis in NavGraha.", "अपनी कुंडलियाँ NavGraha में मिलाएँ।"), cx, 1150); c.textAlign = "left";
    foot(c);
    return blob(cv);
  }

  /* ------------------------------------------------------------ the birth chart as a picture (Arcchit, 17 Dec 2026)
     Rashi D1, Navamsa D9 and Bhava Chalit, any of them. One chart: 1080 × 1350. Two or three: the first large,
     the others side by side below it, in one tall picture. The name is shown by default; the birth date, time and
     place only when the person turns them on. JPEG. */
  let fontCSS = null;
  async function fonts() {   // a chart drawn as an image cannot see the page's fonts, so they travel inside the SVG
    if (fontCSS !== null) return fontCSS;
    const want = [["EB Garamond", 400, "eb-garamond-latin-400-normal"], ["EB Garamond", 600, "eb-garamond-latin-600-normal"],
      ["EB Garamond", 700, "eb-garamond-latin-700-normal"], ["Inter", 600, "inter-latin-600-normal"], ["Inter", 800, "inter-latin-700-normal"]];
    const b64 = async f => { const r = await fetch(`static/fonts/${f}.woff2`); const a = new Uint8Array(await r.arrayBuffer()); let s = "";
      for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); };
    try { fontCSS = (await Promise.all(want.map(async ([fam, w, f]) => `@font-face{font-family:'${fam}';font-weight:${w};src:url(data:font/woff2;base64,${await b64(f)}) format('woff2')}`))).join(""); }
    catch { fontCSS = ""; }
    return fontCSS;
  }
  async function svgImage(svg, px) {
    const css = await fonts();
    const s = svg.replace("<svg ", `<svg width="${px}" height="${px}" `).replace("<style>", `<style>${css}`);
    const url = URL.createObjectURL(new Blob([s], { type: "image/svg+xml" }));
    const im = new Image(); im.src = url;
    try { await im.decode(); } catch { await new Promise(ok => { im.onload = ok; im.onerror = ok; }); }
    URL.revokeObjectURL(url); return im;
  }
  async function drawChart(c, svg, label, x, y, size) {
    c.fillStyle = "#ffffff"; rr(0, c, x - 14, y - 14, size + 28, size + 28, 18); c.fill();
    c.strokeStyle = "rgba(169,124,47,.35)"; c.lineWidth = 2; c.stroke();
    const im = await svgImage(svg, size * 2); c.drawImage(im, x, y, size, size);
    c.textAlign = "center"; c.fillStyle = BRASS; c.font = F(700, size > 600 ? 30 : 25);
    c.fillText(spaced(label), x + size / 2, y + size + (size > 600 ? 62 : 54)); c.textAlign = "left";
  }
  async function chart(o) {   // o: {name, meta, sub, charts: [{svg, label}], showName, showDetails}
    await ready(); const n = o.charts.length;
    const [cv, c] = canvas(n === 1 ? 1350 : 1960);
    const title = o.showName && o.name ? o.name : L("Janma Kundli", "जन्म कुंडली");
    top(c, L("Vedic Birth Chart", "वैदिक जन्म कुंडली"), title, o.showDetails && o.meta ? o.meta : o.sub);
    await drawChart(c, o.charts[0].svg, o.charts[0].label, 140, 330, 800);
    if (n > 1) {
      const sm = o.charts.slice(1), sz = 440, gap = 92, x0 = (W - (sm.length * sz + (sm.length - 1) * gap)) / 2;
      for (let i = 0; i < sm.length; i++) await drawChart(c, sm[i].svg, sm[i].label, x0 + i * (sz + gap), 1258, sz);
    }
    foot(c);
    return blob(cv, "image/jpeg");
  }

  /* the Share Your Chart sheet. meta: {name, meta, sub, charts: {d1: {svg, label, chip, small}, d9: …, bh: …}} */
  function openChart(meta) {
    document.querySelectorAll(".csh-dim, .csh").forEach(e => e.remove());
    const pick = new Set(["d1"]); let showName = true, showDetails = false, cur = null, busy = 0;
    const dim = document.createElement("div"); dim.className = "csh-dim";
    const sh = document.createElement("div"); sh.className = "csh"; sh.setAttribute("role", "dialog"); sh.setAttribute("aria-label", L("Share Your Chart", "अपनी कुंडली साझा करें"));
    const keys = ["d1", "d9", "bh"].filter(k => meta.charts[k]);
    sh.innerHTML = `<div class="csh-grab"></div><button type="button" class="csh-x" aria-label="${L("Close", "बंद करें")}">×</button>
      <h3>${L("Share Your Chart", "अपनी कुंडली साझा करें")}</h3>
      <div class="csh-pick">${keys.map(k => `<button type="button" data-cp="${k}" aria-pressed="${pick.has(k)}" class="${pick.has(k) ? "on" : ""}">${meta.charts[k].chip}<small>${meta.charts[k].small}</small></button>`).join("")}</div>
      <div class="csh-prev"><img alt="${L("Preview of the picture", "चित्र का पूर्वावलोकन")}"></div>
      <div class="csh-opts">
        <label class="csh-opt"><span>${L("Show name", "नाम दिखाएँ")}</span><input type="checkbox" data-co="name" checked><i></i></label>
        <label class="csh-opt"><span>${L("Show birth date, time and place", "जन्म तिथि, समय और स्थान दिखाएँ")}</span><input type="checkbox" data-co="det"><i></i></label></div>
      <div class="csh-bt"><button type="button" class="csh-save">${L("Save Image", "चित्र सहेजें")}</button><button type="button" class="csh-share">${L("Share", "साझा करें")}</button></div>`;
    document.body.append(dim, sh); document.body.classList.add("csh-on");
    requestAnimationFrame(() => { dim.classList.add("in"); sh.classList.add("in"); });
    const img = sh.querySelector(".csh-prev img");
    const close = () => { dim.classList.remove("in"); sh.classList.remove("in"); document.body.classList.remove("csh-on");
      setTimeout(() => { dim.remove(); sh.remove(); if (img.src) URL.revokeObjectURL(img.src); }, 260); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", esc);
    async function render() {
      const me = ++busy; sh.classList.add("busy");
      const b = await chart({ name: meta.name, meta: meta.meta, sub: meta.sub, showName, showDetails, charts: keys.filter(k => pick.has(k)).map(k => meta.charts[k]) });
      if (me !== busy) return;
      cur = b; if (img.src) URL.revokeObjectURL(img.src); img.src = URL.createObjectURL(b); sh.classList.remove("busy");
    }
    const fname = () => `NavGraha ${showName && meta.name ? meta.name + " " : ""}Chart.jpg`.replace(/[\\/:*?"<>|]/g, "");
    sh.addEventListener("click", async e => {
      if (e.target.closest(".csh-x")) { close(); return; }
      const cp = e.target.closest("[data-cp]");
      if (cp) { const k = cp.dataset.cp; if (pick.has(k)) { if (pick.size > 1) pick.delete(k); } else pick.add(k);
        sh.querySelectorAll("[data-cp]").forEach(x => { const on = pick.has(x.dataset.cp); x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); }); render(); return; }
      const save = e.target.closest(".csh-save"), share = e.target.closest(".csh-share");
      if (!(save || share) || !cur) return;
      const name = fname();
      try {
        if (window.GL_SAVE_FILE) await window.GL_SAVE_FILE(cur, name, save ? L("Save the Chart", "कुंडली सहेजें") : L("Share the Chart", "कुंडली साझा करें"),
          share && window.GL_SHARE_CAPTION ? window.GL_SHARE_CAPTION() : undefined);
        else if (share && navigator.canShare && navigator.canShare({ files: [new File([cur], name, { type: "image/jpeg" })] })) await navigator.share({ files: [new File([cur], name, { type: "image/jpeg" })], title: name });
        else { const a = document.createElement("a"); a.href = URL.createObjectURL(cur); a.download = name; a.click(); }
      } catch {}
    });
    sh.addEventListener("change", e => { const co = e.target.closest("[data-co]"); if (!co) return;
      if (co.dataset.co === "name") showName = co.checked; else showDetails = co.checked; render(); });
    dim.addEventListener("click", close);
    render();
  }

  window.GLShareCards = { day, match, chart, openChart };
})();
