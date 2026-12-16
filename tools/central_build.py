#!/usr/bin/env python3
"""Build private repositories' Pages sites into this site, so those repositories need no Actions of their own.

    python3 -I tools/central_build.py SITE_DIR

Each site is built exactly as its own repository's deploy builds it: the run steps of the "build" job in its
.github/workflows/pages.yml on its deploy branch (claude/dev), so its tests, its branch previews
(tools/build-previews.sh: previews.json, noindex, each branch's tests, the pages lists) and its stamp all still run.
The result goes to SITE_DIR/<repository name>/, the same address its own Pages used.

Which repositories: those named in PUBLIC_SITES and STATIC_SITES below, whose names are already public, and
every name in the secret PREVIEWS_EXCLUDE that is a repository PREVIEWS_INDEX_TOKEN can read with that workflow.
A repository on STATIC_SITES without that workflow is a plain static site: its default branch is copied as it is
(minus .git and .github), as "Deploy from a branch" served it. Names in the secret must never appear in a log of
this public repository, so this script masks them and prints nothing but counts and site numbers. Everything a build prints goes to a file on the runner, never to the log. If any site fails, this
script fails, so the deploy stops and the sites already live stay as they are.

Cache: with CENTRAL_CACHE_DIR and the secret PREVIEWS_CACHE_KEY set, a site whose branches all point at the same
commits as at the last build (and with this script unchanged) is copied from that build instead of built again.
The stored builds are one tar file, encrypted with AES-256 (openssl, key stretched with PBKDF2) and then signed
with an HMAC, both from PREVIEWS_CACHE_KEY, so a run without the secret (a pull request from a fork, say) can
neither read the private sites nor slip in a changed copy. The cache's file names and its log lines hold no names.
"""
import base64
import hashlib
import hmac
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import urllib.request

OWNER = "TonyXTYan"
DEPLOY_REF = "claude/dev"
WORKFLOW = ".github/workflows/pages.yml"
PUBLIC_SITES = ["demo_SRKit_first_person"]
STATIC_SITES = ["AIP26_DIST"]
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


def secret_list(var):
    return [t.strip() for t in re.split(r"[,\n]", os.environ.get(var, "")) if t.strip()]


def sites(token):
    """[(name, branch to build or None for a static copy of the default branch)]."""
    wanted = ([(n, False) for n in PUBLIC_SITES] + [(t, False) for t in secret_list("PREVIEWS_EXCLUDE")]
              + [(n, True) for n in STATIC_SITES])
    out = []
    for want, static_ok in wanted:
        if not NAME_RE.match(want):
            continue
        repo = api(f"repos/{OWNER}/{want}", token)
        if not repo or not repo.get("private") or not NAME_RE.match(repo.get("name", "")):
            continue
        name = repo["name"]
        if name.lower() in (s[0].lower() for s in out):
            continue
        if api(f"repos/{OWNER}/{name}/contents/{WORKFLOW}?ref={DEPLOY_REF}", token):
            out.append((name, DEPLOY_REF))
        elif static_ok and NAME_RE.match(repo.get("default_branch", "")):
            out.append((name, None))
    return out


def copy_static(name, token, work, site_dir, log):
    """The default branch as it is, for a site that "Deploy from a branch" served with no build."""
    repo = os.path.join(work, "repo")
    git_auth = []
    if token:
        b = base64.b64encode(f"x-access-token:{token}".encode()).decode()
        git_auth = ["-c", f"http.https://github.com/.extraheader=AUTHORIZATION: basic {b}"]
    if run(["git", *git_auth, "clone", "-q", "--depth", "1", f"https://github.com/{OWNER}/{name}", repo], work, None, log):
        raise Fail("clone")
    if not os.path.isfile(os.path.join(repo, "index.html")):
        raise Fail("no site")
    dest = os.path.join(site_dir, name)
    if os.path.exists(dest):
        raise Fail("path taken")
    shutil.copytree(repo, dest, symlinks=False, ignore=shutil.ignore_patterns(".git", ".github"))
    return sum(len(f) for _, _, f in os.walk(dest))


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


# --- cache -----------------------------------------------------------------------------------------------------

CACHE_FILE, MAC_FILE = "sites.tar.enc", "sites.tar.mac"


def fingerprint(name, token):
    """Every branch head of the repository, plus this script, or None if they can't be read. Run outside this
    repository's checkout, whose own stored login would clash with the token."""
    git_auth = []
    if token:
        b = base64.b64encode(f"x-access-token:{token}".encode()).decode()
        git_auth = ["-c", f"http.https://github.com/.extraheader=AUTHORIZATION: basic {b}"]
    try:
        out = subprocess.run(["git", *git_auth, "ls-remote", "--heads", f"https://github.com/{OWNER}/{name}"],
                             capture_output=True, text=True, timeout=60, cwd=tempfile.gettempdir())
    except Exception:
        return None
    if out.returncode or not out.stdout.strip():
        return None
    h = hashlib.sha256()
    with open(os.path.abspath(__file__), "rb") as f:
        h.update(f.read())
    h.update("\n".join(sorted(out.stdout.split("\n"))).encode())
    return h.hexdigest()


def _mac_key(key):
    return hashlib.sha256(b"central-cache-mac:" + key.encode()).digest()


def _file_mac(path, key):
    m = hmac.new(_mac_key(key), digestmod=hashlib.sha256)
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            m.update(chunk)
    return m.hexdigest()


def _openssl(args, key):
    env = {"PATH": os.environ.get("PATH", "/usr/bin:/bin"), "CENTRAL_CACHE_PASS": key}
    return subprocess.run(["openssl", "enc", "-aes-256-cbc", "-pbkdf2", "-iter", "200000", *args,
                           "-pass", "env:CENTRAL_CACHE_PASS"], env=env, capture_output=True).returncode == 0


def load_cache(cache_dir, key, into):
    """{name: fingerprint} of the stored builds, unpacked under `into`; {} if there are none or they don't check out."""
    enc, mac = os.path.join(cache_dir, CACHE_FILE), os.path.join(cache_dir, MAC_FILE)
    if not (os.path.isfile(enc) and os.path.isfile(mac)):
        print("Central cache: none stored.")
        return {}
    with open(mac) as f:
        if not hmac.compare_digest(f.read().strip(), _file_mac(enc, key)):
            print("Central cache: failed its check, so every site is built.")
            return {}
    tar = os.path.join(into, "sites.tar")
    if not _openssl(["-d", "-in", enc, "-out", tar], key):
        print("Central cache: unreadable, so every site is built.")
        return {}
    try:
        with tarfile.open(tar) as t:
            t.extractall(into, filter="data")
        os.remove(tar)
        with open(os.path.join(into, "manifest.json")) as f:
            manifest = json.load(f)
    except Exception:
        print("Central cache: unreadable, so every site is built.")
        return {}
    print(f"Central cache: {len(manifest)} stored sites.")
    return {n: fp for n, fp in manifest.items() if NAME_RE.match(n) and os.path.isdir(os.path.join(into, "sites", n))}


def save_cache(cache_dir, key, site_dir, done):
    """Store this run's builds (done = {name: fingerprint}) for the next run."""
    os.makedirs(cache_dir, exist_ok=True)
    work = tempfile.mkdtemp(prefix="central-cache-")
    tar = os.path.join(work, "sites.tar")
    with open(os.path.join(work, "manifest.json"), "w") as f:
        json.dump(done, f)
    with tarfile.open(tar, "w") as t:
        t.add(os.path.join(work, "manifest.json"), "manifest.json")
        for name in done:
            t.add(os.path.join(site_dir, name), f"sites/{name}")
    enc = os.path.join(cache_dir, CACHE_FILE)
    ok = _openssl(["-salt", "-in", tar, "-out", enc], key)
    shutil.rmtree(work, ignore_errors=True)
    if not ok:
        print("Central cache: not saved.")
        return
    with open(os.path.join(cache_dir, MAC_FILE), "w") as f:
        f.write(_file_mac(enc, key))
    print(f"Central cache: saved, {len(done)} sites.")


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    site_dir = os.path.realpath(sys.argv[1])
    token = os.environ.get("PREVIEWS_INDEX_TOKEN", "")
    on_ci = os.environ.get("GITHUB_ACTIONS") == "true"
    if on_ci:
        for t in secret_list("PREVIEWS_EXCLUDE"):
            for v in {t, t.lower(), t.upper(), t.replace("-", "_"), t.lower().replace("-", "_")}:
                if len(v) >= 4:
                    print(f"::add-mask::{v}")
    if not token and on_ci:
        sys.exit("Central sites: not built (no PREVIEWS_INDEX_TOKEN).")
    todo = sites(token)
    logs = os.environ.get("CENTRAL_LOG_DIR") or tempfile.mkdtemp(prefix="central-logs-")
    key = os.environ.get("PREVIEWS_CACHE_KEY", "")
    cache_dir = os.path.realpath(os.environ["CENTRAL_CACHE_DIR"]) if os.environ.get("CENTRAL_CACHE_DIR") else ""
    caching = bool(key and cache_dir)
    stored_dir = tempfile.mkdtemp(prefix="central-stored-")
    stored = load_cache(cache_dir, key, stored_dir) if caching else {}
    if not caching:
        print("Central cache: off.")
    failed, reused, done = 0, 0, {}
    for k, (name, ref) in enumerate(todo, 1):
        fp = fingerprint(name, token) if caching else None
        if fp and stored.get(name) == fp and not os.path.exists(os.path.join(site_dir, name)):
            dest = os.path.join(site_dir, name)
            shutil.copytree(os.path.join(stored_dir, "sites", name), dest, symlinks=False)
            n = sum(len(f) for _, _, f in os.walk(dest))
            reused += 1
            done[name] = fp
            print(f"Central site {k} of {len(todo)}: unchanged, reused the last build, {n} files.")
            continue
        work = tempfile.mkdtemp(prefix="central-")
        with open(os.path.join(logs, f"site-{k}.log"), "w", encoding="utf-8") as log:
            try:
                n = build(name, token, work, site_dir, log) if ref else copy_static(name, token, work, site_dir, log)
                print(f"Central site {k} of {len(todo)}: built, {n} files.")
                if fp:
                    done[name] = fp
            except Fail as e:
                failed += 1
                log.write(f"\nFAILED: {e}\n")
                print(f"Central site {k} of {len(todo)}: failed ({re.sub(r'[^a-z0-9 :]', '', str(e))}).")
            except Exception:
                failed += 1
                print(f"Central site {k} of {len(todo)}: failed (error).")
        shutil.rmtree(work, ignore_errors=True)
    shutil.rmtree(stored_dir, ignore_errors=True)
    print(f"Central sites: {len(todo) - failed} of {len(todo)} ready ({reused} reused).")
    if caching and not failed:
        if reused == len(todo) and set(done) == set(stored):
            # Nothing new: drop the restored copy so the workflow doesn't store the same builds again.
            for f in (CACHE_FILE, MAC_FILE):
                if os.path.exists(os.path.join(cache_dir, f)):
                    os.remove(os.path.join(cache_dir, f))
            print("Central cache: nothing changed, so nothing new stored.")
        else:
            save_cache(cache_dir, key, site_dir, done)
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
