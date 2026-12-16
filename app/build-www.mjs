// Builds app/www from the website's own front end (../static), so the app and the website share one code base.
// The app version calls the live server (navgraha.grihalok.com) and adds the app screens (app-shell.js, app.css).
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { THEMES, recolour, surfaces } from "./themes.mjs";
const API = process.env.GL_API || "https://navgraha.grihalok.com";
rmSync("www", { recursive: true, force: true });
mkdirSync("www", { recursive: true });
cpSync("../static", "www/static", { recursive: true, filter: s => !/og-birth-chart|sample\.json|static\/index\.html$|static\/panchang\.html$|panchang-page\.js$|panchang-card\.html$|home-kundli\.html$|home-courses\.html$|courses-tribute\.html$/.test(s) });
let html = readFileSync("../static/index.html", "utf8");
html = html
  .replace(/<meta name="robots"[^>]*>\n?/, "")
  .replace(/<title>[^<]*<\/title>/, "<title>Griha Lok</title>")
  .replace(/(<link rel="stylesheet" href="static\/styles\.css[^"]*">)/, '$1\n<link rel="stylesheet" href="static/panchang.css">\n<link rel="stylesheet" href="static/ephemeris.css">\n<link rel="stylesheet" href="static/app.css">\n<link rel="stylesheet" href="static/milan.css">')
  .replace(/(<script src="static\/app\.js[^"]*"><\/script>)/,
    `<script>window.GL_API = ${JSON.stringify(API)}; window.GL_APP = true;</script>\n<script src="static/i18n/hi.js"></script>\n<script src="static/i18n.js"></script>\n$1\n<script src="static/panchang-view.js"></script>\n<script src="static/ephemeris-view.js"></script>\n<script src="static/milan-view.js"></script>\n<script src="static/share-cards.js"></script>\n<script src="static/app-shell.js"></script>`);
if (!html.includes("app-shell.js") || !html.includes("app.css") || !html.includes("panchang-view.js") || !html.includes("panchang.css") || !html.includes("ephemeris-view.js") || !html.includes("ephemeris.css") || !html.includes("i18n.js") || !html.includes("milan-view.js") || !html.includes("milan.css")) throw new Error("index.html layout changed: app build markers not found");
// Android launch screen: Android 12+ only lets the system splash show the app icon, so the system splash is a
// plain colour (assets/android_splash.py) and the page shows the same launch image as the iPhone, then fades it.
cpSync("assets/launch-web.jpg", "www/static/launch.jpg");
cpSync("assets/launch-web-dark.jpg", "www/static/launch-dark.jpg");
const LAUNCH = `<script>if(/Android/i.test(navigator.userAgent))document.documentElement.classList.add("gl-launch")</script>
<style>#gl-launch{display:none}.gl-launch #gl-launch{display:block;position:fixed;inset:0;z-index:2147483647;background:#FFFEF9;transition:opacity .35s ease}
#gl-launch img{width:100%;height:100%;object-fit:cover;display:block}#gl-launch.out{opacity:0;pointer-events:none}
@media (prefers-color-scheme:dark){.gl-launch #gl-launch{background:#2E3B5B}}</style>`;
const LAUNCH_BODY = `<div id="gl-launch" aria-hidden="true"><picture><source srcset="static/launch-dark.jpg" media="(prefers-color-scheme: dark)"><img src="static/launch.jpg" alt=""></picture></div>
<script>(function(){var d=document.documentElement;if(!d.classList.contains("gl-launch"))return;var t0=Date.now();
function sys(){try{var S=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.SplashScreen;if(S)S.hide({fadeOutDuration:0})}catch(e){}}
var im=document.querySelector("#gl-launch img");function shown(){requestAnimationFrame(function(){requestAnimationFrame(sys)})}
if(im.complete)shown();else{im.addEventListener("load",shown);im.addEventListener("error",shown)}
setTimeout(function(){var e=document.getElementById("gl-launch");e.classList.add("out");setTimeout(function(){e.remove();d.classList.remove("gl-launch")},400)},1400)})()</script>`;
html = html.replace("</head>", LAUNCH + "\n</head>").replace(/<body([^>]*)>/, "<body$1>\n" + LAUNCH_BODY);
if (!html.includes('id="gl-launch"')) throw new Error("launch screen not inserted");
// themes (1.3.2): one style sheet per theme, and a few lines that load it before the page is drawn
const BASE = ["styles", "panchang", "ephemeris", "app", "milan"];
for (const [id, t] of Object.entries(THEMES)) {
  const css = BASE.map(n => `/* ${n}.css */\n` + recolour(readFileSync(`../static/${n}.css`, "utf8"), t)).join("\n") + surfaces(t);
  writeFileSync(`www/static/theme-${id}.css`, css);
}
const THEME_BOOT = `<script>(function(){try{var t=localStorage.getItem("gl-theme");if(!t||!/^(${Object.keys(THEMES).join("|")})$/.test(t))return;
var b=/static\\/(styles|panchang|ephemeris|app|milan)\\.css/;document.querySelectorAll('link[rel="stylesheet"]').forEach(function(l){if(b.test(l.getAttribute("href")))l.disabled=true});
var l=document.createElement("link");l.rel="stylesheet";l.href="static/theme-"+t+".css";document.head.appendChild(l);document.documentElement.setAttribute("data-theme",t);
var c={${Object.entries(THEMES).map(([id, t]) => `${id}:"${t.head}"`).join(",")}}[t],m=document.querySelector('meta[name="theme-color"]');if(m&&c)m.setAttribute("content",c)}catch(e){}})()</script>`;
html = html.replace(/(<link rel="stylesheet" href="static\/milan\.css">)/, "$1\n" + THEME_BOOT);
if (!html.includes('localStorage.getItem("gl-theme")')) throw new Error("theme loader not inserted");
writeFileSync("www/index.html", html);
console.log(`www built (API ${API})`);
