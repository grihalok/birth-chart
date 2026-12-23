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

    def merge_same_files(self, pairs):
        """One code base (23 Dec 2026): the website and the app serve the same file, so a script loaded under both
        labels is one file, and what counts is what the website and app journeys reach together. pairs:
        {new label: [labels]}; merged only when every label carries exactly the same source."""
        for new, labels in pairs.items():
            srcs = [self.src.get(l) for l in labels]
            if not all(srcs) or any(x != srcs[0] for x in srcs):
                continue
            self.src[new] = srcs[0]
            self.hit[new] = set().union(*(self.hit[l] for l in labels))
            for l in labels:
                self.src.pop(l, None); self.hit.pop(l, None)

    def combined(self, labels):
        """Coverage of several scripts taken together, weighted by their size (the chart page's parts)."""
        tot = cov = 0
        for label in labels:
            src = self.src.get(label, "")
            idx = [i for i, ch in enumerate(src) if not ch.isspace()]
            tot += len(idx); cov += sum(1 for i in idx if i in self.hit[label])
        return round(100 * cov / max(1, tot), 1)

    def uncovered_spans(self, label, limit=200, min_len=4):
        """The untested pieces of a script, as [line, text]: every run of code that never ran, at least min_len
        characters long. Shows what a test still has to reach, inside lines too."""
        src, hit, out, i, n = self.src.get(label, ""), self.hit[label], [], 0, len(self.src.get(label, ""))
        while i < n and len(out) < limit:
            if src[i].isspace() or i in hit:
                i += 1; continue
            j = i
            while j < n and (j not in hit or src[j].isspace()):
                if src[j] == "\n" and j > i: break
                j += 1
            piece = src[i:j].strip()
            if len(piece) >= min_len:
                out.append([src.count("\n", 0, i) + 1, piece[:160]])
            i = j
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
