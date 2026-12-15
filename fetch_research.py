"""Download Arcchit's private research (grihalok/griha-lok-research) into research/ for the engine.

The key is a read-only GitHub token: the Render secret file `research_token` (Docker build) or the
RESEARCH_TOKEN environment variable (GitHub Actions). Without a key, or if the download fails, research/ is left
empty and the engine runs without the private files (the D150 table then has no Nadiamsa names).

    python fetch_research.py [target_dir]
"""
import io, os, sys, tarfile, urllib.request

REPO = "grihalok/griha-lok-research"


def token():
    for p in ("/run/secrets/research_token", "/etc/secrets/research_token"):
        if os.path.exists(p):
            return open(p).read().strip()
    return os.environ.get("RESEARCH_TOKEN", "").strip()


def main(dst):
    os.makedirs(dst, exist_ok=True)
    key = token()
    if not key:
        print("research: no key, skipped")
        return
    req = urllib.request.Request(f"https://api.github.com/repos/{REPO}/tarball/main",
                                 headers={"Authorization": f"Bearer {key}", "Accept": "application/vnd.github+json"})
    try:
        data = urllib.request.urlopen(req, timeout=60).read()
    except Exception as e:                      # the site still builds without the private files
        print(f"research: download failed ({type(e).__name__}), skipped")
        return
    with tarfile.open(fileobj=io.BytesIO(data)) as t:
        for m in t.getmembers():
            parts = m.name.split("/", 1)        # drop GitHub's top folder (owner-repo-sha)
            if len(parts) < 2 or not parts[1] or ".." in parts[1].split("/") or not (m.isfile() or m.isdir()):
                continue
            m.name = parts[1]
            t.extract(m, dst)
    print("research:", ", ".join(sorted(os.listdir(dst))))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "research")
