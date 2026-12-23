"""Kundli Milan (Ashtakoota) against Parashara's Light 9: invented sample births, 12:00 IST in New Delhi."""
import pytest
import milan

PL = [
 {
  "n": 1,
  "boy": "1991-02-26",
  "girl": "1994-02-16",
  "pts": [
   1,
   1,
   1.5,
   3,
   4,
   6,
   7,
   8
  ],
  "dosha": [
   "No",
   "No",
   "No"
  ],
  "total": 31.5
 },
 {
  "n": 3,
  "boy": "1992-03-11",
  "girl": "1995-03-05",
  "pts": [
   0,
   2,
   1.5,
   2,
   3,
   5,
   0,
   8
  ],
  "dosha": [
   "No",
   "Yes",
   "No"
  ],
  "total": 21.5
 },
 {
  "n": 4,
  "boy": "1993-01-31",
  "girl": "1996-01-29",
  "pts": [
   1,
   2,
   1.5,
   3,
   3,
   0,
   0,
   8
  ],
  "dosha": [
   "Yes",
   "Yes",
   "No"
  ],
  "total": 18.5
 },
 {
  "n": 5,
  "boy": "1994-01-28",
  "girl": "1993-01-11",
  "pts": [
   1,
   0,
   1.5,
   0,
   5,
   6,
   0,
   0
  ],
  "dosha": [
   "No",
   "Yes",
   "Yes"
  ],
  "total": 13.5
 },
 {
  "n": 6,
  "boy": "1990-01-16",
  "girl": "1994-03-01",
  "pts": [
   1,
   2,
   1.5,
   0,
   5,
   0,
   0,
   8
  ],
  "dosha": [
   "Yes",
   "Yes",
   "No"
  ],
  "total": 17.5
 },
 {
  "n": 7,
  "boy": "1991-02-24",
  "girl": "1995-01-26",
  "pts": [
   0,
   1,
   1.5,
   0,
   0.5,
   5,
   0,
   8
  ],
  "dosha": [
   "No",
   "Yes",
   "No"
  ],
  "total": 16.0
 },
 {
  "n": 8,
  "boy": "1992-03-30",
  "girl": "1996-02-24",
  "pts": [
   0,
   1,
   1.5,
   0,
   0.5,
   0,
   7,
   0
  ],
  "dosha": [
   "Yes",
   "No",
   "Yes"
  ],
  "total": 10.0
 },
 {
  "n": 9,
  "boy": "1993-01-21",
  "girl": "1993-02-01",
  "pts": [
   1,
   2,
   1.5,
   0,
   0.5,
   0,
   0,
   8
  ],
  "dosha": [
   "Yes",
   "Yes",
   "No"
  ],
  "total": 13.0
 },
 {
  "n": 10,
  "boy": "1990-01-17",
  "girl": "1995-03-01",
  "pts": [
   1,
   2,
   1.5,
   0,
   4,
   0,
   0,
   0
  ],
  "dosha": [
   "Yes",
   "Yes",
   "Yes"
  ],
  "total": 8.5
 }
]


def _chart(client, date):
    return client.post("/api/chart", json={"name": "Sample", "date": date, "time": "12:00", "lat": 28.6139,
                                           "lon": 77.209, "timezone": "Asia/Kolkata", "place": "New Delhi"}).json()


@pytest.mark.parametrize("pair", PL, ids=[f"pair{p['n']}" for p in PL])
def test_ashtakoota_matches_parasharas_light(client, pair):
    r = milan.match(_chart(client, pair["boy"]), _chart(client, pair["girl"]))
    assert [k["points"] for k in r["kootas"]] == pair["pts"]
    assert r["total"] == pair["total"] and r["out_of"] == 36
    assert [("Yes" if k["dosha"] else "No") for k in r["kootas"][5:]] == pair["dosha"]
    assert all(k["dosha"] is None for k in r["kootas"][:5])


def test_mangal_dosha_from_lagna_and_moon(client):
    m = milan.mangal(_chart(client, "1991-02-26"))
    assert set(m) == {"from_lagna", "from_moon", "lagna", "moon", "dosha"}
    assert m["dosha"] == (m["lagna"] or m["moon"])
    assert m["lagna"] == (m["from_lagna"] in (1, 2, 4, 7, 8, 12))


DASHKOOTA_PL = [{"n": 9, "boy": "1993-01-21", "girl": "1993-02-01", "pts": [3, 0, 0, 2, 0, 7, 0.5, 0, 8, 2, 0, 1, 1]}, {"n": 3, "boy": "1992-03-11", "girl": "1995-03-05", "pts": [3, 5, 2, 0, 2, 0, 1, 0, 8, 2, 0.5, 0, 0]}, {"n": 1, "boy": "1991-02-26", "girl": "1994-02-16", "pts": [3, 6, 0, 0, 2, 0, 4, 0, 8, 2, 0.5, 1, 1]}, {"n": 4, "boy": "1993-01-31", "girl": "1996-01-29", "pts": [3, 0, 0, 2, 2, 7, 1, 0, 8, 2, 0, 0, 1]}, {"n": 5, "boy": "1994-01-28", "girl": "1993-01-11", "pts": [3, 6, 0, 2, 0, 7, 5, 0, 4, 1, 0.5, 0, 1]}, {"n": 6, "boy": "1990-01-16", "girl": "1994-03-01", "pts": [3, 3, 0, 2, 0, 7, 5, 0, 4, 1, 0.5, 1, 1]}, {"n": 7, "boy": "1991-02-24", "girl": "1995-01-26", "pts": [3, 5, 0, 2, 0, 7, 0.5, 0, 8, 2, 0, 1, 0]}, {"n": 8, "boy": "1992-03-30", "girl": "1996-02-24", "pts": [0, 0, 2, 2, 2, 7, 0.5, 2, 8, 2, 0.5, 1, 0]}, {"n": 10, "boy": "1990-01-17", "girl": "1995-03-01", "pts": [3, 0, 0, 2, 0, 7, 4, 0, 0, 0, 0.5, 1, 1]}, {"n": 11, "boy": "1991-01-06", "girl": "1994-02-16", "pts": [0, 5, 0, 0, 2, 3.5, 0.5, 0, 8, 2, 0, 1, 0]}, {"n": 12, "boy": "1992-02-21", "girl": "1995-03-05", "pts": [3, 6, 2, 0, 0, 3.5, 0.5, 0, 8, 2, 0.5, 1, 0]}, {"n": 13, "boy": "1993-02-11", "girl": "1996-02-23", "pts": [0, 1, 0, 2, 2, 3.5, 0.5, 0, 8, 2, 0, 1, 0]}, {"n": 14, "boy": "1994-01-28", "girl": "1997-01-16", "pts": [3, 1, 0, 0, 2, 0, 4, 0, 0, 2, 0, 1, 1]}, {"n": 15, "boy": "1995-01-13", "girl": "1998-03-03", "pts": [0, 6, 0, 0, 2, 0, 1, 0, 8, 2, 1, 0, 0]}, {"n": 16, "boy": "1996-02-24", "girl": "1999-03-15", "pts": [0, 0, 2, 0, 2, 0, 0.5, 2, 8, 2, 0.5, 1, 1]}]


@pytest.mark.parametrize("pair", DASHKOOTA_PL, ids=[f"dk{p['n']}" for p in DASHKOOTA_PL])
def test_dashkoota_matches_parasharas_light(client, pair):
    r = milan.dashkoota(_chart(client, pair["boy"]), _chart(client, pair["girl"]))
    assert [k["points"] for k in r["kootas"]] == pair["pts"]
    assert r["total"] == sum(pair["pts"]) and r["out_of"] == 44


def _birth(date, name=""):
    return {"name": name, "date": date, "time": "12:00", "lat": 28.6139, "lon": 77.209,
            "timezone": "Asia/Kolkata", "place": "New Delhi"}


def test_milan_api_returns_all_three_methods(client):
    r = client.post("/api/milan", json={"boy": _birth("1991-02-26", "Ravi"), "girl": _birth("1994-02-16", "Meera")})
    assert r.status_code == 200
    d = r.json()
    assert d["total"] == 31.5 and d["dashkoota"]["total"] == 27.5 and d["names"] == ["Ravi", "Meera"]
    assert d["mangal"]["result"] in ("none", "cancelled", "present") and len(d["moon"]) == 2
    assert d["moon"][0]["nakshatra"] == "Pushya" and d["moon"][1]["nakshatra"] == "Ashwini"


def test_milan_api_refuses_bad_input(client):
    bad = _birth("1991-02-26"); bad["timezone"] = "Mars/Olympus"
    assert client.post("/api/milan", json={"boy": bad, "girl": _birth("1994-02-16")}).status_code == 422
    old = _birth("1700-01-01")
    assert client.post("/api/milan", json={"boy": old, "girl": _birth("1994-02-16")}).status_code == 422
    off = _birth("1991-02-26"); off["utc_offset"] = 5.5; off["timezone"] = None
    assert client.post("/api/milan", json={"boy": off, "girl": _birth("1994-02-16")}).status_code == 200


def test_mangal_cancellations(client):
    # pair 3: both charts at noon; every reason is a sentence and the result follows the reasons
    r = client.post("/api/milan", json={"boy": _birth("1992-03-11"), "girl": _birth("1995-03-05")}).json()["mangal"]
    assert (r["result"] == "cancelled") == bool(r["cancelled_by"]) or r["result"] == "none"
    assert all(s.endswith(".") for s in r["cancelled_by"])
    found = set()
    for d in ("1990-01-16", "1991-01-06", "1992-02-21", "1993-02-11", "1994-01-28", "1995-01-13", "1996-02-24",
              "1997-01-16", "1998-03-03", "1999-03-15", "1990-01-17", "1993-01-21", "1993-01-31", "1996-01-29"):
        m = client.post("/api/milan", json={"boy": _birth("1991-02-26"), "girl": _birth(d)}).json()["mangal"]
        found.add(m["result"])
    assert "none" in found or "cancelled" in found or "present" in found
