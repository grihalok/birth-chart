/* NavGraha language layer (phone app only).
   The screens are written in English; this swaps the visible text for the chosen language as it appears, using
   the word list in static/i18n/<lang>.js (built from i18n/*.py). English stays the source, so a word missing
   from a list simply shows in English. The choice is kept in localStorage "gl-lang" (and in Capacitor
   Preferences "widget-lang" for the Android widgets). */
(function () {
  "use strict";
  const DATA = window.GL_I18N_DATA || {};
  let lang = "en";
  try {
    const saved = localStorage.getItem("gl-lang");
    lang = saved || ((navigator.language || "").toLowerCase().startsWith("hi") ? "hi" : "en");
  } catch (e) { /* storage unavailable */ }
  if (!DATA[lang]) lang = "en";

  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  let D = null, phr, trm, abbr, termRe, monthRe;
  function setup() {
    D = lang === "en" ? null : DATA[lang];
    if (!D) return;
    phr = new Map(Object.entries(D.phrases));
    trm = new Map(Object.entries(D.terms));
    for (const [k, v] of phr) if (k.length <= 40 && !trm.has(k)) trm.set(k, v);
    abbr = D.abbr;
    const keys = [...trm.keys()].sort((a, b) => b.length - a.length).map(esc);
    // no lookbehind (older iPhones): the character before a word is captured and put back
    termRe = new RegExp(`(^|[^A-Za-z])(${keys.join("|")})(?![A-Za-z])`, "g");
    monthRe = new RegExp(`(^|[^A-Za-z])(${Object.keys(D.months).join("|")})(?= \\((?:Purnimanta|Amanta)\\)|(?= Purnima| Amavasya))`, "g");
  }
  setup();

  // whole-text patterns (Hindi). Captured parts are translated again with core().
  const RULES = [
    [/^(Ruling|Dying) bird (\w+)$/, m => (m[1] === "Ruling" ? "शासक पक्षी " : "मरण पक्षी ") + core(m[2])],
    [/^(Sunrise|Sunset|Next sunrise) (\d{1,2}:\d\d(?: [ap]m)?)$/, m => core(m[1]) + " " + m[2]],
    [/^(\d+)(?:st|nd|rd|th) hora of the day$/, m => `दिन की ${m[1]}वीं होरा`],
    [/^(\d+)(?:st|nd|rd|th) hora$/, m => `${m[1]}वीं होरा`],
    [/^(\d+)(?:st|nd|rd|th) year$/, m => `${m[1]}वाँ वर्ष`],
    [/^running$/, () => "चालू"],
    [/^(\d+)(?:st|nd|rd|th)$/, m => `${m[1]}वाँ`],
    [/^(\d+)y$/, m => `${m[1]} वर्ष`],
    [/^Jaimini Chara dasha\. Runs (forward|backward) from the Lagna; years and lord shown\.$/,
      m => `जैमिनी चर दशा। लग्न से ${m[1] === "forward" ? "आगे की ओर (सव्य)" : "पीछे की ओर (अपसव्य)"} चलती है; वर्ष और स्वामी दिखाए गए हैं।`],
    [/^(\d+) reminders? set for (.+)\.$/, m => `${core(m[2])} के लिए ${m[1]} स्मरण सूचनाएँ लगी हैं।`],
    [/^Version (\S+) \((\d+)\)$/, m => `संस्करण ${m[1]} (${m[2]})`],
    [/^(?:until|till) (.+)$/, m => `${core(m[1])} तक`],
    [/^Runs on past the next sunrise, until (.+?)\.?$/, m => `अगले सूर्योदय के बाद भी, ${core(m[1])} तक चलती है।`],
    [/^to (\d.*)$/, m => `${m[1]} तक`],
    [/^(\d+) min left of (\d+)$/, m => `${m[2]} में से ${m[1]} मिनट शेष`],
    [/^([\d.]+)% left$/, m => `${m[1]}% शेष`],
    [/^balance (\w+) (.+)$/, m => `शेष ${core(m[1])} ${core(m[2])}`],
    [/^at ([A-Z].+)$/, m => `${core(m[1])} पर`],
    [/^in ([A-Z].+)$/, m => `${core(m[1])} में`],
    [/^house (\d+)$/, m => `भाव ${m[1]}`],
    [/^lord (.+)$/, m => `स्वामी ${core(m[1])}`],
    [/^ruled by (.+)$/, m => `स्वामी ${core(m[1])}`],
    [/^for ([A-Z].+)$/, m => `${core(m[1])} के लिए`],
    [/^Pada (\d) · lord$/, m => `पाद ${m[1]} · स्वामी`],
    [/^Entered (.+) since the day before\.$/, m => `पिछले दिन से ${core(m[1])} में प्रवेश।`],
    [/^Stationary: turned (retrograde|direct) since the day before\.$/, m => `स्तंभन: पिछले दिन से ${m[1] === "retrograde" ? "वक्री" : "मार्गी"}।`],
    [/^Direct · (.+) a day$/, m => `मार्गी · ${m[1]} प्रतिदिन`],
    [/^Retrograde · (.+) a day$/, m => `वक्री · ${m[1]} प्रतिदिन`],
    [/^Lagna for (.+) at (.+)\. Houses are also counted from the natal Lagna \((\w+)\) and natal Moon \((\w+)\)\.$/,
      m => `${core(m[1])} के लिए ${core(m[2])} का लग्न। भाव जन्म लग्न (${core(m[3])}) और जन्म चंद्र (${core(m[4])}) से भी गिने गए हैं।`],
    [/^For (.+)\. Times in local time; the Vedic day runs from sunrise to the next sunrise\. Swiss Ephemeris, Lahiri ayanamsa\.$/,
      m => `${core(m[1])} के लिए। समय स्थानीय हैं; वैदिक दिन सूर्योदय से अगले सूर्योदय तक चलता है। स्विस एफ़ेमेरिस, लाहिड़ी अयनांश।`],
    // the Transit tab (23 Dec 2026, found by the Hindi test of that tab)
    [/^Sign changes and retrograde and direct stations over the next two years, in the time of (.+)\. The Moon is left out\.$/,
      m => `अगले दो वर्षों में राशि परिवर्तन और वक्री-मार्गी स्तंभन, ${core(m[1])} के समय में। चंद्र इसमें नहीं है।`],
    [/^Show all (\d+) ›$/, m => `सभी ${m[1]} देखें ›`],
    [/^Sign changes and retrograde and direct stations over the next two years from (.+), in the time of (.+)\. The Moon changes sign every two and a half days and is left out\.$/,
      m => `${core(m[1])} से अगले दो वर्षों में राशि परिवर्तन और वक्री-मार्गी स्तंभन, ${core(m[2])} के समय में। चंद्र हर ढाई दिन में राशि बदलता है, इसलिए वह शामिल नहीं है।`],
    [/^Times are for (.+) \((.+)\)\. The Moon changes sign every two to three days, so it is left out of this list\.$/,
      m => `समय ${core(m[1])} (${m[2]}) के हैं। चंद्र हर दो से तीन दिन में राशि बदलता है, इसलिए वह इस सूची में नहीं है।`],
    [/^At (\d{1,2}:\d\d(?: [ap]m)?) (\S+) · Lahiri ayanamsa (.+) · true node\.$/, m => `${m[1]} ${m[2]} पर · लाहिड़ी अयनांश ${m[3]} · स्पष्ट राहु।`],
    [/^At sunrise · Lahiri ayanamsa (.+) · true node\.$/, m => `सूर्योदय पर · लाहिड़ी अयनांश ${m[1]} · स्पष्ट राहु।`],
    [/^Natal (\w+) ([^.]+)\. (.+)$/, m => `जन्म ${core(m[1])} ${m[2]}। ${core(m[3])}`],
    [/^Moon in (.+), (\d+)(?:st|nd|rd|th) from the Sun's nakshatra$/, m => `चंद्र ${core(m[1])} में, सूर्य के नक्षत्र से ${m[2]}वाँ`],
    [/^(\w+vara) with (.+)$/, m => `${core(m[1])} और ${core(m[2])}`],
    [/^© (\d+) by Arcchit Agarwal$/, m => `© ${m[1]} अर्चित अग्रवाल`],
  ];

  function core(t) {
    if (!D || !/[A-Za-z]/.test(t)) return t;
    if (phr.has(t)) return phr.get(t);
    if (abbr[t]) return abbr[t];
    if (t.startsWith("· ")) return "· " + core(t.slice(2));
    for (const [re, fn] of RULES) { const m = t.match(re); if (m) return fn(m); }
    if (t.includes(" · ")) return t.split(" · ").map(core).join(" · ");
    if (t.includes(" / ")) return t.split(" / ").map(core).join(" / ");
    // lists of codes: "AL, A3, A9"
    if (t.includes(", ") && t.split(", ").every(x => abbr[x])) return t.split(", ").map(x => abbr[x]).join(", ");
    // short runs of abbreviations: "Ju Sa", "SR SD", "Ar (2)", "Su*"
    const toks = t.split(" ");
    if (toks.length <= 4 && toks.every(x => abbr[x.replace(/\*$/, "")] || /^\(\d+\)$/.test(x)))
      return toks.map(x => { const k = x.replace(/\*$/, ""); return abbr[k] ? abbr[k] + (x.endsWith("*") ? "*" : "") : x; }).join(" ");
    let out = t.replace(monthRe, (a, pre, w) => pre + D.months[w]);
    out = out.replace(termRe, (a, pre, w) => pre + trm.get(w));
    out = out.replace(/\b(\d+)y\b/g, "$1 वर्ष").replace(/\b(\d+)m\b/g, "$1 माह").replace(/\b(\d+)d\b/g, "$1 दिन")
      .replace(/\b(\d+)(?:st|nd|rd|th)\b/g, "$1वाँ");
    return out;
  }
  // 12-hour times: "7:04 am" -> "7:04 पूर्वाह्न", "7:19 pm" -> "7:19 अपराह्न"
  const ampm = s => s.replace(/\b(\d{1,2}:\d{2}(?::\d{2})?) (am|pm)\b/g, (a, t, p) => `${t} ${p === "am" ? "पूर्वाह्न" : "अपराह्न"}`);
  function tr(s) {
    if (!D || !s || !/[A-Za-z]/.test(s)) return s;
    const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
    return m[1] + ampm(core(m[2].replace(/\s+/g, " "))) + m[3];
  }

  // ---------------------------------------------------------------- the page
  const ORIG = new WeakMap(), MINE = new WeakMap();      // English source of each text node, and what we wrote
  const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "CODE"]);
  function doText(n) {
    const p = n.parentElement;
    if (!p || SKIP.has(p.tagName) || p.closest("[data-noi18n], .apphead .ah-brand")) return;
    const cur = n.data;
    if (MINE.get(n) !== cur) ORIG.set(n, cur);           // the app wrote new English text
    const src = ORIG.get(n);
    let out = src;
    if (D) {
      if (p.classList.contains("eph-wd") && D.wd[src.trim()]) out = D.wd[src.trim()];
      else if ("month" in p.dataset && D.months && D.months[src.trim()]) out = D.months[src.trim()];
      else if (p.dataset.hoda && D.hoda) { const [k, pd] = p.dataset.hoda.split(",").map(Number); out = (D.hoda[k] || [])[pd - 1] || src; }
      else out = tr(src);
    }
    if (out !== cur) { MINE.set(n, out); n.data = out; } else MINE.set(n, cur);
  }
  const ATTRS = ["placeholder", "aria-label", "title"];
  const AORIG = new WeakMap();
  function doAttrs(el) {
    let o = AORIG.get(el);
    for (const a of ATTRS) {
      if (!el.hasAttribute(a)) continue;
      const v = el.getAttribute(a);
      if (!o) { o = {}; AORIG.set(el, o); }
      if (o["w_" + a] !== v) o[a] = v;
      const out = D ? tr(o[a]) : o[a];
      o["w_" + a] = out;
      if (out !== v) el.setAttribute(a, out);
    }
  }
  function walk(root) {
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1 || SKIP.has(root.tagName)) return;
    doAttrs(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }
  let busy = false;
  const mo = new MutationObserver(list => {
    if (busy) return;
    busy = true;
    try {
      for (const r of list) {
        if (r.type === "characterData") doText(r.target);
        else if (r.type === "attributes") doAttrs(r.target);
        else r.addedNodes.forEach(walk);
      }
    } finally { mo.takeRecords(); busy = false; }
  });
  function start() {
    walk(document.body);
    document.documentElement.lang = lang;
    document.body.classList.toggle("lang-hi", lang === "hi");
    mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);

  window.GL_I18N = {
    get lang() { return lang; },
    languages: [["en", "English"], ...Object.keys(DATA).map(k => [k, DATA[k].name])],
    t: s => tr(s),
    hoda: (nakIndex, pada) => (D && D.hoda && D.hoda[nakIndex] ? D.hoda[nakIndex][pada - 1] : null),
    set(l) {
      lang = DATA[l] ? l : "en";
      try { localStorage.setItem("gl-lang", lang); } catch (e) {}
      setup();
      busy = true;
      walk(document.body);
      mo.takeRecords(); busy = false;
      document.documentElement.lang = lang;
      document.body.classList.toggle("lang-hi", lang === "hi");
      window.dispatchEvent(new CustomEvent("gl-lang", { detail: lang }));
    },
  };
})();
