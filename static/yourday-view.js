/* NavGraha: Your Day (Arcchit, 22 Dec 2026). The day read for the user's own chart, from /api/yourday.
   App only (loaded by app/build-www.mjs after app-shell.js's helpers). GLYourDay.card(), .screen(), .sheet() return HTML;
   app-shell.js decides where they go. Every reading shows its reason (design rule 4, "Show why"). */
"use strict";
(function () {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const MON_HI = ["जन॰", "फ़र॰", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अग॰", "सित॰", "अक्टू॰", "नव॰", "दिस॰"];
  const HIW = { Libra: "तुला", Aries: "मेष", Taurus: "वृषभ", Gemini: "मिथुन", Cancer: "कर्क", Leo: "सिंह", Virgo: "कन्या",
    Scorpio: "वृश्चिक", Sagittarius: "धनु", Capricorn: "मकर", Aquarius: "कुम्भ", Pisces: "मीन",
    Sun: "सूर्य", Moon: "चंद्र", Mars: "मंगल", Mercury: "बुध", Jupiter: "गुरु", Venus: "शुक्र", Saturn: "शनि", Rahu: "राहु", Ketu: "केतु",
    Janma: "जन्म", Sampat: "सम्पत", Vipat: "विपत", Kshema: "क्षेम", Pratyak: "प्रत्यक", Sadhana: "साधन", Naidhana: "नैधन", Mitra: "मित्र", "Parama Mitra": "परम मित्र",
    Vulture: "गिद्ध", Owl: "उल्लू", Crow: "कौआ", Cock: "मुर्गा", Peacock: "मोर",
    Ruling: "शासन", Eating: "भोजन", Walking: "गमन", Sleeping: "शयन", Dying: "मरण" };
  const hiOf = (s, HI) => HI ? (HIW[s] || (window.GL_I18N ? window.GL_I18N.t(s) : s)) : s;
  const t12 = (s, HI) => { const h = +s.slice(11, 13), m = s.slice(14, 16);
    return `${h % 12 || 12}:${m} ${HI ? (h < 12 ? "पूर्वाह्न" : "अपराह्न") : (h < 12 ? "am" : "pm")}`; };
  /* "1:35–2:24 pm", or "11:03 am–12:15 pm" across noon */
  const rng = (a, b, HI, sep) => { const x = t12(a, HI), z = t12(b, HI), ax = x.split(" "), zx = z.split(" ");
    return (ax[1] === zx[1] ? ax[0] : x) + (sep || "–") + z; };
  const dm = (s, HI) => `${+s.slice(8, 10)} ${(HI ? MON_HI : MON)[+s.slice(5, 7) - 1]}`;
  const dmy = (s, HI) => `${dm(s, HI)} ${s.slice(0, 4)}`;
  const nth = n => n + (n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th");
  const COL = { favourable: "grn", mixed: "amb", unfavourable: "red" };
  const BIRDCOL = { Ruling: "grn", Eating: "grn2", Walking: "amb", Sleeping: "gry", Dying: "red" };
  const ACT_EN = { Ruling: "ruling", Eating: "eating", Walking: "walking", Sleeping: "sleeping", Dying: "dying" };

  /* the main part of a list of timed parts: the one covering most of daylight */
  const T = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), +s.slice(11, 13), +s.slice(14, 16));
  const inDay = (x, y) => Math.max(0, Math.min(T(x.end), T(y.sunset)) - Math.max(T(x.start), T(y.sunrise)));
  const tile = (cls, l, v, s) => `<div class="yd-t"><i class="${cls}"></i><div class="yd-l">${l}</div><div class="yd-v">${v}</div><div class="yd-s">${s}</div></div>`;

  function parts(y, HI, now) {
    const L = (e, h) => HI ? h : e;
    const ch = y.chandra.slice().sort((a, b) => inDay(b, y) - inDay(a, y))[0];
    const moonTile = y.chandrashtama
      ? tile("red", L("Moon from Yours", "चंद्र बल"), L("8th · Chandrashtama", "8वाँ · चंद्राष्टम"),
          L(`${ch.sign}, from your ${y.natal.moon_sign}`, `आपकी ${hiOf(y.natal.moon_sign, 1)} से ${hiOf(ch.sign, 1)}`))
      : tile(COL[ch.nature], L("Moon from Yours", "चंद्र बल"), L(`${nth(ch.house)} from your Moon`, `आपकी राशि से ${ch.house}वाँ`),
          L(`${ch.sign}, from your ${y.natal.moon_sign}`, `आपकी ${hiOf(y.natal.moon_sign, 1)} से ${hiOf(ch.sign, 1)}`));
    const tr = y.tara.filter(t => inDay(t, y) > 0);
    const tv = tr.map(t => hiOf(t.tara, HI)).join(L(", then ", ", फिर "));
    const tc = tr.length > 1 && tr[0].nature !== tr[1].nature ? "amb" : COL[tr[0].nature];
    const ts = tr.length > 1 ? L(`${tr[1].tara} from ${t12(tr[1].start)}`, `${t12(tr[1].start, 1)} से ${hiOf(tr[1].tara, 1)}`)
      : L(`${tr[0].nakshatra}, all day`, `${hiOf(tr[0].nakshatra, 1)}, पूरे दिन`);
    const da = y.dasha;
    const daTile = da ? tile("nav", L("Your Dasha", "आपकी दशा"), `${hiOf(da.mahadasha, HI)} · ${hiOf(da.antardasha, HI)}`,
      L(`${da.pratyantar} sub-period to ${dm(da.pratyantar_end)}`, `${hiOf(da.pratyantar, 1)} प्रत्यंतर ${dm(da.pratyantar_end, 1)} तक`)) : "";
    // the bird: what it is doing now if today, else its best period of the day
    const ys = y.bird.yamas, cur = now && ys.find(p => p.start <= now && now < p.end);
    const pick = cur || ys.find(p => p.activity === "Ruling") || ys[0];
    const birdTile = tile(BIRDCOL[pick.activity] || "amb", L("Your Bird", "आपका पक्षी"), `${hiOf(y.bird.name, HI)} · ${hiOf(pick.activity, HI)}`,
      rng(pick.start, pick.end, HI, HI ? " से " : " to "));
    return { moonTile, taraTile: tile(tc, L("Your Tara", "तारा बल"), tv, ts), daTile, birdTile };
  }

  function bestBox(y, HI) {
    const L = (e, h) => HI ? h : e;
    if (!y.best) return `<div class="yd-best none"><div><div class="yd-l">${L("Your Best Hour Today", "आज आपका सर्वोत्तम समय")}</div>
      <div class="yd-bs">${L("No hour today where your Tara and your bird both favour you, clear of the day's keep-clear times.", "आज ऐसा कोई समय नहीं जब आपकी तारा और आपका पक्षी दोनों अनुकूल हों।")}</div></div></div>`;
    const why = HI ? y.best.why_hi.join(", ") : y.best.why.join(", ");
    return `<div class="yd-best"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#e3bc68" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
      <div><div class="yd-l">${L("Your Best Hour Today", "आज आपका सर्वोत्तम समय")}</div><div class="yd-bv">${rng(y.best.start, y.best.end, HI, " – ")}</div>
      <div class="yd-bs">${esc(why.charAt(0).toUpperCase() + why.slice(1))}</div></div></div>`;
  }

  /* the card on the Panchang screen */
  function card(y, name, HI, now) {
    const L = (e, h) => HI ? h : e;
    const p = parts(y, HI, now);
    return `<div class="yd card" id="yd-card" data-day="${esc(y.verdict || "ordinary")}">
      <div class="yd-k">${L("For You", "आपके लिए")}<button type="button" class="yd-who" data-yd="who">${esc(name)} ▾</button></div>
      <h3 class="yd-h">${esc(HI ? y.headline_hi : y.headline)}</h3>
      <p class="yd-why">${esc(HI ? y.why_hi : y.why)}</p>
      <div class="yd-g">${p.moonTile}${p.taraTile}${p.daTile}${p.birdTile}</div>
      ${bestBox(y, HI)}
      <button type="button" class="yd-more" data-yd="open">${L("See Your Day ›", "आपका दिन देखें ›")}</button></div>`;
  }

  /* the Your Day screen */
  function screen(y, name, place, HI, now) {
    const L = (e, h) => HI ? h : e;
    const r0 = T(y.sunrise), r1 = T(y.sunset), span = r1 - r0;
    const pos = s => Math.max(0, Math.min(100, (T(s) - r0) / span * 100));
    const seg = (x, cls, lbl) => { const a = pos(x.start), b = pos(x.end); return b > a ? `<i class="${cls}" style="left:${a.toFixed(2)}%;width:${(b - a).toFixed(2)}%">${lbl}</i>` : ""; };
    const ticks = [];
    for (let h = +y.sunrise.slice(11, 13) + 1; h < +y.sunset.slice(11, 13); h++) {
      if (h % 2) continue;
      const x = `${y.sunrise.slice(0, 11)}${String(h).padStart(2, "0")}:00`, px = pos(x);
      if (px < 12 || px > 84) continue;
      ticks.push(`<span style="left:${px.toFixed(1)}%">${h % 12 || 12}${h === 14 && !HI ? " pm" : ""}</span>`);
    }
    const nowP = now && now >= y.sunrise && now < y.sunset ? pos(now) : null;
    const best = y.best ? `<div class="yd-bx" style="left:calc(var(--n) + (100% - var(--n)) * ${(pos(y.best.start) / 100).toFixed(4)});width:calc((100% - var(--n)) * ${((pos(y.best.end) - pos(y.best.start)) / 100).toFixed(4)})"><span>${L("BEST", "सर्वोत्तम")} ${t12(y.best.start, HI).replace(/ \S+$/, "")}</span></div>` : "";
    const rib = `<div class="yd-rib">
      <div class="yd-lane"><span>${L("Your Tara", "आपकी तारा")}</span><div class="yd-bar">${y.tara.map(t => seg(t, COL[t.nature], hiOf(t.tara, HI))).join("")}</div></div>
      <div class="yd-lane"><span>${L("Your Bird", "आपका पक्षी")}</span><div class="yd-bar">${y.bird.yamas.map(b => seg(b, BIRDCOL[b.activity], hiOf(b.activity, HI))).join("")}</div></div>
      <div class="yd-lane"><span>${L("Keep Clear", "टालें")}</span><div class="yd-bar">${y.keep_clear.map(k => seg(k, "red", "")).join("")}</div></div>
      ${best}${nowP !== null ? `<div class="yd-now" style="left:calc(var(--n) + (100% - var(--n)) * ${(nowP / 100).toFixed(4)})"></div>` : ""}
      <div class="yd-ticks"><span style="left:0">${t12(y.sunrise, HI).replace(/ \S+$/, "")}</span>${ticks.join("")}<span style="right:0">${t12(y.sunset, HI).replace(/ \S+$/, "")}</span></div></div>`;

    const ch = y.chandra.slice().sort((a, b) => inDay(b, y) - inDay(a, y))[0];
    const row = (cls, k, h, p) => `<div class="yd-row"><span class="yd-dot ${cls}"></span><div><small>${k}</small><h4>${h}</h4><p>${p}</p></div></div>`;
    const moonRow = y.chandrashtama
      ? row("red", L("Moon from Yours · Chandra Bala", "चंद्र बल"), L("8th from your Moon: Chandrashtama", "आपकी राशि से 8वाँ: चंद्राष्टम"),
          L(`Today's Moon is in ${ch.sign}, the 8th from your ${y.natal.moon_sign} Moon, from ${t12(y.chandrashtama.start)} on ${dm(y.chandrashtama.start)} to ${t12(y.chandrashtama.end)} on ${dm(y.chandrashtama.end)}. A time for routine work and rest, not for big starts or hard talks.`,
            `आज चंद्रमा ${hiOf(ch.sign, 1)} में है, आपकी ${hiOf(y.natal.moon_sign, 1)} राशि से आठवाँ, ${dm(y.chandrashtama.start, 1)} ${t12(y.chandrashtama.start, 1)} से ${dm(y.chandrashtama.end, 1)} ${t12(y.chandrashtama.end, 1)} तक। यह नियमित कार्य और विश्राम का समय है, बड़े आरंभ या कठिन बातचीत का नहीं।`))
      : row(COL[ch.nature], L("Moon from Yours · Chandra Bala", "चंद्र बल"), L(`${nth(ch.house)} from your Moon`, `आपकी राशि से ${ch.house}वाँ`),
          L(`Today's Moon is in ${ch.sign}, the ${nth(ch.house)} from your ${y.natal.moon_sign} Moon: ${ch.nature === "favourable" ? "a supportive Moon" : ch.nature === "mixed" ? "a neutral Moon" : "a Moon that asks for care"}.`,
            `आज चंद्रमा ${hiOf(ch.sign, 1)} में है, आपकी ${hiOf(y.natal.moon_sign, 1)} राशि से ${ch.house}वाँ: ${ch.nature === "favourable" ? "अनुकूल चंद्र" : ch.nature === "mixed" ? "सामान्य चंद्र" : "सावधानी का चंद्र"}।`));
    const tr = y.tara.filter(t => inDay(t, y) > 0);
    const taraTxt = HI
      ? `आपके जन्म नक्षत्र ${hiOf(y.natal.nakshatra, 1)} से गिनती: ` + tr.map((t, i) => `${i ? t12(t.start, 1) + " से " : ""}${hiOf(t.nakshatra, 1)} ${t.tara_no}वीं तारा, ${hiOf(t.tara, 1)}`).join("; ") + "।"
      : `Counted from your birth nakshatra ${y.natal.nakshatra}: ` + tr.map((t, i) => `${t.nakshatra}${i ? `, from ${t12(t.start)},` : ""} is the ${nth(t.tara_no)} Tara, ${t.tara} (${t.meaning.toLowerCase()})`).join("; ") + ".";
    const taraRow = row(tr.length > 1 && tr[0].nature !== tr[1].nature ? "amb" : COL[tr[0].nature], L("Your Tara · Tara Bala", "तारा बल"),
      tr.length > 1 ? L(`${tr[0].tara} until ${t12(tr[1].start)}, then ${tr[1].tara}`, `${t12(tr[1].start, 1)} तक ${hiOf(tr[0].tara, 1)}, फिर ${hiOf(tr[1].tara, 1)}`) : hiOf(tr[0].tara, HI),
      taraTxt);
    const da = y.dasha;
    const daRow = da ? row("nav", L("Your Dasha · Vimshottari", "आपकी दशा · विंशोत्तरी"), `${hiOf(da.mahadasha, HI)}, ${hiOf(da.antardasha, HI)}, ${hiOf(da.pratyantar, HI)}`,
      L(`${da.mahadasha} Mahadasha, ${da.antardasha} Antardasha until ${dmy(da.antar_end)}, ${da.pratyantar} Pratyantar until ${dmy(da.pratyantar_end)}.`,
        `${hiOf(da.mahadasha, 1)} महादशा, ${hiOf(da.antardasha, 1)} अंतर्दशा ${dmy(da.antar_end, 1)} तक, ${hiOf(da.pratyantar, 1)} प्रत्यंतर ${dmy(da.pratyantar_end, 1)} तक।`)) : "";
    const ys = y.bird.yamas;
    const birdRow = row("grn", L("Your Bird · Pancha Pakshi", "आपका पक्षी · पंच पक्षी"), hiOf(y.bird.name, HI),
      HI ? ys.map(b => `${hiOf(b.activity, 1)} ${rng(b.start, b.end, 1)}`).join(", ") + "।"
        : ys.map((b, i) => `${i ? ACT_EN[b.activity] : b.activity} ${t12(b.start).replace(/ (am|pm)$/, "")} to ${t12(b.end)}`).join(", ") + ".");
    const up = y.coming.map(c => `<div class="yd-up"><b>${esc(HI ? c.what_hi : c.what)}</b><span>${c.at.length > 10 ? `${dm(c.at, HI)}, ${t12(c.at, HI)}` : dmy(c.at, HI)}</span></div>`).join("");
    const [yy, mm, dd] = y.date.split("-");
    const wd = new Date(Date.UTC(+yy, +mm - 1, +dd)).toLocaleDateString(HI ? "hi-IN" : "en-GB", { weekday: "long", timeZone: "UTC" });
    return `<div class="yd-top"><button type="button" class="yd-back" data-yd="back" aria-label="${L("Back", "वापस")}">‹</button><h2>${L("Your Day", "आपका दिन")}</h2>
        <button type="button" class="yd-who" data-yd="who">${esc(name)} ▾</button></div>
      <p class="yd-sub">${HI ? `${wd}, ${dmy(y.date, 1)}, ${esc(place)}। ${esc(name)} की कुंडली से: चंद्र ${hiOf(y.natal.moon_sign, 1)} (${hiOf(y.natal.nakshatra, 1)}), लग्न ${hiOf(y.natal.lagna, 1)}।`
        : `${wd} ${+dd} ${MON[+mm - 1]}, ${esc(place)}. Read for the chart of ${esc(name)}: Moon in ${y.natal.moon_sign} (${y.natal.nakshatra}), Lagna ${y.natal.lagna}.`}</p>
      <div class="yd card"><h3 class="yd-h">${esc(HI ? y.headline_hi : y.headline)}</h3><p class="yd-why">${esc(HI ? y.why_hi : y.why)}</p>${bestBox(y, HI)}</div>
      <div class="yd card"><div class="yd-k">${L("Your Hours, Sunrise to Sunset", "आपके समय, सूर्योदय से सूर्यास्त")}</div>${rib}</div>
      <div class="yd card"><div class="yd-k">${L("Why Today Reads This Way", "आज ऐसा क्यों")}</div>${moonRow}${taraRow}${daRow}${birdRow}</div>
      ${up ? `<div class="yd card"><div class="yd-k">${L("Coming Up for You", "आपके लिए आगे")}</div>${up}</div>` : ""}`;
  }

  /* the sheet that asks which chart is the user's */
  function sheet(all, meId, HI, hasMe) {
    const L = (e, h) => HI ? h : e;
    const list = all.slice(0, 60).map(x => `<button type="button" class="yd-pick${x.id === meId ? " on" : ""}" data-me="${esc(x.id)}">
      <span class="yd-av">${esc((x.name || "?").trim().charAt(0).toUpperCase())}</span><span><b>${esc(x.name || L("Unnamed chart", "बिना नाम की कुंडली"))}</b>
      <small>${dmy(x.date, HI)} · ${esc(String(x.place || "").split(",")[0])}${x.lagna ? ` · ${L("Lagna", "लग्न")} ${hiOf(x.lagna, HI)} · ${L("Moon", "चंद्र")} ${hiOf(x.moon, HI)}` : ""}</small></span><i>✓</i></button>`).join("");
    return `<div class="yd-sheet" role="dialog" aria-modal="true"><div class="yd-grab"></div>
      <div class="yd-k">${L("Make NavGraha Yours", "नवग्रह को अपना बनाएँ")}</div>
      <h3 class="yd-h">${L("Which chart is yours?", "आपकी कुंडली कौन सी है?")}</h3>
      <p class="yd-p">${L("Choose your own chart once, and the Panchang reads every day for you.", "एक बार अपनी कुंडली चुनें, और पंचांग हर दिन आपके लिए पढ़ा जाएगा।")}</p>
      ${all.length ? `<div class="yd-list">${list}</div>` : `<p class="yd-p"><b>${L("Cast your own chart first; it is kept in Saved, and you can choose it here.", "पहले अपनी कुंडली बनाएँ; वह सहेजी में रहेगी और यहाँ चुनी जा सकेगी।")}</b></p>`}
      <ul class="yd-ul"><li>${L("Your Day at the top of the Panchang, with the reason for it", "पंचांग में सबसे ऊपर आपका दिन, कारण सहित")}</li>
        <li>${L("Your best hour each day, and your bird's periods", "हर दिन आपका सर्वोत्तम समय और आपके पक्षी के काल")}</li></ul>
      ${all.length ? `<button type="button" class="btn yd-ok" data-yd="ok">${L("This Is My Chart", "यही मेरी कुंडली है")}</button>`
        : `<button type="button" class="btn yd-ok" data-yd="cast">${L("Cast My Chart", "मेरी कुंडली बनाएँ")}</button>`}
      <button type="button" class="yd-not" data-yd="not">${hasMe ? L("Stop reading the day for me", "मेरे लिए दिन पढ़ना बंद करें") : L("Not now · change it any time in Saved", "अभी नहीं · सहेजी में कभी भी बदलें")}</button></div>`;
  }

  window.GLYourDay = { card, screen, sheet };
})();
