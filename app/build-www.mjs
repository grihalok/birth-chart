// Builds app/www from the website's own front end (../static), so the app and the website share one code base.
// The app version calls the live server (navgraha.grihalok.com) and adds the app screens (app-shell.js, app.css).
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
const API = process.env.GL_API || "https://navgraha.grihalok.com";
// Step 4 (24 Dec 2026): every call the app makes to the engine says which app version made it (?app=1.4.2+ios),
// so the engine can keep old fields while that version is still on phones (see api.py, ENGINE_API)
const VERSION = JSON.parse(readFileSync("package.json", "utf8")).version;
const TAG_CALLS = `(function(){var base=${JSON.stringify(API.replace(/\/$/, "") + "/api/")},f=window.fetch;window.GL_APP_VER=${JSON.stringify(VERSION)};
window.fetch=function(u,o){try{if(typeof u==="string"&&u.indexOf(base)===0&&!/[?&]app=/.test(u)){var p=(window.Capacitor&&Capacitor.getPlatform&&Capacitor.getPlatform())||"web";
u+=(u.indexOf("?")<0?"?":"&")+"app="+encodeURIComponent(window.GL_APP_VER+" "+p)}}catch(e){}return f.call(window,u,o)}})();`;
rmSync("www", { recursive: true, force: true });
mkdirSync("www", { recursive: true });
cpSync("../static", "www/static", { recursive: true, filter: s => !/og-birth-chart|sample\.json|static\/index\.html$|static\/panchang\.html$|panchang-page\.js$|panchang-card\.html$|home-kundli\.html$|home-courses\.html$|courses-tribute\.html$/.test(s) });
let html = readFileSync("../static/index.html", "utf8");
html = html
  // the website's own page also loads a few files the app adds in its own order, and two that are the website's alone:
  // take them out first, so each file is loaded once (one code base, 23 Dec 2026)
  .replace(/<link rel="stylesheet" href="static\/(?:milan|chart-new)\.css[^"]*">\n?/g, "")
  .replace(/<script src="static\/(?:share-cards|milan-view|web-milan)\.js[^"]*"><\/script>\n?/g, "")
  // the app types the date and time of birth into boxes (DD / MM / YYYY, HH : MM : SS, am or pm): app/date-fields.html
  .replace(/ *<div><label for="f-date">[\s\S]*?<input id="f-time"[^>]*><\/div>\n/, readFileSync("date-fields.html", "utf8"))
  // the website's Birth Chart / Kundli Milan switch (the app has Kundli Milan in its own tab)
  .replace(/ *<div class="km-switch seg" id="km-sw"[\s\S]*?<\/div>\n\n?/, "")
  .replace(/ *<section id="km-sec" hidden>.*<\/section>\n\n?/, "")
  // the website's own head lines: the App Store banner, the move to grihalok.com and its canonical address
  .replace(/<meta name="apple-itunes-app"[^>]*>\n?/, "")
  .replace(/<script id="gl-home-redirect">[\s\S]*?<\/script>\n?/, "")
  .replace(/<link rel="canonical"[^>]*>\n?/, "")
  .replace(/<meta name="robots"[^>]*>\n?/, "")
  .replace(/<title>[^<]*<\/title>/, "<title>Griha Lok</title>")
  .replace(/(<link rel="stylesheet" href="static\/styles\.css[^"]*">)/, '$1\n<link rel="stylesheet" href="static/panchang.css">\n<link rel="stylesheet" href="static/ephemeris.css">\n<link rel="stylesheet" href="static/app.css">\n<link rel="stylesheet" href="static/milan.css">\n<link rel="stylesheet" href="static/yourday.css">')
  // the chart page's scripts (static/js/, eight parts since 23 Dec 2026): Hindi before them, the app's own after them
  .replace(/((?:<script src="static\/js\/[a-z-]+\.js[^"]*"><\/script>\n?)+)/,
    `<script>window.GL_API = ${JSON.stringify(API)}; window.GL_APP = true;\n${TAG_CALLS}</script>\n<script src="static/i18n/hi.js"></script>\n<script src="static/i18n.js"></script>\n$1\n<script src="static/panchang-view.js"></script>\n<script src="static/ephemeris-view.js"></script>\n<script src="static/milan-view.js"></script>\n<script src="static/share-cards.js"></script>\n<script src="static/yourday-view.js"></script>\n<script src="static/app-shell.js"></script>`);
if (!html.includes("static/js/render.js") || !html.includes('id="f-dd"') || html.includes('id="km-sw"') || !html.includes("app-shell.js") || !html.includes("app.css") || !html.includes("panchang-view.js") || !html.includes("panchang.css") || !html.includes("ephemeris-view.js") || !html.includes("ephemeris.css") || !html.includes("i18n.js") || !html.includes("milan-view.js") || !html.includes("milan.css") || !html.includes("yourday.css") || !html.includes("yourday-view.js") || !html.includes("window.GL_APP_VER")) throw new Error("index.html layout changed: app build markers not found");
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
writeFileSync("www/index.html", html);
console.log(`www built (API ${API})`);
