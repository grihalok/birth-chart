// App themes (1.3.2, chosen by Arcchit on 17 Dec 2026): More > Theme. The default look is Cream and Navy. Each other
// theme is the app's own style sheets with the navy, brass, pale gold and cream swapped for the theme's colours, plus
// the page, header, day card and card backgrounds. build-www.mjs writes one file per theme (static/theme-<id>.css);
// the page loads it instead of the default style sheets when the theme is chosen (see index.html, gl-theme).
export const THEMES = {
  blackolive: { name: "Ivory and Black Olive", P: "#2B2E22", A: "#A08A55", AL: "#D0BC8C", AP: "#ECEADF", BG: "#F6F4EC", D: 0.05,
    page: "#F6F4EC", head: "#2B2E22", day: "#2B2E22", panc: "#FFFFFF", inner: "#F6F4EC", nav: "rgba(255,255,255,.92)" },
  stone: { name: "Stone and Olive", P: "#525840", A: "#8F7B4E", AL: "#C7B184", AP: "#E6E2D6", BG: "#E3E0D7", D: 0.08,
    page: "#E3E0D7", head: "#525840", day: "#5E654A", panc: "#FBFAF6", inner: "#FFFFFF", nav: "rgba(251,250,246,.9)" },
  terracotta: { name: "Terracotta and Olive", P: "#8A4A31", A: "#6E7A4C", AL: "#C6A36A", AP: "#EFE2D0", BG: "#F2E8DA", D: 0.12,
    page: "#F2E8DA", head: "#8A4A31", day: "#94533A", panc: "#FCF7F0", inner: "#FFFFFF", nav: "rgba(252,247,240,.92)" },
};
const NAVY = ["#2e3a56", "#3d4b6d", "#263252", "#1f2944", "#2a3557", "#34415f"];
const BRASS = ["#a97c2f", "#b8893a", "#9a7230", "#8a6420", "#9a6f1e", "#8a6a33", "#8a651f", "#7a5a20", "#a16207"];
const GOLDL = ["#c99a45", "#e3bc68", "#f1d08a", "#e3c48a", "#edc26c", "#e8c77a"];
const PALE = ["#ecdcb8", "#f6ecd5", "#e6dcc8", "#ddd2bd", "#f6eedc"];
const BG = ["#fffef9", "#fbf8f1", "#fffcf5"];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (h, o, k) => "#" + rgb(h).map((x, i) => Math.round(x * (1 - k) + rgb(o)[i] * k).toString(16).padStart(2, "0")).join("");
const swap = (css, list, to) => list.reduce((s, h) => s.replace(new RegExp(h + "(?![0-9a-f])", "gi"), to), css);

/** One base style sheet in the theme's colours. */
export function recolour(css, t) {
  const dark = mix(t.P, "#000000", t.D);
  for (const h of ["#1b233b", "#1f2638", "#232d45"]) css = css.replace(new RegExp(h, "gi"), dark);
  for (const h of ["#34436a", "#3a4668", "#4a5674"]) css = css.replace(new RegExp(h, "gi"), mix(t.P, "#ffffff", 0.12));
  for (const h of ["#6b86ad", "#6c7899"]) css = css.replace(new RegExp(h, "gi"), mix(t.P, "#ffffff", 0.42));
  css = css.replace(/rgba\(\s*27\s*,\s*35\s*,\s*59/g, "rgba(" + rgb(dark).join(","));
  css = swap(css, NAVY, t.P); css = swap(css, BRASS, t.A); css = swap(css, GOLDL, t.AL); css = swap(css, PALE, t.AP); css = swap(css, BG, t.BG);
  css = css.replace(/rgba\(\s*46\s*,\s*58\s*,\s*86/g, "rgba(" + rgb(t.P).join(","));
  css = css.replace(/rgba\(\s*169\s*,\s*124\s*,\s*47/g, "rgba(" + rgb(t.A).join(","));
  return css;
}

/** The theme's surfaces, laid over the recoloured style sheets. */
export const surfaces = t => `
/* theme surfaces */
body.app{background:${t.page} !important}
header.apphead{background:${t.head} !important}
.card.pj-head:not(.pj-panc){background:${t.day} !important;box-shadow:none !important}
.card.pj-head.pj-panc,.card.pj-panc{background:${t.panc} !important}
.pj-lr,.pj-sun,.pj-c,.pj-win,.pj-yt,.pj-sy,.pj-cy{background:${t.inner} !important}
nav.appnav{background:${t.nav} !important}
#scr-chart .card{background:${t.panc} !important}
#scr-chart .who, #scr-chart .who *{color:${t.P}}
`;
