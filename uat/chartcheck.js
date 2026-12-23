/* Picture checks for the chart drawings (Step 3, 23 Dec 2026). Run in the page: chartProblems(svg) returns a list of
   problems in one drawn chart, empty when the chart is clean. Rules:
   - every graha label (name, degree, nakshatra, karaka, Arudha pad, transit) lies wholly inside one house;
   - no two labels overlap;
   - in the transit band round the North Indian chart, every transit and its degree stays clear of the band's lines,
     outside the birth chart and inside the outer frame.
   Sign numbers, the chart's title and the Lagna mark are left out: they sit on the lines by design. */
(() => {
  const TOL = 1.2;                     // drawing units a label may touch past a line (anti-aliasing, rounding)
  const SKIP = new Set(["num", "ttl", "sub", "asc"]);
  const skip = t => [...t.classList].some(c => SKIP.has(c)) || !t.textContent.trim();
  const ptsOf = el => {
    if (el.tagName === "rect") { const x = +el.getAttribute("x"), y = +el.getAttribute("y"), w = +el.getAttribute("width"), h = +el.getAttribute("height");
      return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
    return el.getAttribute("points").trim().split(/\s+/).map(p => p.split(",").map(Number));
  };
  // signed distance from a point to a convex polygon's inside (positive inside, negative outside)
  const inside = (P, [x, y]) => {
    let area = 0;                      // the polygon's own turning direction decides which side is inside
    for (let i = 0; i < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length]; area += ax * by - bx * ay; }
    const sign = area > 0 ? 1 : -1;
    let min = Infinity;
    for (let i = 0; i < P.length; i++) {
      const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length];
      const ex = bx - ax, ey = by - ay, L = Math.hypot(ex, ey) || 1;
      min = Math.min(min, sign * (ex * (y - ay) - ey * (x - ax)) / L);
    }
    return min;
  };
  const corners = b => [[b.x, b.y], [b.x + b.width, b.y], [b.x + b.width, b.y + b.height], [b.x, b.y + b.height]];
  const overlap = (a, b) => Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
  // the glyphs' real extent: the text's box less the font's empty space above and below
  // a label's box in its chart's own drawing units: labels sit in groups scaled to fit their house, so the box is
  // carried through those transforms (getBBox alone gives it before scaling)
  const box = t => {
    const b = t.getBBox(), pad = b.height * 0.18, svg = t.ownerSVGElement;
    const M = svg.getScreenCTM().inverse().multiply(t.getScreenCTM());
    const P = [[b.x + 0.5, b.y + pad], [b.x + b.width - 0.5, b.y + pad], [b.x + b.width - 0.5, b.y + b.height - pad], [b.x + 0.5, b.y + b.height - pad]]
      .map(([x, y]) => [M.a * x + M.c * y + M.e, M.b * x + M.d * y + M.f]);
    const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
    return { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys), t };
  };
  const name = t => `"${t.textContent.trim().slice(0, 24)}"`;

  function houseChart(svg, where, out) {
    const houses = [...svg.querySelectorAll(":scope > .hs, :scope > g > .hs")].map(ptsOf);
    if (houses.length < 12) return;
    const labels = [...svg.querySelectorAll("text")].filter(t => t.ownerSVGElement === svg && !skip(t)).map(box);
    for (const b of labels) {
      const c = [b.x + b.width / 2, b.y + b.height / 2];
      const h = houses.map(P => inside(P, c)).reduce((best, d, i) => (d > best[0] ? [d, i] : best), [-Infinity, -1]);
      if (h[1] < 0 || h[0] < -TOL) { out.push(`${where}: ${name(b.t)} is not inside a house`); continue; }
      const worst = Math.min(...corners(b).map(p => inside(houses[h[1]], p)));
      if (worst < -TOL) out.push(`${where}: ${name(b.t)} crosses the edge of its house by ${(-worst).toFixed(1)}`);
    }
    for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) {
      const a = labels[i], b = labels[j], o = overlap(a, b);
      // a real overlap, not a hair's touch that comes and goes with how each machine draws the fonts
      if (o > 6 && o > 0.15 * Math.min(a.width * a.height, b.width * b.height)) out.push(`${where}: ${name(a.t)} overlaps ${name(b.t)} by ${o.toFixed(1)} (boxes ${[a, b].map(z => [z.x, z.y, z.width, z.height].map(v => v.toFixed(1)).join(",")).join(" / ")})`);
    }
  }

  function band(svg, where, out) {
    const lines = [...svg.querySelectorAll(":scope > line.rl")].map(l => ["x1", "y1", "x2", "y2"].map(k => +l.getAttribute(k)));
    if (!lines.length) return;
    const inner = svg.querySelector(":scope > svg"), B = +inner.getAttribute("x"), W = B * 2 + +inner.getAttribute("width");
    const labels = [...svg.querySelectorAll("text.rg, text.rd")].filter(t => t.ownerSVGElement === svg).map(box);
    const segDist = ([x1, y1, x2, y2], b) => {       // distance from a line segment to a box (0 when they touch)
      let best = Infinity;
      for (let k = 0; k <= 40; k++) {
        const x = x1 + (x2 - x1) * k / 40, y = y1 + (y2 - y1) * k / 40;
        const dx = Math.max(b.x - x, 0, x - (b.x + b.width)), dy = Math.max(b.y - y, 0, y - (b.y + b.height));
        best = Math.min(best, Math.hypot(dx, dy));
      }
      return best;
    };
    for (const b of labels) {
      if (b.x < -TOL || b.y < -TOL || b.x + b.width > W + TOL || b.y + b.height > W + TOL) out.push(`${where}: transit ${name(b.t)} runs off the chart`);
      if (b.x + b.width > B + TOL && b.x < W - B - TOL && b.y + b.height > B + TOL && b.y < W - B - TOL) out.push(`${where}: transit ${name(b.t)} runs into the birth chart`);
      for (const L of lines) if (segDist(L, b) < 0.5) { out.push(`${where}: transit ${name(b.t)} touches a line of the band`); break; }
    }
    for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++)
      if (overlap(labels[i], labels[j]) > 4) out.push(`${where}: transit ${name(labels[i].t)} overlaps ${name(labels[j].t)}`);
  }

  window.chartProblems = (root, where = "chart") => {
    const out = [];
    const all = root.tagName === "svg" ? [root, ...root.querySelectorAll("svg")] : [...root.querySelectorAll("svg")];
    all.forEach(s => { houseChart(s, where, out); band(s, where, out); });
    return out;
  };
})();
