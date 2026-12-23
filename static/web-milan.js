/* Kundli Milan on the website (15 Dec 2026): a Birth Chart / Kundli Milan switch at the top of the calculator page,
   the same matching screen as the NavGraha app (milan-view.js, engine /api/milan). Opens on Kundli Milan with ?tab=milan. */
"use strict";
(function () {
  const sw = document.getElementById("km-sw"), sec = document.getElementById("km-sec"), root = document.getElementById("km-root");
  if (!sw || !sec || !root || !window.GLMilan) return;
  let mounted = false;
  async function share(blob, name) {
    const file = new File([blob], name, { type: "image/png" });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "Kundli Milan" }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;   // computers: save the picture
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function show(tab) {
    const milan = tab === "milan";
    document.body.classList.toggle("km-on", milan);
    sec.hidden = !milan;
    sw.querySelectorAll("[data-kmw]").forEach(b => { const on = b.dataset.kmw === tab; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
    if (milan && !mounted) {
      mounted = true;
      window.GLMilan.mount(root, { book: "https://www.grihalok.com/services/marriage-matching", target: "_top", share });
    }
  }
  sw.addEventListener("click", e => { const b = e.target.closest("[data-kmw]"); if (b) show(b.dataset.kmw); });
  if (new URLSearchParams(location.search).get("tab") === "milan") show("milan");
})();
