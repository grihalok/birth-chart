// Builds app/www from the website's own front end (../static), so the app and the website share one code base.
// The app version calls the live server (charts.grihalok.com) and adds the app screens (app-shell.js, app.css).
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
const API = process.env.GL_API || "https://charts.grihalok.com";
rmSync("www", { recursive: true, force: true });
mkdirSync("www", { recursive: true });
cpSync("../static", "www/static", { recursive: true, filter: s => !/og-birth-chart|sample\.json|static\/index\.html$|static\/panchang\.html$|panchang-page\.js$|panchang-card\.html$|home-kundli\.html$|home-courses\.html$|courses-tribute\.html$/.test(s) });
let html = readFileSync("../static/index.html", "utf8");
html = html
  .replace(/<meta name="robots"[^>]*>\n?/, "")
  .replace(/<title>[^<]*<\/title>/, "<title>Griha Lok</title>")
  .replace(/(<link rel="stylesheet" href="static\/styles\.css[^"]*">)/, '$1\n<link rel="stylesheet" href="static/panchang.css">\n<link rel="stylesheet" href="static/ephemeris.css">\n<link rel="stylesheet" href="static/app.css">')
  .replace(/(<script src="static\/app\.js[^"]*"><\/script>)/,
    `<script>window.GL_API = ${JSON.stringify(API)}; window.GL_APP = true;</script>\n<script src="static/i18n/hi.js"></script>\n<script src="static/i18n.js"></script>\n$1\n<script src="static/panchang-view.js"></script>\n<script src="static/ephemeris-view.js"></script>\n<script src="static/app-shell.js"></script>`);
if (!html.includes("app-shell.js") || !html.includes("app.css") || !html.includes("panchang-view.js") || !html.includes("panchang.css") || !html.includes("ephemeris-view.js") || !html.includes("ephemeris.css") || !html.includes("i18n.js")) throw new Error("index.html layout changed: app build markers not found");
writeFileSync("www/index.html", html);
console.log(`www built (API ${API})`);
