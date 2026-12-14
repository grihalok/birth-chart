"""Shared set-up for the NavGraha engine tests.

Test charts are public sample data only (no client or personal birth data in the repository).
"""
import os, sys
import pytest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
sys.path.insert(0, os.path.join(ROOT, "engine"))
os.environ.setdefault("GL_TEST", "1")

import api  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

SAMPLES = {
    # name: (date, time, lat, lon, timezone)
    "delhi_2000": ("2000-01-01", "12:00", 28.6139, 77.2090, "Asia/Kolkata"),
    "mumbai_night": ("1975-08-15", "23:45", 19.0760, 72.8777, "Asia/Kolkata"),
    "london": ("1990-03-21", "06:10", 51.5074, -0.1278, "Europe/London"),
    "new_york": ("1969-07-20", "20:17", 40.7128, -74.0060, "America/New_York"),
    "sydney": ("2012-12-21", "00:05", -33.8688, 151.2093, "Australia/Sydney"),
    "reykjavik_summer": ("2021-06-21", "12:00", 64.1466, -21.9426, "Atlantic/Reykjavik"),
    "early_1900": ("1901-01-01", "04:30", 22.5726, 88.3639, "Asia/Kolkata"),
}


@pytest.fixture(scope="session")
def client():
    return TestClient(api.app)


def birth(sample, **extra):
    d, t, lat, lon, tz = SAMPLES[sample]
    body = {"name": sample, "date": d, "time": t, "lat": lat, "lon": lon, "timezone": tz, "place": sample}
    body.update(extra)
    return body


@pytest.fixture(scope="session")
def charts(client):
    out = {}
    for name in SAMPLES:
        r = client.post("/api/chart", json=birth(name))
        assert r.status_code == 200, (name, r.text[:300])
        out[name] = r.json()
    return out
