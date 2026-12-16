#!/usr/bin/env python3
"""Build private repositories' Pages sites into this site, so those repositories need no Actions of their own.

    python3 -I tools/central_build.py SITE_DIR

Each site is built exactly as its own repository's deploy builds it: the run steps of the "build" job in its
.github/workflows/pages.yml on its deploy branch (claude/dev), so its tests, its branch previews
(tools/build-previews.sh: previews.json, noindex, each branch's tests, the pages lists) and its stamp all still run.
The result goes to SITE_DIR/<repository name>/, the same address its own Pages used.

Which repositories: those named in PUBLIC_SITES below, whose names are already public, plus every name in the
secret PREVIEWS_EXCLUDE that is a repository PREVIEWS_INDEX_TOKEN can read with that workflow. Names on that list
must never appear in a log of this public repository, so this script masks them and prints nothing but counts and
site numbers. Everything a build prints goes to a file on the runner, never to the log. If any site fails, this
script fails, so the deploy stops and the sites already live stay as they are.
"""
import base64
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.request

OWNER = "TonyXTYan"
DEPLOY_REF = "claude/dev"
WORKFLOW = ".github/workflows/pages.yml"
PUBLIC_SITES = ["demo_SRKit_first_person"]
NAME_RE = re.compile(r"^[A-Za-z0-9._-]{1,100}$")
IF_OK_RE = re.compile(r"""^(?:\s|'[^']*'|==|!=|\|\||&&|\(|\)|True|False)*$""")


class Fail(Exception):
    pass


def api(path, token):
    req = urllib.request.Request(f"https://api.github.com/{path}", headers={
        "Accept": "application/vnd.github+json", "User-Agent": "pages-central-build",
        **({"Authorization": f"Bearer {token}"} if token else {})})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r)
    except Exception:
        return None


def sites(token):
    terms = [t.strip() for t in re.split(r"[,\n]", os.environ.get("PREVIEWS_EXCLUDE", "")) if t.strip()]
    out = []
    for want, secret in [(n, False) for n in PUBLIC_SITES] + [(t, True) for t in terms]:
        if not NAME_RE.match(want):
            continue
        repo = api(f"repos/{OWNER}/{want}", token)
        if not repo or not repo.get("private") or not NAME_RE.match(repo.get("name", "")):
            continue
        name = repo["name"]
        if name.lower() in (s[0].lower() for s in out):
            continue
        if not api(f"repos/{OWNER}/{name}/contents/{WORKFLOW}?ref={DEPLOY_REF}", token):
            continue
        out.append((name, secret))
    return out


def sub(text, ctx):
    """Replace ${{ ... }} expressions the workflows use; anything else stops the build."""
    def one(m):
        expr = m.group(1).strip()
        if expr in ctx:
            return ctx[expr]
        if expr.startswith("secrets."):
            return ""
        raise Fail("unsupported expression")
    return re.sub(r"\$\{\{(.*?)\}\}", one, str(text))


def condition(expr, ctx):
    expr = str(expr).strip()
    if expr.startswith("${{") and expr.endswith("}}"):
        expr = expr[3:-2].strip()
    if expr in ("always()", "success()"):
        return True
    for k, v in ctx.items():
        expr = expr.replace(k, "'" + v.replace("'", "") + "'")
    if not IF_OK_RE.match(expr):
        raise Fail("unsupported if")
    return bool(eval(expr.replace("||", " or ").replace("&&", " and "), {"__builtins__": {}}, {}))


def run(cmd, cwd, env, log):
    log.write(f"\n$ {cmd if isinstance(cmd, str) else ' '.join(cmd)}\n")
    log.flush()
    p = subprocess.run(cmd, cwd=cwd, env=env, stdout=log, stderr=subprocess.STDOUT,
                       shell=isinstance(cmd, str), executable="/bin/bash" if isinstance(cmd, str) else None)
    return p.returncode


def build(name, token, work, site_dir, log):
    import yaml  # installed by the workflow step
    repo = os.path.join(work, "repo")
    url = f"https://github.com/{OWNER}/{name}"
    git_auth = []
    if token:
        b = base64.b64encode(f"x-access-token:{token}".encode()).decode()
        git_auth = ["-c", f"http.https://github.com/.extraheader=AUTHORIZATION: basic {b}"]
    if run(["git", *git_auth, "clone", "-q", "--depth", "1", "--branch", DEPLOY_REF, url, repo], work, None, log):
        raise Fail("clone")
    if git_auth:
        subprocess.run(["git", "-C", repo, "config", "--local", "http.https://github.com/.extraheader",
                        git_auth[1].split("=", 1)[1]], check=True)
    with open(os.path.join(repo, WORKFLOW), encoding="utf-8") as f:
        wf = yaml.safe_load(f)
    steps = (((wf or {}).get("jobs") or {}).get("build") or {}).get("steps") or []
    sha = subprocess.run(["git", "-C", repo, "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()
    ctx = {"github.ref": f"refs/heads/{DEPLOY_REF}", "github.ref_name": DEPLOY_REF, "github.sha": sha,
           "github.repository": f"{OWNER}/{name}", "github.token": ""}
    files = {k: os.path.join(work, k.lower()) for k in ("GITHUB_STEP_SUMMARY", "GITHUB_OUTPUT", "GITHUB_ENV",
                                                         "GITHUB_PATH")}
    for p in files.values():
        open(p, "w").close()
    # The runner's environment, minus this repository's secrets and its Actions plumbing.
    base_env = {k: v for k, v in os.environ.items()
                if not k.startswith(("PREVIEWS_", "GITHUB_", "ACTIONS_", "INPUT_", "STATE_"))
                and k not in ("GH_TOKEN", "GITHUB_TOKEN")}
    base_env.update(files, GITHUB_ACTIONS="true", CI="true", GITHUB_REF=ctx["github.ref"],
                    GITHUB_REF_NAME=DEPLOY_REF, GITHUB_SHA=sha, GITHUB_REPOSITORY=ctx["github.repository"],
                    GITHUB_WORKSPACE=repo)
    out_path = None
    for i, step in enumerate(steps, 1):
        if "if" in step and not condition(step["if"], ctx):
            continue
        uses = step.get("uses", "")
        if uses:
            action = uses.split("@")[0]
            w = step.get("with") or {}
            if action == "actions/checkout":
                sm = str(w.get("submodules", "false")).lower()
                if sm in ("true", "recursive"):
                    cmd = ["git", "submodule", "update", "-q", "--init", "--depth", "1"]
                    if sm == "recursive":
                        cmd.append("--recursive")
                    if run(cmd, repo, None, log):
                        raise Fail(f"step {i}")
            elif action == "actions/setup-node":
                v = subprocess.run(["node", "-v"], capture_output=True, text=True).stdout.strip()
                if not v.startswith(f"v{str(w.get('node-version', '')).split('.')[0]}."):
                    raise Fail(f"step {i}: node version")
            elif action == "actions/upload-pages-artifact":
                out_path = sub(w.get("path", "_site"), ctx)
            elif action in ("actions/configure-pages", "actions/setup-python", "actions/deploy-pages"):
                pass
            else:
                raise Fail(f"step {i}: unsupported action")
            continue
        if "run" not in step:
            continue
        env = dict(base_env)
        env.update({k: sub(v, ctx) for k, v in (step.get("env") or {}).items()})
        cwd = os.path.join(repo, sub(step.get("working-directory", "."), ctx))
        script = sub(step["run"], ctx)
        if run(["bash", "--noprofile", "--norc", "-eo", "pipefail", "-c", script], cwd, env, log):
            raise Fail(f"step {i}")
    if not out_path:
        raise Fail("no site")
    src = os.path.realpath(os.path.join(repo, out_path))
    if not src.startswith(repo + os.sep) or not os.path.isfile(os.path.join(src, "index.html")):
        raise Fail("no site")
    dest = os.path.join(site_dir, name)
    if os.path.exists(dest):
        raise Fail("path taken")
    shutil.copytree(src, dest, symlinks=False)
    return sum(len(f) for _, _, f in os.walk(dest))


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    site_dir = os.path.realpath(sys.argv[1])
    token = os.environ.get("PREVIEWS_INDEX_TOKEN", "")
    on_ci = os.environ.get("GITHUB_ACTIONS") == "true"
    if on_ci:
        for t in re.split(r"[,\n]", os.environ.get("PREVIEWS_EXCLUDE", "")):
            t = t.strip()
            for v in {t, t.lower(), t.upper(), t.replace("-", "_"), t.lower().replace("-", "_")}:
                if len(v) >= 4:
                    print(f"::add-mask::{v}")
    if not token and on_ci:
        sys.exit("Central sites: not built (no PREVIEWS_INDEX_TOKEN).")
    todo = sites(token)
    logs = os.environ.get("CENTRAL_LOG_DIR") or tempfile.mkdtemp(prefix="central-logs-")
    failed = 0
    for k, (name, _secret) in enumerate(todo, 1):
        work = tempfile.mkdtemp(prefix="central-")
        with open(os.path.join(logs, f"site-{k}.log"), "w", encoding="utf-8") as log:
            try:
                n = build(name, token, work, site_dir, log)
                print(f"Central site {k} of {len(todo)}: built, {n} files.")
            except Fail as e:
                failed += 1
                log.write(f"\nFAILED: {e}\n")
                print(f"Central site {k} of {len(todo)}: failed ({re.sub(r'[^a-z0-9 :]', '', str(e))}).")
            except Exception:
                failed += 1
                print(f"Central site {k} of {len(todo)}: failed (error).")
        shutil.rmtree(work, ignore_errors=True)
    print(f"Central sites: {len(todo) - failed} of {len(todo)} built.")
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
