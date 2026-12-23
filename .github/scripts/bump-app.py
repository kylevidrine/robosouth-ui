#!/usr/bin/env python3
"""Move one app to a given @robosouth/ui commit and prove it still builds.

Usage: bump-app.py <folder with the app's package.json> <full commit sha>
Never commits or pushes. Exit 0 = ready to commit, non-zero = leave the app alone.
- Sets the version in BOTH package.json and package-lock.json.
- Runs the app's own build. If the shared code needs a stock shadcn element the
  app does not have, adds it with shadcn's official command and builds again.
- Refuses if anything besides package files and brand-new files changed.
"""
import json, os, re, subprocess, sys

app, sha = os.path.abspath(sys.argv[1]), sys.argv[2]
assert re.fullmatch(r"[0-9a-f]{40}", sha), "need the full commit sha"

def run(*cmd):
    p = subprocess.run(cmd, cwd=app, text=True, stdin=subprocess.DEVNULL,
                       stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    return p.returncode, p.stdout

def must(*cmd):
    code, out = run(*cmd)
    if code:
        sys.exit(f"FAILED: {' '.join(cmd)}\n{out[-3000:]}")

must("npm", "install", "--no-audit", "--no-fund")
must("npm", "install", "--no-audit", "--no-fund", f"github:kylevidrine/robosouth-ui#{sha}")
lock = json.load(open(f"{app}/package-lock.json"))["packages"]
for where in (lock["node_modules/@robosouth/ui"]["resolved"],
              json.load(open(f"{app}/package.json"))["dependencies"]["@robosouth/ui"]):
    assert where.endswith("#" + sha), f"version did not move: {where}"

added = []
while True:
    code, out = run("npm", "run", "build")
    if code == 0:
        break
    need = {n for n in re.findall(r"components/ui/([a-z][a-z-]*)", out)
            if not any(os.path.exists(f"{app}/src/components/ui/{n}.{e}") for e in ("tsx", "jsx", "ts", "js"))}
    if not need or not os.path.exists(f"{app}/components.json") or len(added) > 15:
        sys.exit(f"BUILD FAILED\n{out[-3000:]}")
    for name in sorted(need):
        must("npx", "--yes", "shadcn", "add", name, "--yes")
        added.append(name)

_, changed = run("git", "diff", "--name-only", "--", ".")
bad = [f for f in changed.split() if os.path.basename(f) not in ("package.json", "package-lock.json")]
if bad:
    sys.exit(f"STOPPED: existing files were changed: {bad}")
print("OK" + (f", added shadcn: {', '.join(added)}" if added else ""))
