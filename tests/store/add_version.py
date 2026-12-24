"""Record an app version that has gone live (or into review) in a store, so the build server keeps testing it
against every new engine (Step 4, 24 Dec 2026).

    python tests/store/add_version.py 1.4.1 155 <commit> "App Store (live)"
    python tests/store/add_version.py --drop 1.3.4          # once /api/stats shows no phone uses it any more

It adds the version to tests/store/store-versions.json and copies that commit's widget data readers (Model.swift and the
Android widget code) into tests/store/<version>/. The commit is the one the store build was made from: the Android
build's run on GitHub, or the commit whose app/www was copied to the Mac for an iPhone build.
"""
import json
import os
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LIST = os.path.join(ROOT, "tests", "store", "store-versions.json")


def git(*a):
    return subprocess.check_output(["git", "-C", ROOT, *a], text=True)


def main(argv):
    store = json.load(open(LIST))
    if argv[:1] == ["--drop"]:
        store = [s for s in store if s["version"] != argv[1]]
        shutil.rmtree(os.path.join(ROOT, "tests", "store", argv[1]), ignore_errors=True)
    else:
        version, build, commit, where = argv
        full = git("rev-parse", commit).strip()
        d = os.path.join(ROOT, "tests", "store", version)
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, "Model.swift"), "w").write(git("show", f"{full}:app/ios-widget/Model.swift"))
        java = [f for f in git("ls-tree", "-r", "--name-only", full, "app/android-widget/java").split() if f.endswith(".java")]
        open(os.path.join(d, "widget-java.txt"), "w").write("".join(f"// ==== {f}\n" + git("show", f"{full}:{f}") for f in java))
        store = [s for s in store if s["version"] != version] + [{"version": version, "where": where, "build": int(build), "commit": full}]
        store.sort(key=lambda s: [int(x) for x in s["version"].split(".")])
    json.dump(store, open(LIST, "w"), indent=2)
    open(LIST, "a").write("\n")
    print("\n".join(f"{s['version']:7} build {s['build']:<4} {s['commit'][:7]}  {s['where']}" for s in store))


if __name__ == "__main__":
    main(sys.argv[1:])
