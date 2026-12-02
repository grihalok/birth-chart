"""Build engine/places.json.gz: every town of 1,000+ people worldwide, with state, country,
coordinates, IANA timezone and alternate spellings. Run once at build time (Dockerfile does it).
Sources: geonamescache (GeoNames cities1000) + reverse_geocoder (same list with state names)."""
import csv, gzip, json, os, unicodedata
import geonamescache, reverse_geocoder


def norm(s):
    return "".join(c for c in unicodedata.normalize("NFKD", s.lower()) if c.isalnum() or c == " ").strip()


gc = geonamescache.GeonamesCache(min_city_population=1000)
countries = {k: v["name"] for k, v in gc.get_countries().items()}
rg = os.path.join(os.path.dirname(reverse_geocoder.__file__), "rg_cities1000.csv")
admin = {}
for row in csv.DictReader(open(rg, encoding="utf-8")):
    admin.setdefault((norm(row["name"]), row["cc"]), []).append((float(row["lat"]), float(row["lon"]), row["admin1"]))

out = []
for c in gc.get_cities().values():
    a1 = ""
    for la, lo, ad in admin.get((norm(c["name"]), c["countrycode"]), []):
        if abs(la - c["latitude"]) < 0.2 and abs(lo - c["longitude"]) < 0.2:
            a1 = ad; break
    alts = sorted({norm(x) for x in c.get("alternatenames", []) if x and x.isascii()} - {norm(c["name"])})
    out.append([c["name"], a1, c["countrycode"], round(c["latitude"], 4), round(c["longitude"], 4),
                c["timezone"], c["population"], alts[:12]])
out.sort(key=lambda r: -r[6])
os.makedirs("engine", exist_ok=True)
with gzip.open("engine/places.json.gz", "wt", encoding="utf-8") as f:
    json.dump({"countries": countries, "places": out}, f, separators=(",", ":"))
print(len(out), "places;", sum(1 for r in out if r[1]), "with state names")
