#!/usr/bin/env python3
"""Keeps every app in .github/auto-bump-apps.json on the newest @robosouth/ui.

Runs on UBU every 2 minutes (systemd user timer shared-ui-sync.timer).
For each app not on the newest shared commit: fresh copy, bump-app.py (install,
build, add missing stock shadcn elements), commit, push to main, then wait until
Coolify reports that deploy finished. An app that fails is left on its old
version, is retried only when the shared code or that app changes, and makes
this run exit 1. Result per app: ~/.local/state/shared-ui-sync/status.json
"""
import fcntl, json, os, shutil, subprocess, sys, tempfile, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
STATE = os.path.expanduser("~/.local/state/shared-ui-sync")
ENV = "/home/kyle/client-portal/.env.local"
UI = "https://github.com/kylevidrine/robosouth-ui.git"
os.makedirs(STATE, exist_ok=True)
lock = open(f"{STATE}/lock", "w")
try:
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
except BlockingIOError:
    sys.exit(0)

def sh(*cmd, cwd=None, timeout=120):
    p = subprocess.run(cmd, cwd=cwd, text=True, stdin=subprocess.DEVNULL, timeout=timeout,
                       stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    if p.returncode:
        raise RuntimeError(f"{' '.join(cmd[:3])}: {p.stdout[-1500:]}")
    return p.stdout.strip()

def head(url):
    return sh("git", "ls-remote", url, "refs/heads/main").split()[0]

env = dict(l.rstrip("\n").split("=", 1) for l in open(ENV) if "=" in l and not l.startswith("#"))
def coolify(path):
    r = urllib.request.Request(env["COOLIFY_BASE_URL"].strip('"') + "/api/v1/" + path,
                               headers={"Authorization": "Bearer " + env["COOLIFY_API_TOKEN"].strip('"')})
    return json.load(urllib.request.urlopen(r, timeout=20))

def wait_for_deploy(repo, commit):
    uuid = next(a["uuid"] for a in coolify("applications") if a["git_repository"] == repo)
    for _ in range(90):
        d = coolify(f"deployments/applications/{uuid}?take=5")
        for x in d["deployments"] if isinstance(d, dict) else d:
            if x.get("commit") == commit:
                if x["status"] == "finished":
                    return
                if x["status"] == "failed" or x["status"].startswith("cancel"):
                    raise RuntimeError(f"pushed, but the Coolify deploy {x['status']}")
        time.sleep(10)
    raise RuntimeError("pushed, but no finished Coolify deploy after 15 minutes")

path = f"{STATE}/status.json"
status = json.load(open(path)) if os.path.exists(path) else {}
sha, failed = head(UI), []
for app in json.load(open(f"{HERE}/../auto-bump-apps.json"))["apps"]:
    name, repo = app["name"], app["repo"]
    url = f"https://github.com/{repo}.git"
    tmp = tempfile.mkdtemp(prefix="shared-ui-")
    pushed = app_head = None
    try:
        app_head = head(url)
        last = status.get(name, {})
        if last.get("shared") == sha and (last.get("result") == "ok" or last.get("app_head") == app_head):
            continue
        sh("git", "clone", "-q", "--depth", "1", url, tmp)
        pkg = os.path.join(tmp, app["pkg_dir"])
        if json.load(open(f"{pkg}/package.json"))["dependencies"]["@robosouth/ui"].endswith("#" + sha):
            pushed = app_head
        else:
            note = sh("python3", f"{HERE}/bump-app.py", pkg, sha, timeout=900).splitlines()[-1]
            sh("git", "add", "-A", cwd=tmp)
            sh("git", "commit", "-q", "-m", f"Shared UI update to {sha[:7]} ({note})", cwd=tmp)
            sh("git", "push", "-q", "origin", "HEAD:main", cwd=tmp)
            pushed = app_head = sh("git", "rev-parse", "HEAD", cwd=tmp)
        wait_for_deploy(repo, pushed)
        result = "ok"
    except Exception as e:
        result = f"failed: {e}"
        failed.append(name)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    status[name] = {"shared": sha, "app_head": app_head, "result": result, "at": time.strftime("%F %T")}
    json.dump(status, open(path, "w"), indent=1)
    print(f"{name}: {result} ({sha[:7]})", flush=True)
sys.exit(1 if failed else 0)
