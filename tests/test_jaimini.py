"""Jaimini readings: the rules are private (grihalok/griha-lok-research, tested there). Here: the chart carries
the block when the private research is present, and leaves it out when it is not."""
import os, sys
import pytest
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "engine"))
import chart
import jaimini


def test_jaimini_block_when_the_research_is_present():
    if jaimini._rules is None:
        pytest.skip("private research not downloaded")
    c = chart.compute("Sample", "2000-01-01", "12:00", 5.5, 28.6139, 77.209)
    j = c["jaimini"]
    for k in ("karakamsha", "raja_yogas", "argala", "upapada", "career_periods", "care_periods"):
        assert k in j
    assert "sutras" not in j["karakamsha"] and len(j["argala"]) == 12


def test_no_jaimini_block_without_the_research(monkeypatch):
    monkeypatch.setattr(jaimini, "_rules", None)
    assert jaimini.analyse({}) is None
    c = chart.compute("Sample", "2000-01-01", "12:00", 5.5, 28.6139, 77.209)
    assert "jaimini" not in c


def test_private_research_loads_in_the_live_build():
    """The Render build sets GL_REQUIRE_RESEARCH=1 (18 Dec 2026): the build stops unless both private files load,
    so the site never goes live without the Jaimini readings or the D150 Nadiamsa names."""
    if os.environ.get("GL_REQUIRE_RESEARCH") != "1":
        pytest.skip("private research not required here")
    import grahainfo
    assert jaimini._rules is not None, "jaimini_rules.py did not load"
    assert grahainfo._nadi is not None, "nadiamsa.py did not load"
