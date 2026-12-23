# Griha Lok Birth Chart: web app

The public chart tool for navgraha.grihalok.com (until 8 Dec 2026 charts.grihalok.com, which still answers the API for installed apps and forwards pages). A small Python server (FastAPI) runs the same calculator
as the desktop (`engine/chart.py`, `panchang.py`, `shadbala.py`) and serves the front end in `static/`.

## Folder
| Path | What it is |
|---|---|
| `api.py` | The server: `/` (the page), `/api/places` (town search), `/api/chart` (full chart; Varshaphala for the years around today), `/api/varsha` (any other Varshaphala year), `/api/docs` (API reference) |
| `engine/` | chart.py, panchang.py, shadbala.py, grahainfo.py, nadi.py, varsha.py (copies of the desktop calculator), `ephe/` Swiss Ephemeris files, `places.json.gz` (170,000 towns with state, country, timezone) |
| `static/` | index.html, js/ (the chart page in eight parts), styles.css, fonts. Put `griha-lok-logo.png` and `favicon.png` here |
| `build_places.py` | Rebuilds `engine/places.json.gz` (needs `requirements-build.txt`); run only to refresh the town list |
| `Dockerfile` | How the server is built for hosting |

**Keep engine/ in step with the desktop calculator:** whenever any of those files changes,
copy the new files into `engine/` and redeploy. They are the same files.

## Run it on your PC
```
pip install -r requirements.txt
uvicorn api:app --reload
```
Open http://localhost:8000. `http://localhost:8000/?demo` shows a sample chart without typing anything.

## Put it online (Render, about USD 7 a month)
1. Create a **private** GitHub repository and upload this folder.
2. On render.com: New → Web Service → connect the repository → it finds the Dockerfile. Instance type: Starter.
   (The free type sleeps and takes about a minute to wake, so it is not suitable for visitors.)
3. Once it is live at `something.onrender.com`, open Settings → Custom Domains → add `navgraha.grihalok.com` (and keep `charts.grihalok.com`).
   Render shows a CNAME target.
4. In Wix: Domains → grihalok.com → Manage DNS records → CNAME: host `navgraha` (and `charts`), value = the Render target.
   HTTPS is set up automatically within an hour.
5. On grihalok.com add a menu item or button "Birth Chart" linking to https://navgraha.grihalok.com.

Google Cloud Run works the same way with the Dockerfile and costs little at low traffic.

## Licence (decided 2 Dec 2026: publish under the AGPL)
The whole app is published under the **GNU AGPL v3** (`LICENSE`) in a public GitHub repository, and the page
footer links to it ("Source code"). Swiss Ephemeris is used under its AGPL option. Every change that goes live
must also be pushed to the public repository. Keep personal birth data out of the code, comments and
sample files. The interpretation layer (research rules, local AI) is not part of this app and stays private.

## The phone app (later)
The front end is plain HTML, CSS and JavaScript with no build step, so it can be wrapped with Capacitor:
copy `static/` into the Capacitor project, set `window.GL_API = "https://navgraha.grihalok.com"` in index.html,
and the app calls the same server. CORS for the app is already allowed in `api.py` (`CORS_ORIGINS`).

## Privacy
Nothing is stored: each chart is calculated on request and returned. The server's access log records only
the request line, not the birth details (they travel in the request body).
