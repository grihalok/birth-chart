/* Griha Lok chart page, part 7 of 8: Pancha Pakshi.
   One of the files that together were app.js (split 23 Dec 2026); they load in this order and share their names:
   core, charts, panes, jaimini, kp, transits, pakshi, render. */
/* ================================================================ Pancha Pakshi */
/* Redesigned for phones (Arcchit, 15 Dec 2026): birth bird card, a Right Now card, Day and Night switch, and the five yamas as cards that open to their sub-periods */
const PP_COL = { Ruling: "#2E6B47", Eating: "#4F7A2A", Walking: "#8A6A33", Sleeping: "#6B6B6B", Dying: "#9A3A2C" };
const PP_BG = { Ruling: "#dcebe1", Eating: "#e5eed6", Walking: "#f1e7d3", Sleeping: "#e9e9e6", Dying: "#f3dcd6" };
const PP_HERO = { Ruling: "#8fd3a8", Eating: "#b9d98a", Walking: "#e3c48a", Sleeping: "#c9c9c9", Dying: "#ee9c8c" };
const PP_STR = { Ruling: 5, Eating: 4, Walking: 3, Sleeping: 2, Dying: 1 };
const PP_REL = { Self: "self", Friend: "fr", Enemy: "en" };
const PP_BIRD = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 40c6 1 12-1 16-6 3-4 5-10 11-13 5-2 10-1 13 2l6-1-4 5c1 9-5 17-14 20-7 2-15 1-21-2l-8 4 3-6c-1-1-2-2-2-3z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><circle cx="45" cy="24" r="1.8" fill="currentColor"/><path d="M24 42c5 0 10-2 13-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const ppT = x => t12(x.slice(11, 16));
const ppPill = a => `<span class="pp-pill" style="color:${PP_COL[a]};background:${PP_BG[a]}">${a}</span>`;
function ppHalf(H, cur, open) {
  const yamas = H.yamas.map((y, n) => {
    const here = cur && y.subs.some(s => s.start === cur.from);
    const strip = y.subs.map(s => `<i class="${here && s.start === cur.from ? "on" : ""}" style="background:${PP_COL[s.activity]}"></i>`).join("");
    const rows = y.subs.map(s => `<div class="pp-sr${here && s.start === cur.from ? " pp-now" : ""}"><span class="pp-tm">${ppT(s.start)}</span>
      <span class="pp-bd">${s.bird} <em class="pp-rel ${PP_REL[s.relation] || ""}">${s.relation}</em></span>${ppPill(s.activity)}</div>`).join("");
    return `<details class="pp-yama${here ? " cur" : ""}"${here && open ? " open" : ""}><summary><span class="pp-yn">${n + 1}</span>
      <span class="pp-ym"><b style="color:${PP_COL[y.activity]}">${y.activity}</b><span class="muted small">${ppT(y.start)} – ${ppT(y.end)}</span></span>
      <span class="pp-strip">${strip}</span>${here ? `<span class="pp-tag">${open === "birth" ? "Birth" : "Now"}</span>` : ""}</summary><div class="pp-subs">${rows}</div></details>`;
  }).join("");
  return `<div class="pp-rb"><span><span>Ruling bird</span> <b>${H.ruling_bird}</b></span><span><span>Dying bird</span> <b>${H.dying_bird}</b></span>
    <span class="muted small pp-span">${ppT(H.yamas[0].start)} – ${ppT(H.yamas[H.yamas.length - 1].end)}</span></div>${yamas}`;
}
function ppTables(T, key) {
  const R = T.running, birth = key === "birth";
  const subs = [T.day, T.night].flatMap(H => H.yamas.flatMap(y => y.subs));
  const i = R ? subs.findIndex(s => s.start === R.from) : -1, nx = i >= 0 ? subs[i + 1] : null;
  const half = R && T.night.yamas.some(y => y.subs.some(s => s.start === R.from)) ? "night" : "day";
  const id = "ppdn-" + key;
  if (window._it[id] === undefined) window._it[id] = half;
  let hero = "";
  if (R) {
    const a = +new Date(R.from), b = +new Date(R.to), m = +new Date(T.moment || R.from);
    const pct = Math.max(0, Math.min(100, Math.round(100 * (m - a) / Math.max(1, b - a))));
    const dots = [0, 1, 2, 3, 4].map(k => `<i class="${k < PP_STR[R.activity] ? "on" : ""}"></i>`).join("");
    hero = `<div class="pp-hero"><div class="pp-lbl g"><span>${birth ? "At Birth" : C._ppPicked ? "At the moment chosen" : "Right Now"}</span> · <span>${T.bird}</span></div>
      <div class="pp-hrow"><div><div class="pp-act" style="color:${PP_HERO[R.activity]}">${R.activity}</div>
      <div class="pp-sub"><span>Sub-period</span>: <span>${R.sub_bird}</span> · <span>${R.sub_activity}</span></div></div>
      <div class="pp-str"><div class="pp-dots">${dots}</div><span>Strength</span></div></div>
      <div class="pp-tr">${ppT(R.from)} – ${ppT(R.to)}</div>${birth ? "" : `<div class="pp-bar"><i style="width:${pct}%"></i></div>`}
      ${nx ? `<div class="pp-nx"><span>Next</span> <span>${ppT(nx.start)}</span>: <span>${nx.bird}</span> · <span>${nx.activity}</span></div>` : ""}</div>`;
  }
  const legend = `<div class="pp-legend">${Object.keys(PP_COL).map(a => `<span><i style="background:${PP_COL[a]}"></i>${a}</span>`).join("")}</div>`;
  return `<p class="note" style="margin-top:0">${T.weekday} · ${T.paksha} Paksha · Sunrise ${ppT(T.sunrise)} · Sunset ${ppT(T.sunset)} · Next sunrise ${ppT(T.next_sunrise)}</p>` +
    hero + legend + `<div class="pp-dn">${itabs(id, [["day", "Day", ppHalf(T.day, half === "day" && R, birth ? "birth" : "now")], ["night", "Night", ppHalf(T.night, half === "night" && R, birth ? "birth" : "now")]])}</div>`;
}
async function loadPakshi(atLocal, show) {
  const pane = () => document.querySelector('.pane[data-pane="pakshi"]');
  try {
    const tzn = C.input && C.input.timezone && C.input.timezone !== "entered by hand" ? C.input.timezone : null;
    const q = new URLSearchParams({ bird: C.pancha_pakshi.bird, lat: +C.lat, lon: +C.lon, ...(tzn ? { timezone: tzn } : { utc_offset: +C.tz }), ...(atLocal ? { at: atLocal } : {}) });
    const r = await fetch(`${API}/api/pakshi?${q}`);
    if (!r.ok) throw new Error();
    C._pp = await r.json(); C._ppPicked = !!atLocal;
  } catch { const sec = pane(); const l = sec && sec.querySelector(".pp-loading"); if (l) l.textContent = "The table could not be loaded. Please try again."; return; }
  if (show) window._it.pp = "now";
  delete window._it["ppdn-now"];
  const sec = pane(); if (sec) sec.innerHTML = panePakshi();
}
function panePakshi() {
  const P = C.pancha_pakshi;
  if (!P) return `<div class="card"><h2>Pancha Pakshi</h2><p>This chart came from an older version of the calculator. Please cast it again.</p></div>`;
  const nak = Object.keys(NAK_AB)[P.nakshatra - 1];
  const G = C._pp;
  const goc = `<div class="chart-tools" style="margin-bottom:.4rem"><span></span><span class="ason" style="display:flex;gap:.5rem;align-items:center;flex-wrap:wrap"><label style="display:flex;gap:.5rem;align-items:center;margin:0">As on <input type="datetime-local" id="pp-at" value="${G ? G.moment.slice(0, 16) : ""}" style="width:auto"></label><button type="button" class="btn ghost" id="pp-now" style="padding:.35rem .9rem">Now</button></span></div>` +
    (G ? ppTables(G, "now") + `<p class="note">Times in the local time of the place of birth. The paksha is taken at the moment chosen.</p>` : `<p class="pp-loading loading">Working out the table…</p>`);
  if (!G) setTimeout(() => { if (!C._pp) loadPakshi(); }, 0);
  const chips = (l, cls) => l.map(b => `<span class="pp-chip ${cls}">${b}</span>`).join("");
  return `<div class="card pp-birdc"><h2 style="margin:0 0 .9rem">Pancha Pakshi</h2><div class="pp-bh"><div class="pp-medal">${PP_BIRD}</div><div><div class="pp-lbl">Your Birth Bird</div><div class="pp-name">${P.bird}</div></div></div>
    <div class="pp-facts"><div><span>Moon's nakshatra at birth</span><b>${nak}</b></div><div><span>Paksha at birth</span><b>${P.paksha} Paksha</b></div></div>
    <div class="pp-fe"><span class="pp-lbl">Friends</span>${chips(P.friends, "fr")}</div><div class="pp-fe"><span class="pp-lbl">Enemies</span>${chips(P.enemies, "en")}</div></div>
    <div class="card itcard pp-card" style="margin-top:1.1rem">${itabs("pp", [["birth", "Day of Birth", ppTables({ ...P.birth_day, bird: P.bird }, "birth")], ["now", "Gochara", goc]])}
    <p class="note">Each day (sunrise to sunset) and night (sunset to next sunrise) has five yamas. In each, the bird has a main activity, and the yama is split into five sub-periods. Tap a yama to see them. Ruling is strongest, then Eating, Walking, Sleeping and Dying.</p></div>`;
}
