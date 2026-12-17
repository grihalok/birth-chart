"""Download Arcchit's private research (grihalok/griha-lok-research) into research/ for the engine.

The key is a read-only GitHub token: the Render secret file `research_token` (Docker build) or the
RESEARCH_TOKEN environment variable (GitHub Actions). Without a key, or if the download fails, research/ is left
empty and the engine runs without the private files (the D150 table then has no Nadiamsa names).

    python fetch_research.py [target_dir] [--require]

With --require (the Render build, 18 Dec 2026) a missing key, a failed download or a missing file is an error, so the
build stops and Render keeps the version that is live, instead of going live without the private files.
"""
import io, os, sys, tarfile, urllib.request

REPO = "grihalok/griha-lok-research"
NEEDED = ["nadiamsa.py", "jaimini_rules.py"]        # the files the engine loads from research/


def token():
    for p in ("/run/secrets/research_token", "/etc/secrets/research_token"):
        if os.path.exists(p):
            return open(p).read().strip()
    return os.environ.get("RESEARCH_TOKEN", "").strip()


def fail(require, msg):
    print(f"research: {msg}" + (" (required: the build stops)" if require else ", skipped"))
    if require:
        sys.exit(1)


def main(dst, require=False):
    os.makedirs(dst, exist_ok=True)
    key = token()
    if not key:
        return fail(require, "no key")
    req = urllib.request.Request(f"https://api.github.com/repos/{REPO}/tarball/main",
                                 headers={"Authorization": f"Bearer {key}", "Accept": "application/vnd.github+json"})
    try:
        data = urllib.request.urlopen(req, timeout=60).read()
    except Exception as e:                      # without --require the site still builds without the private files
        return fail(require, f"download failed ({type(e).__name__})")
    with tarfile.open(fileobj=io.BytesIO(data)) as t:
        for m in t.getmembers():
            parts = m.name.split("/", 1)        # drop GitHub's top folder (owner-repo-sha)
            if len(parts) < 2 or not parts[1] or ".." in parts[1].split("/") or not (m.isfile() or m.isdir()):
                continue
            m.name = parts[1]
            t.extract(m, dst)
    print("research:", ", ".join(sorted(os.listdir(dst))))
    missing = [f for f in NEEDED if not os.path.isfile(os.path.join(dst, f))]
    if missing:
        fail(require, "missing " + ", ".join(missing))


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a != "--require"]
    main(args[0] if args else "research", "--require" in sys.argv[1:])
