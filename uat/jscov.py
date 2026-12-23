"""Front-end coverage from Chromium's own coverage (the DevTools Coverage data), merged across every page the UAT opens.

Each script's coverage is the share of its non-blank characters that ran at least once: block-level ranges from
Profiler.takePreciseCoverage (detailed), outer ranges first, inner ranges overriding them.
"""
import json, os, re
from collections import defaultdict


class JSCoverage:
    def __init__(self, watch):
        self.watch = watch                       # {"label": regex matching the script URL}
        self.hit = defaultdict(set)              # label -> covered character offsets
        self.src = {}                            # label -> source text

    def start(self, page):
        cdp = page.context.new_cdp_session(page)
        cdp.send("Profiler.enable")
        cdp.send("Debugger.enable")
        cdp.send("Profiler.startPreciseCoverage", {"callCount": True, "detailed": True})
        page._gl_cdp = cdp

    def collect(self, page):
        cdp = getattr(page, "_gl_cdp", None)
        if not cdp:
            return
        try:
            res = cdp.send("Profiler.takePreciseCoverage")["result"]
        except Exception:
            return
        for s in res:
            label = self._label(s["url"])
            if not label:
                continue
            if label not in self.src:
                try:
                    self.src[label] = cdp.send("Debugger.getScriptSource", {"scriptId": s["scriptId"]})["scriptSource"]
                except Exception:
                    continue
            n = len(self.src[label])
            counts = [None] * n
            for fn in s["functions"]:
                for r in fn["ranges"]:            # ranges are ordered outer to inner
                    a, b = max(0, r["startOffset"]), min(n, r["endOffset"])
                    for i in range(a, b):
                        counts[i] = r["count"]
            self.hit[label].update(i for i, c in enumerate(counts) if c)

    def _label(self, url):
        for label, rx in self.watch.items():
            if re.search(rx, url):
                return label
        return None

    def report(self):
        out = {}
        for label, src in self.src.items():
            total = [i for i, ch in enumerate(src) if not ch.isspace()]
            covered = sum(1 for i in total if i in self.hit[label])
            out[label] = round(100 * covered / max(1, len(total)), 1)
        return out

    def uncovered_lines(self, label, limit=60):
        """Line numbers with no covered character (to see what a test still has to reach)."""
        src, hit = self.src.get(label, ""), self.hit[label]
        lines, pos = [], 0
        for no, line in enumerate(src.split("\n"), 1):
            idx = [pos + i for i, ch in enumerate(line) if not ch.isspace()]
            if idx and not any(i in hit for i in idx):
                lines.append(no)
            pos += len(line) + 1
        return lines[:limit]
