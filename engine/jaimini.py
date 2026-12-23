"""Jaimini readings (the "jaimini" block of a chart).

The rules are Arcchit Agarwal's, from his course The Jaimini Code, and are kept private: they live in
grihalok/griha-lok-research (jaimini_rules.py), which the build downloads into research/ (see fetch_research.py).
Without the private research the chart simply has no "jaimini" block, and the screens show nothing extra.
"""
import os, sys

_RESEARCH = os.environ.get("GL_RESEARCH") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "research")
if os.path.isdir(_RESEARCH) and _RESEARCH not in sys.path:
    sys.path.append(_RESEARCH)
try:
    import jaimini_rules as _rules
except ImportError:                       # pragma: no cover - without the private research there are no Jaimini readings
    _rules = None


def analyse(c):
    """The Jaimini readings for a chart.compute() result, or None without the private research."""
    return _rules.analyse(c) if _rules else None
