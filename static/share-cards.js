/* Griha Lok share cards (15 Dec 2026): pictures to send on WhatsApp, drawn on a canvas at 1080 × 1350.
   GLShareCards.day(panchangData, placeLabel) and GLShareCards.match(milanResult) both resolve to a PNG Blob.
   Every card ends with the NavGraha wordmark and "Get NavGraha on the App Store" (Google Play on Android). */
"use strict";
(function () {
  const W = 1080, H = 1350, NAVY = "#2E3A56", NAVY_D = "#1F2940", BRASS = "#a97c2f", GOLD = "#e3bc68", CREAM = "#FFFEF9",
    INK = "#2F2B26", SOFT = "#6b645a", GOOD = "#3f6b38", WARN = "#a2492f";
  const HI = () => !!(window.GL_I18N && window.GL_I18N.lang === "hi");
  const L = (en, hi) => (HI() && hi ? hi : en);
  const store = () => {
    const and = window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === "android";
    return and ? L("Get NavGraha on Google Play", "NavGraha गूगल प्ले पर पाएँ") : L("Get NavGraha on the App Store", "NavGraha ऐप स्टोर पर पाएँ");
  };
  const F = (w, px, it) => `${it ? "italic " : ""}${w} ${px}px "EB Garamond", "Noto Serif Devanagari", Georgia, serif`;
  const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  let wordmark = null;

  async function ready() {
    try { await Promise.all([document.fonts.load(F(800, 40)), document.fonts.load(F(600, 30)), document.fonts.load(F(400, 30, true))]); } catch {}
    if (!wordmark) {
      wordmark = new Image(); wordmark.src = "static/app-wordmark.png";
      try { await wordmark.decode(); } catch { wordmark = null; }
    }
  }
  function canvas() { const c = document.createElement("canvas"); c.width = W; c.height = H; return [c, c.getContext("2d")]; }
  const blob = c => new Promise(ok => c.toBlob(b => ok(b), "image/png"));
  function rr(x, c, X, Y, w, h, r) { c.beginPath(); c.moveTo(X + r, Y); c.arcTo(X + w, Y, X + w, Y + h, r); c.arcTo(X + w, Y + h, X, Y + h, r); c.arcTo(X, Y + h, X, Y, r); c.arcTo(X, Y, X + w, Y, r); c.closePath(); }
  function wrap(c, text, x, y, maxW, lh) {
    const words = String(text).split(" "); let line = "", yy = y;
    for (const w of words) { const t = line ? line + " " + w : w; if (c.measureText(t).width > maxW && line) { c.fillText(line, x, yy); line = w; yy += lh; } else line = t; }
    if (line) c.fillText(line, x, yy); return yy + lh;
  }
  function foot(c) {
    c.fillStyle = NAVY_D; c.fillRect(0, H - 128, W, 128);
    if (wordmark) { const h = 44, w = wordmark.width * h / wordmark.height; c.drawImage(wordmark, 72, H - 64 - h / 2, w, h); }
    c.textAlign = "right"; c.fillStyle = "#d5d9e4"; c.font = F(400, 25); c.fillText(L("Panchang and Kundli, every day", "पंचांग और कुंडली, हर दिन"), W - 72, H - 76);
    c.fillStyle = GOLD; c.font = F(600, 27); c.fillText(store(), W - 72, H - 40); c.textAlign = "left";
  }
  function top(c, eyebrow, title, sub, h = 288) {
    const g = c.createLinearGradient(0, 0, W, h); g.addColorStop(0, "#24304a"); g.addColorStop(.55, NAVY); g.addColorStop(1, "#3a4766");
    c.fillStyle = CREAM; c.fillRect(0, 0, W, H); c.fillStyle = g; c.fillRect(0, 0, W, h);
    c.fillStyle = GOLD; c.font = F(600, 26); c.fillText(eyebrow.toUpperCase().split("").join(String.fromCharCode(8202)), 72, 92);
    c.fillStyle = CREAM; c.font = F(600, 62); c.fillText(title, 72, 172);
    c.fillStyle = "#d5d9e4"; c.font = F(400, 32, true); c.fillText(sub, 72, 226);
    const r = c.createLinearGradient(72, 0, W - 72, 0); r.addColorStop(0, "rgba(227,188,104,0)"); r.addColorStop(.5, GOLD); r.addColorStop(1, "rgba(227,188,104,0)");
    c.fillStyle = r; c.fillRect(72, h - 3, W - 144, 3);
  }
  const hm = iso => { const [h, m] = iso.slice(11, 16).split(":").map(Number); return `${(h % 12) || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; };
  const hmShort = iso => { const [h, m] = iso.slice(11, 16).split(":").map(Number); return `${(h % 12) || 12}:${String(m).padStart(2, "0")}`; };
  const span = w => `${hm(w.start)} to ${hm(w.end)}`.replace(/ am to (.*) am$/, " to $1 am").replace(/ pm to (.*) pm$/, " to $1 pm");

  /* Today's Panchang for a town */
  async function day(d, label) {
    await ready(); const [cv, c] = canvas(), h = d.highlight || {};
    const [y, m, dd] = d.date.split("-"), hi = HI();
    top(c, L("Today's Panchang", "आज का पंचांग"), `${hi ? window.GL_I18N.t(d.weekday) : d.weekday}, ${+dd} ${hi ? window.GL_I18N.t(MON[+m - 1]) : MON[+m - 1]}`,
      `${label.split(",")[0]} · ${d.month_amanta} ${d.tithi[0].name}`);
    c.textAlign = "right"; c.fillStyle = "#d5d9e4"; c.font = F(400, 28); c.fillText(L("Sunrise", "सूर्योदय"), W - 200, 104); c.fillText(L("Sunset", "सूर्यास्त"), W - 200, 152);
    c.fillStyle = CREAM; c.font = F(600, 32); c.fillText(hm(d.sunrise), W - 72, 104); c.fillText(hm(d.sunset), W - 72, 152); c.textAlign = "left";
    // the day's reading
    let yy = 340;
    if (h.headline) {
      c.strokeStyle = BRASS; c.lineWidth = 3; c.fillStyle = "#fbf5e6"; c.beginPath(); c.arc(136, yy + 62, 62, 0, 7); c.fill(); c.stroke();
      c.textAlign = "center"; c.fillStyle = BRASS; c.font = F(800, 56); c.fillText(String(h.strength || ""), 136, yy + 74);
      c.font = F(600, 18); c.fillStyle = SOFT; c.fillText(L("OF 5", "5 में से"), 136, yy + 102); c.textAlign = "left";
      c.fillStyle = NAVY; c.font = F(800, 50); c.fillText(hi && h.headline_hi ? h.headline_hi : h.headline.replace(/\b\w/g, s => s.toUpperCase()), 228, yy + 40);
      c.fillStyle = INK; c.font = F(400, 32); yy = wrap(c, hi && h.body_hi ? h.body_hi : h.body, 228, yy + 92, W - 300, 44) + 10;
    }
    // the four limbs
    yy = Math.max(yy, 560);
    const limbs = [["Tithi", "तिथि", d.tithi], ["Nakshatra", "नक्षत्र", d.nakshatra], ["Yoga", "योग", d.yoga], ["Karana", "करण", d.karana]];
    const at = new Date(Date.now() + (d.utc_offset || 0) * 3600e3).toISOString().slice(0, 16);   // the moment of sharing, local time
    const now = list => list.find(x => x.start <= at && at < x.end) || list.find(x => x.end > at) || list[0];
    limbs.forEach(([k, khi, list], i) => {
      const x = 72 + i * 239, it = now(list); c.fillStyle = "#fff"; c.strokeStyle = "#e6dfcf"; c.lineWidth = 1.5; rr(0, c, x, yy, 221, 128, 8); c.fill(); c.stroke();
      c.fillStyle = BRASS; c.font = F(600, 20); c.fillText(L(k.toUpperCase(), khi), x + 18, yy + 36);
      c.fillStyle = INK; c.font = F(700, 30); c.fillText(it.name.replace(/^(Shukla|Krishna) /, ""), x + 18, yy + 74);
      c.fillStyle = SOFT; c.font = F(400, 22, true); c.fillText(`${L("till", "तक")} ${hm(it.end)}`, x + 18, yy + 106);
    });
    yy += 160;
    // best window and times to keep clear of
    const best = (h.windows || []).find(w => !w.own), bw = 457;
    c.fillStyle = "#eef3ea"; rr(0, c, 72, yy, bw, 220, 8); c.fill(); c.fillStyle = GOOD; c.fillRect(72, yy, 6, 220);
    c.font = F(700, 22); c.fillText(L("BEST WINDOW", "श्रेष्ठ समय"), 102, yy + 42);
    if (best) { c.fillStyle = INK; c.font = F(700, 38); c.fillText(span(best), 102, yy + 92); c.fillStyle = SOFT; c.font = F(400, 26, true); wrap(c, best.why + (best.lifts && best.lifts.length ? `, lifted by ${best.lifts.join(" and ")}` : ""), 102, yy + 132, bw - 50, 32); }
    if (d.abhijit) { c.fillStyle = SOFT; c.font = F(400, 28); c.fillText("Abhijit", 102, yy + 196); c.textAlign = "right"; c.fillStyle = INK; c.font = F(600, 28); c.fillText(span(d.abhijit), 72 + bw - 22, yy + 196); c.textAlign = "left"; }
    const bx = 72 + bw + 22; c.fillStyle = "#f6ece8"; rr(0, c, bx, yy, W - 72 - bx, 220, 8); c.fill(); c.fillStyle = WARN; c.fillRect(bx, yy, 6, 220);
    c.font = F(700, 22); c.fillText(L("KEEP CLEAR", "इनसे बचें"), bx + 30, yy + 42);
    [["Rahu Kaal", d.rahu_kaal], ["Yamaganda", d.yamaganda], ["Gulika", d.gulika]].forEach(([n, w], i) => {
      c.fillStyle = SOFT; c.font = F(400, 28); c.fillText(n, bx + 30, yy + 94 + i * 46);
      c.textAlign = "right"; c.fillStyle = INK; c.font = F(600, 28); c.fillText(span(w), W - 96, yy + 94 + i * 46); c.textAlign = "left";
    });
    yy += 262;
    // the day's Choghadiya
    c.fillStyle = NAVY; c.font = F(700, 22); c.fillText(L("DAY CHOGHADIYA", "दिन का चौघड़िया"), 72, yy);
    const segs = (d.choghadiya && d.choghadiya.day) || [], sw = (W - 144 - 7 * 6) / 8;
    segs.slice(0, 8).forEach((s, i) => {
      const x = 72 + i * (sw + 6), q = s.quality, bg = q === "bad" ? "#f4e6e1" : q === "neutral" ? "#f1eee6" : "#e4eedf", fg = q === "bad" ? "#8f3b25" : q === "neutral" ? "#5a5348" : "#2f5228";
      c.fillStyle = bg; rr(0, c, x, yy + 18, sw, 80, 6); c.fill(); c.textAlign = "center";
      c.fillStyle = fg; c.font = F(700, 25); c.fillText(s.name, x + sw / 2, yy + 54); c.fillStyle = SOFT; c.font = F(400, 20); c.fillText(hmShort(s.start), x + sw / 2, yy + 82); c.textAlign = "left";
    });
    foot(c);
    return blob(cv);
  }

  /* the result of a Kundli Milan: names, score and the three doshas, never the birth details */
  async function match(r) {
    await ready(); const [cv, c] = canvas(), [nb, ng] = r.names;
    top(c, L("Kundli Milan", "कुंडली मिलान"), `${nb} & ${ng}`, L("Ashtakoota, as in Parashara's Light", "अष्टकूट, पराशर लाइट की विधि से"));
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

  window.GLShareCards = { day, match };
})();
