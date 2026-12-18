/* Griha Lok Kundli Milan (15 Dec 2026): Ashtakoota with its Dosha column, Mangal dosha and Dashkoota, scored as
   Parashara's Light 9 does (engine/milan.py). Used by the phone app (app-shell.js mounts it as the Kundli Milan screen).
   window.GLMilan.mount(el, { saved: () => [records], book: url, share: async (blob, name) => {} }) */
"use strict";
(function () {
  const API = (window.GL_API || "").replace(/\/$/, "");
  const HI = () => !!(window.GL_I18N && window.GL_I18N.lang === "hi");
  const L = (en, hi) => (HI() && hi ? hi : en);
  const T = s => (window.GL_I18N && window.GL_I18N.t ? window.GL_I18N.t(s) : s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const nice = d => { const [y, m, dd] = d.split("-"); return `${+dd} ${MON[+m - 1]} ${y}`; };
  const t12 = t => (window.GL_T12 ? window.GL_T12(t.slice(0, 5)) : t.slice(0, 5));
  const half = n => (n % 1 ? `${Math.floor(n) || ""}½` : String(n));
  const AREA = { Varna: "Work", Vashya: "Dominance", Tara: "Destiny", Yoni: "Mentality", "Graha Maitri": "Friendliness",
    Gana: "Temperament", Bhakoot: "Love", Nadi: "Health" };
  const AREA_HI = { Varna: "कार्य", Vashya: "वश", Tara: "भाग्य", Yoni: "स्वभाव", "Graha Maitri": "मैत्री", Gana: "प्रकृति", Bhakoot: "प्रेम", Nadi: "स्वास्थ्य" };
  const KOOTA_HI = { Varna: "वर्ण", Vashya: "वश्य", Tara: "तारा", Yoni: "योनि", "Graha Maitri": "ग्रह मैत्री", Gana: "गण", Bhakoot: "भकूट", Nadi: "नाड़ी" };

  // the verdict on the 36 gunas (Parashara's Light 9 calls 28½ "good")
  function verdict(t) {
    if (t >= 33) return [L("An Excellent Match", "उत्कृष्ट मिलान"), "good"];
    if (t >= 25) return [L("A Good Match", "अच्छा मिलान"), "good"];
    if (t >= 18) return [L("An Average Match", "सामान्य मिलान"), "mid"];
    return [L("Below the Mark", "मिलान कमज़ोर"), "bad"];
  }

  function personForm(k, label, typed) {
    return `<div class="km-person" data-who="${k}">
      <div class="km-k"><span>${label}</span><button type="button" class="km-pick" data-pick="${k}">${L("Choose from Saved", "सहेजी गई कुंडली से चुनें")}</button></div>
      <div class="km-chosen" hidden></div>
      <div class="km-fields">
        <input class="km-name" maxlength="80" placeholder="${L("Name", "नाम")}" aria-label="${label} ${L("name", "नाम")}">
        ${typed ? `<div class="km-two km-typed">
          <div class="seg-in"><input class="km-dd" inputmode="numeric" data-len="2" placeholder="DD" aria-label="${L("Day", "दिन")}"><span>/</span><input class="km-mm" inputmode="numeric" data-len="2" placeholder="MM" aria-label="${L("Month", "माह")}"><span>/</span><input class="km-yy yr" inputmode="numeric" data-len="4" placeholder="YYYY" aria-label="${L("Year", "वर्ष")}"></div>
          <div class="seg-in"><input class="km-hh" inputmode="numeric" data-len="2" placeholder="HH" aria-label="${L("Hours", "घंटे")}"><span>:</span><input class="km-mi" inputmode="numeric" data-len="2" placeholder="MM" aria-label="${L("Minutes", "मिनट")}"><span>:</span><input class="km-ss" inputmode="numeric" data-len="2" placeholder="SS" aria-label="${L("Seconds, optional", "सेकंड, वैकल्पिक")}"><span class="ampm" role="group" aria-label="am or pm"><button type="button" data-ap="am" class="on">am</button><button type="button" data-ap="pm">pm</button></span></div>
          <input class="km-date" type="hidden"><input class="km-time" type="hidden"></div>`
        : `<div class="km-two"><input class="km-date" type="date" min="1800-01-01" max="2399-12-31" aria-label="${L("Date of birth", "जन्म तिथि")}">
          <input class="km-time" type="time" step="1" aria-label="${L("Time of birth", "जन्म समय")}"></div>`}
        <div class="km-placewrap"><input class="km-place" placeholder="${L("Place of birth", "जन्म स्थान")}" aria-label="${L("Place of birth", "जन्म स्थान")}" autocomplete="off">
          <div class="km-suggest" role="listbox"></div></div>
      </div></div>`;
  }

  function mount(el, opts = {}) {
    const S = { boy: null, girl: null };                  // a chosen saved chart, or a typed person
    const place = { boy: null, girl: null };
    // the app types dates and times in boxes, as its Birth Chart form does; the website keeps the browser's own fields
    const typed = !!(opts.typed && window.GL_TYPED_DT);
    el.innerHTML = `<div class="card km-form"><h2>${L("Match Two Kundlis", "दो कुंडलियों का मिलान")}</h2>
      <p class="note km-lead">${L("The 36 gunas of the Ashtakoota with Mangal dosha checked for both, and the South Indian Dashkoota.",
        "अष्टकूट के 36 गुण, दोनों के मंगल दोष की जाँच, और दक्षिण भारतीय दशकूट।")}</p>
      ${personForm("boy", L("Boy", "वर"), typed)}${personForm("girl", L("Girl", "कन्या"), typed)}
      <button type="button" class="btn km-go">${L("Match the Kundlis", "कुंडली मिलान करें")}</button>
      <p class="err km-err" role="alert"></p>
      <p class="note km-priv">${L("Nothing you enter is stored by Griha Lok.", "आपकी दी गई कोई जानकारी गृह लोक संग्रहीत नहीं करता।")}</p></div>
      <div class="km-sheet" hidden></div><div class="km-out"></div>`;
    const $ = s => el.querySelector(s), box = k => el.querySelector(`.km-person[data-who="${k}"]`);
    if (typed) ["boy", "girl"].forEach(k => { const b = box(k), q = c => b.querySelector(c);
      window.GL_TYPED_DT({ fd: q(".km-date"), ft: q(".km-time"), dd: q(".km-dd"), mm: q(".km-mm"), yy: q(".km-yy"), hh: q(".km-hh"), mi: q(".km-mi"), ss: q(".km-ss"),
        ap: [...b.querySelectorAll("[data-ap]")] }); });
    if (!opts.saved) el.querySelectorAll(".km-pick").forEach(b => b.remove());

    // place search, as on the chart form
    el.querySelectorAll(".km-place").forEach(inp => {
      const k = inp.closest(".km-person").dataset.who, sug = inp.nextElementSibling;
      let timer = 0, seq = 0;
      inp.addEventListener("input", () => {
        place[k] = null; clearTimeout(timer);
        const q = inp.value.trim(); if (q.length < 2) { sug.innerHTML = ""; return; }
        timer = setTimeout(async () => {
          const my = ++seq;
          try {
            const r = await fetch(`${API}/api/places?q=${encodeURIComponent(q)}&limit=6`); const list = await r.json();
            if (my !== seq) return;
            sug.innerHTML = list.map((p, i) => `<button type="button" role="option" data-i="${i}">${esc(p.label)}</button>`).join("");
            sug._list = list;
          } catch { sug.innerHTML = ""; }
        }, 200);
      });
      sug.addEventListener("click", e => {
        const b = e.target.closest("button[data-i]"); if (!b) return;
        place[k] = sug._list[+b.dataset.i]; inp.value = place[k].label; sug.innerHTML = "";
      });
    });

    // Choose from Saved: a short list over the form
    const sheet = $(".km-sheet");
    el.addEventListener("click", e => {
      const pick = e.target.closest("[data-pick]");
      if (pick) {
        const k = pick.dataset.pick, all = opts.saved();
        sheet.innerHTML = `<div class="km-sheet-in"><div class="km-sheet-h"><b>${L("Saved Charts", "सहेजी गई कुंडलियाँ")}</b><button type="button" class="km-x" aria-label="Close">✕</button></div>
          ${all.length ? `<input type="search" class="km-sq" placeholder="${L("Search by name or place", "नाम या स्थान से खोजें")}">
          <ul class="km-list">${all.map((x, i) => `<li><button type="button" data-k="${k}" data-i="${i}"><b>${esc(x.name || L("Unnamed chart", "बिना नाम"))}</b><span>${nice(x.date)} · ${esc(t12(x.time))} · ${esc((x.place || "").split(",")[0])}</span></button></li>`).join("")}</ul>`
          : `<p class="muted">${L("Charts you cast will appear here.", "आपकी बनाई कुंडलियाँ यहाँ दिखेंगी।")}</p>`}</div>`;
        sheet.hidden = false; sheet._all = all;
        const sq = sheet.querySelector(".km-sq");
        if (sq) sq.oninput = () => { const q = sq.value.trim().toLowerCase();
          sheet.querySelectorAll(".km-list li").forEach((li, i) => { const x = all[i]; li.hidden = !!q && !`${x.name} ${x.place}`.toLowerCase().includes(q); }); };
        return;
      }
      if (e.target.closest(".km-x") || e.target === sheet) { sheet.hidden = true; return; }
      const it = e.target.closest(".km-list button[data-i]");
      if (it) { const k = it.dataset.k; choose(k, sheet._all[+it.dataset.i]); sheet.hidden = true; return; }
      const ch = e.target.closest(".km-change");
      if (ch) { const k = ch.dataset.k; S[k] = null; box(k).querySelector(".km-chosen").hidden = true; box(k).querySelector(".km-fields").hidden = false; }
    });
    function choose(k, x) {
      S[k] = x;
      const c = box(k).querySelector(".km-chosen");
      c.innerHTML = `<b>${esc(x.name || L("Unnamed chart", "बिना नाम"))}</b><span>${nice(x.date)} · ${esc(t12(x.time))} · ${esc((x.place || "").split(",")[0])}</span>
        <button type="button" class="km-change" data-k="${k}">${L("Change", "बदलें")}</button>`;
      c.hidden = false; box(k).querySelector(".km-fields").hidden = true;
    }

    function birthOf(k) {
      if (S[k]) { const x = S[k]; return { name: x.name || "", date: x.date, time: x.time, lat: +x.lat, lon: +x.lon,
        timezone: x.timezone || null, utc_offset: x.utc_offset ?? null, place: x.place || "" }; }
      const b = box(k), name = b.querySelector(".km-name").value.trim(), date = b.querySelector(".km-date").value,
        time = b.querySelector(".km-time").value, p = place[k];
      if (!date || !time || !p) return null;
      return { name, date, time: time.length === 5 ? time : time.slice(0, 8), lat: p.lat, lon: p.lon, timezone: p.timezone, place: p.label };
    }

    $(".km-go").addEventListener("click", async () => {
      const boy = birthOf("boy"), girl = birthOf("girl"), err = $(".km-err"), go = $(".km-go");
      err.textContent = "";
      if (!boy || !girl) { err.textContent = L("Please give both dates, times and places of birth, choosing each place from the list.", "कृपया दोनों की जन्म तिथि, समय और स्थान दें; स्थान सूची से चुनें।"); return; }
      go.disabled = true; go.textContent = L("Matching…", "मिलान हो रहा है…");
      try {
        const r = await fetch(`${API}/api/milan`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ boy, girl }) });
        if (!r.ok) { const m = (await r.json().catch(() => ({}))).detail; throw Object.assign(new Error(typeof m === "string" ? m : ""), { server: true }); }
        const d = await r.json();
        $(".km-out").innerHTML = result(d, opts);
        $(".km-out").scrollIntoView({ behavior: "smooth", block: "start" });
        el._last = d;
      } catch (e2) {
        err.textContent = (e2.server && e2.message && e2.message.length < 120 && e2.message) ||
          L("The match could not be calculated. Please check your connection and try again.", "मिलान नहीं हो सका। कृपया इंटरनेट जाँच कर फिर प्रयास करें।");
      } finally { go.disabled = false; go.textContent = L("Match the Kundlis", "कुंडली मिलान करें"); }
    });

    el.addEventListener("click", async e => {
      if (e.target.closest(".km-dk-tog")) { el.querySelector(".km-dk").classList.toggle("open"); return; }
      if (!e.target.closest(".km-share") || !el._last) return;
      const blob = await window.GLShareCards.match(el._last);
      if (opts.share) await opts.share(blob, "NavGraha Kundli Milan.png");
    });
  }

  function result(d, opts) {
    const [nb, ng] = d.names, [vh, vk] = verdict(d.total), pct = Math.round(d.total / 36 * 100);
    const dosh = d.kootas.filter(k => k.dosha).map(k => T(k.koota));
    const why = dosh.length ? L(`${dosh.join(" and ")} dosha present.`, `${dosh.join(" और ")} दोष है।`)
      : L("No Gana, Bhakoot or Nadi dosha.", "गण, भकूट या नाड़ी दोष नहीं है।");
    const row = k => `<tr><td class="n">${HI() ? KOOTA_HI[k.koota] : k.koota}<small>${HI() ? AREA_HI[k.koota] : AREA[k.koota]}</small></td>
      <td class="s">${esc(short(T(k.boy)))} · ${esc(short(T(k.girl)))}</td><td class="p${k.points ? "" : " z"}">${half(k.points)} / ${k.max}</td>
      <td class="d ${k.dosha ? "y" : ""}">${k.dosha === null ? "" : k.dosha ? L("Yes", "हाँ") : L("No", "नहीं")}</td></tr>`;
    const M = d.mangal, who = (m, n) => {
      const where = [m.lagna ? L(`the ${ord(m.from_lagna)} from the Lagna`, `लग्न से ${m.from_lagna}वें`) : "", m.moon ? L(`the ${ord(m.from_moon)} from the Moon`, `चंद्र से ${m.from_moon}वें`) : ""].filter(Boolean);
      return where.length ? L(`${esc(n)} is Mangalik: Mars in ${where.join(" and ")}.`, `${esc(n)} मांगलिक हैं: मंगल ${where.join(" और ")} भाव में।`)
        : L(`${esc(n)} is not Mangalik.`, `${esc(n)} मांगलिक नहीं हैं।`);
    };
    const mang = `<div class="km-mangal ${M.result}"><b class="km-h">${L("Mangal Dosha", "मंगल दोष")}</b>
      <p>${who(M.boy, nb)} ${who(M.girl, ng)}</p>
      ${M.result === "none" ? "" : M.result === "cancelled" ? `<p class="km-can">${L("The dosha is cancelled:", "दोष का परिहार होता है:")}</p><ul>${M.cancelled_by.map(s => `<li>${esc(s)}</li>`).join("")}</ul>`
        : `<p class="km-can bad">${L("None of the classical cancellations applies, so the dosha stands.", "कोई शास्त्रीय परिहार लागू नहीं होता, अतः दोष बना रहता है।")}</p>`}</div>`;
    const dk = d.dashkoota, dkRow = k => `<tr><td class="n">${k.koota}</td><td class="p${k.points ? "" : " z"}">${half(k.points)} / ${k.max}</td></tr>`;
    return `<div class="card km-res">
      <div class="km-who">${esc(nb)} ${L("&amp;", "और")} ${esc(ng)}</div>
      <div class="km-score"><div class="km-ring" style="--p:${pct}"><div><b>${half(d.total)}</b><small>${L("of 36", "36 में से")}</small></div></div>
        <div><div class="km-vh ${vk}">${vh}</div><div class="km-vt">${why}</div></div></div>
      <table class="km-t"><thead><tr><th>${L("Koota", "कूट")}</th><th>${HI() ? "वर · कन्या" : `${esc(nb)} · ${esc(ng)}`}</th><th>${L("Gunas", "गुण")}</th><th>${L("Dosha", "दोष")}</th></tr></thead>
        <tbody>${d.kootas.map(row).join("")}</tbody></table>
      ${mang}
      <div class="km-dk"><button type="button" class="km-dk-tog"><span>${L("Dashkoota", "दशकूट")} <small>${L("South Indian, Kalaprakashika", "दक्षिण भारतीय, कालप्रकाशिका")}</small></span><b>${half(dk.total)} / 44</b></button>
        <table class="km-t km-dkt"><tbody>${dk.kootas.slice(0, 10).map(dkRow).join("")}<tr class="km-oth"><td colspan="2">${L("Others", "अन्य")}</td></tr>${dk.kootas.slice(10).map(dkRow).join("")}</tbody></table></div>
      ${opts.book ? `<div class="km-cta"><b>${L("Beyond Guna Milan", "गुण मिलान से आगे")}</b>
        <p>${L("Gunas are only the first look. Arcchit reads both charts together: dashas, the 7th house and the Navamsa.",
          "गुण केवल पहली दृष्टि हैं। अर्चित दोनों कुंडलियाँ साथ पढ़ते हैं: दशाएँ, सप्तम भाव और नवांश।")}</p>
        <a class="km-book" href="${opts.book}"${opts.target ? ` target="${opts.target}"` : ""}>${L("Book Marriage Matching", "विवाह मिलान परामर्श बुक करें")}</a></div>` : ""}
      ${opts.share ? `<button type="button" class="btn ghost km-share">${L("Share the Match", "मिलान साझा करें")}</button>
        <p class="note km-priv">${L("Sends a card with the score, not the birth details.", "केवल अंकों का कार्ड जाता है, जन्म विवरण नहीं।")}</p>` : ""}
      <p class="note">${L("Swiss Ephemeris, Lahiri ayanamsa.", "स्विस एफ़ेमेरिस, लाहिरी अयनांश।")}</p></div>`;
  }
  const short = s => String(s).replace(/^Purva /, "P. ").replace(/^Uttara /, "U. ");
  const ord = n => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;

  window.GLMilan = { mount, verdict, _result: result };
})();
