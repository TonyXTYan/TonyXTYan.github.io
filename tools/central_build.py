#!/usr/bin/env python3
"""Build private repositories' Pages sites into this site, so those repositories need no Actions of their own.

The work is split over three jobs of the Pages workflow, so that no code from the private repositories (their
build scripts and the packages those install) ever runs in a job that holds a credential:

    python3 -I tools/central_build.py fetch SEAL_DIR              # job "fetch": the read-only token
    python3 -I tools/central_build.py unseal SEAL_DIR SRC_DIR     # job "build": the transfer key only
    python3 -I tools/central_build.py build SRC_DIR OUT_DIR       #   no secret in this step's environment
    python3 -I tools/central_build.py seal OUT_DIR SEAL_DIR       #   the transfer key again
    python3 -I tools/central_build.py assemble SEAL_DIR SITE_DIR  # job "pages": cache key and transfer key

fetch: works out which sites to build (below), and for each one that changed copies what its build reads into
plain bare git repositories: its deploy branch (claude/dev), its dev/* preview branches, and every submodule commit
those pin, one commit deep each. The token goes on git's command line only, is never saved in any git config, and
the copies keep no remote. A site in CENTRAL_EXTRA_DIR (fetched by the workflow itself, see EXTRA_SITES) goes
along too when it changed; the workflow's build job builds it. When nothing at all changed, fetch says so (the
step output build=false) and the workflow skips the build job.

build: each site is built exactly as its own repository's deploy builds it: the run steps of the "build" job in
its .github/workflows/pages.yml on claude/dev, so its tests, its branch previews (tools/build-previews.sh:
previews.json, noindex, each branch's tests, the pages lists) and its stamp all still run. Git is pointed at the
local copies for every github.com/TonyXTYan address, so the builds' own git commands (ls-remote, fetching a preview
branch, submodule update) work with no credential at all, and can't reach any other private repository.
A site on STATIC_SITES with no such workflow is copied from its default branch as it is (minus .git, .github).
A site on GALLERY_SITES is built from its default branch by the one script named there (no workflow, no other
step), and gets a previews.json listing what that script wrote.

assemble: puts the new builds and the unchanged ones (from the cache) under SITE_DIR/<repository name>/, the address
its own Pages used, and stores them for the next run.

Which sites: PUBLIC_SITES, STATIC_SITES and GALLERY_SITES below, whose names are already public, and every name in the secret
PREVIEWS_EXCLUDE that is a private repository with that workflow. Names in the secret must never appear in a log of
this public repository, so each job masks them and prints nothing but counts and site numbers. Everything a build
prints goes to a file on the runner, never to the log. If any site fails, the run fails, so the deploy stops and
the sites already live stay as they are.

Sealing: what passes between jobs (artifacts of a public repository can be downloaded by anyone while they are
kept, so the workflow deletes them at the end of the run) and what is cached is one tar file, encrypted with
AES-256 (openssl, key stretched with PBKDF2) and then signed with an HMAC. Between jobs the key is the secret
PREVIEWS_TRANSFER_KEY. The cache uses PREVIEWS_CACHE_KEY, which the build job never has, so a build can neither read
nor change the stored builds. A site whose branches all point at the same commits as at the last build (with this
script unchanged) is reused from the cache, not fetched or built.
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
import time
import urllib.request

OWNER = "TonyXTYan"
DEPLOY_REF = "claude/dev"
WORKFLOW = ".github/workflows/pages.yml"
PUBLIC_SITES = ["demo_SRKit_first_person", "demo_GRKit_first_person", "SpaceCockpit"]
STATIC_SITES = ["AIP26_DIST"]
# Sites built from their default branch by one script of theirs, which writes a static folder (its first argument), and
# where "forward" is given a second one, put there, that sends old addresses on. Both are laid out here as they will be
# on the site, because the second links to the first.
# The folder goes under the site at "path", and this script writes a previews.json listing it with "label", so the
# previews pages can list it. Its own pages are not changed.
GALLERY_SITES = {"QMKit": {"script": "tools/build_gallery.sh", "path": "demo/", "forward": "demos/",
                          "label": "Demo gallery"}}
# Sites the workflow fetches and builds itself (folder under CENTRAL_EXTRA_DIR: site name); cached the same way.
EXTRA_SITES = {"pencilmaps": "PencilMaps"}
NAME_RE = re.compile(r"^[A-Za-z0-9._-]{1,100}$")
SHA_RE = re.compile(r"^[0-9a-f]{40}$")
IF_OK_RE = re.compile(r"""^(?:\s|'[^']*'|==|!=|\|\||&&|\(|\)|True|False)*$""")
BUNDLE = "bundle.tar.enc"
CACHE_FILE, CACHE_PLAN = "sites.tar.enc", "plan.json.enc"


class Fail(Exception):
    pass


def say(text):
    print(text, flush=True)


def secret_list(var):
    return [t.strip() for t in re.split(r"[,\n]", os.environ.get(var, "")) if t.strip()]


def mask(names):
    if os.environ.get("GITHUB_ACTIONS") != "true":
        return
    for t in names:
        for v in {t, t.lower(), t.upper(), t.replace("-", "_"), t.lower().replace("-", "_")}:
            if len(v) >= 4:
                print(f"::add-mask::{v}", flush=True)


def count_files(path):
    return sum(len(f) for _, _, f in os.walk(path))


# --- sealing ---------------------------------------------------------------------------------------------------

def _mac(path, key):
    m = hmac.new(hashlib.sha256(b"central-seal-mac:" + key.encode()).digest(), digestmod=hashlib.sha256)
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            m.update(chunk)
    return m.hexdigest()


def _openssl(args, key):
    env = {"PATH": os.environ.get("PATH", "/usr/bin:/bin"), "CENTRAL_SEAL_PASS": key}
    return subprocess.run(["openssl", "enc", "-aes-256-cbc", "-pbkdf2", "-iter", "200000", *args,
                           "-pass", "env:CENTRAL_SEAL_PASS"], env=env, capture_output=True).returncode == 0


def seal_dir(src, enc, key):
    """Tar `src` (symlinks kept as links) into the encrypted, signed file `enc` (and `enc`.mac)."""
    os.makedirs(os.path.dirname(enc), exist_ok=True)
    work = tempfile.mkdtemp(prefix="central-seal-")
    tar = os.path.join(work, "x.tar")
    try:
        with tarfile.open(tar, "w") as t:
            t.add(src, ".")
        if not _openssl(["-salt", "-in", tar, "-out", enc], key):
            raise Fail("seal")
    finally:
        shutil.rmtree(work, ignore_errors=True)
    with open(enc + ".mac", "w") as f:
        f.write(_mac(enc, key))


def unseal_dir(enc, key, dest):
    """Check and open what seal_dir made, into `dest`. False if it is missing or fails its check."""
    if not (os.path.isfile(enc) and os.path.isfile(enc + ".mac")):
        return False
    with open(enc + ".mac") as f:
        if not hmac.compare_digest(f.read().strip(), _mac(enc, key)):
            return False
    work = tempfile.mkdtemp(prefix="central-unseal-")
    tar = os.path.join(work, "x.tar")
    try:
        if not _openssl(["-d", "-in", enc, "-out", tar], key):
            return False
        os.makedirs(dest, exist_ok=True)
        with tarfile.open(tar) as t:
            t.extractall(dest, filter="data")
        return True
    except Exception:
        return False
    finally:
        shutil.rmtree(work, ignore_errors=True)


def need_key(var):
    key = os.environ.get(var, "")
    if not key:
        sys.exit(f"Central sites: stopped, the secret {var} is not set.")
    return key


# --- fetch (job with the token; runs no code from the private repositories) ------------------------------------

def api(path, token):
    req = urllib.request.Request(f"https://api.github.com/{path}", headers={
        "Accept": "application/vnd.github+json", "User-Agent": "pages-central-build",
        **({"Authorization": f"Bearer {token}"} if token else {})})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r)
    except Exception:
        return None


def git_auth(token):
    if not token:
        return []
    b = base64.b64encode(f"x-access-token:{token}".encode()).decode()
    return ["-c", f"http.https://github.com/.extraheader=AUTHORIZATION: basic {b}"]


def git(args, log, check=True):
    """Run git with its messages going to the log file, from outside any checkout. Its output, or None."""
    p = subprocess.run(["git", *args], cwd=tempfile.gettempdir(), stdout=subprocess.PIPE, stderr=log, text=True)
    if p.returncode:
        if check:
            raise Fail("git")
        return None
    return p.stdout


def sites(token):
    """[(name, "build", "static" or "gallery", default branch)]."""
    wanted = ([(n, False) for n in PUBLIC_SITES] + [(t, False) for t in secret_list("PREVIEWS_EXCLUDE")]
              + [(n, True) for n in STATIC_SITES] + [(n, False) for n in GALLERY_SITES])
    out = []
    for want, static_ok in wanted:
        if not NAME_RE.match(want):
            continue
        repo = api(f"repos/{OWNER}/{want}", token)
        if not repo or not repo.get("private") or not NAME_RE.match(repo.get("name", "")):
            continue
        name, default = repo["name"], repo.get("default_branch", "")
        if name.lower() in (s[0].lower() for s in out) or not NAME_RE.match(default):
            continue
        if name in GALLERY_SITES:
            out.append((name, "gallery", default))
        elif api(f"repos/{OWNER}/{name}/contents/{WORKFLOW}?ref={DEPLOY_REF}", token):
            out.append((name, "build", default))
        elif static_ok:
            out.append((name, "static", default))
    return out


def own_hash():
    """This script and the workflow that runs it: an edit to either rebuilds every site."""
    h = hashlib.sha256()
    here = os.path.dirname(os.path.abspath(__file__))
    for p in (os.path.abspath(__file__), os.path.join(here, "..", ".github", "workflows", "pages.yml")):
        if os.path.isfile(p):
            with open(p, "rb") as f:
                h.update(f.read())
    return h


def fingerprint(name, token, log):
    """Every branch head of the repository, plus own_hash(), or None if they can't be read."""
    out = git([*git_auth(token), "ls-remote", "--heads", f"https://github.com/{OWNER}/{name}"], log, check=False)
    if not out or not out.strip():
        return None
    h = own_hash()
    h.update("\n".join(sorted(out.split("\n"))).encode())
    return h.hexdigest()


def local_repo(repos, name):
    """A bare repository standing in for github.com/OWNER/name: no remote, no credential."""
    path = os.path.join(repos, f"{name}.git")
    if not os.path.isdir(path):
        subprocess.run(["git", "init", "-q", "--bare", path], check=True)
        for k in ("uploadpack.allowAnySHA1InWant", "uploadpack.allowReachableSHA1InWant"):
            subprocess.run(["git", "-C", path, "config", k, "true"], check=True)
        os.symlink(f"{name}.git", os.path.join(repos, name))
    return path


def owner_repo(url, base):
    """The repository name if `url` (maybe relative to `base`) is one of OWNER's on github.com, else None."""
    url = url.strip()
    if url.startswith("../"):
        b = base.rstrip("/")
        while url.startswith("../"):
            b, url = b.rsplit("/", 1)[0], url[3:]
        url = b + "/" + url
    m = re.match(rf"^(?:https://github\.com/|git@github\.com:|ssh://git@github\.com/){OWNER}/([A-Za-z0-9._-]+?)"
                 r"(?:\.git)?/?$", url)
    return m.group(1) if m and NAME_RE.match(m.group(1)) else None


def pinned_submodules(repo, commit, log):
    """[(url, sha)] of the submodules that `commit` in the bare repository `repo` pins."""
    text = git(["-C", repo, "show", f"{commit}:.gitmodules"], log, check=False)
    if not text:
        return []
    fd, tmp = tempfile.mkstemp()
    with os.fdopen(fd, "w") as f:
        f.write(text)
    conf = git(["config", "-f", tmp, "--get-regexp", r"^submodule\..*\.(path|url)$"], log, check=False) or ""
    os.remove(tmp)
    subs = {}
    for line in conf.splitlines():
        k, _, v = line.partition(" ")
        name, _, field = k[len("submodule."):].rpartition(".")
        subs.setdefault(name, {})[field] = v
    out = []
    for s in subs.values():
        if "path" not in s or "url" not in s:
            continue
        parts = (git(["-C", repo, "ls-tree", commit, "--", s["path"]], log, check=False) or "").split()
        if len(parts) >= 3 and parts[0] == "160000" and SHA_RE.match(parts[2]):
            out.append((s["url"], parts[2]))
    return out


def fetch_site(name, kind, default, token, repos, log):
    """Copy into `repos` what the site's build reads: its branches one commit deep, and the submodule commits."""
    url = f"https://github.com/{OWNER}/{name}"
    repo = local_repo(repos, name)
    if kind == "build":
        specs, head = [f"+refs/heads/{DEPLOY_REF}:refs/heads/{DEPLOY_REF}", "+refs/heads/dev/*:refs/heads/dev/*"], DEPLOY_REF
    else:
        specs, head = [f"+refs/heads/{default}:refs/heads/{default}"], default
    git(["-C", repo, *git_auth(token), "fetch", "-q", "--no-tags", "--depth", "1", url, *specs], log)
    git(["-C", repo, "symbolic-ref", "HEAD", f"refs/heads/{head}"], log)
    if kind != "build":
        return
    tips = (git(["-C", repo, "for-each-ref", "--format=%(objectname)", "refs/heads/"], log) or "").split()
    todo, seen = [(repo, url, t) for t in tips], set()
    while todo:
        here, here_url, commit = todo.pop()
        for sub_url, sha in pinned_submodules(here, commit, log):
            sub_name = owner_repo(sub_url, here_url)
            if not sub_name or (sub_name, sha) in seen:
                continue  # one outside OWNER's repositories is public: the build fetches it itself
            seen.add((sub_name, sha))
            sub_repo = local_repo(repos, sub_name)
            sub_full = f"https://github.com/{OWNER}/{sub_name}"
            git(["-C", sub_repo, *git_auth(token), "fetch", "-q", "--no-tags", "--depth", "1", sub_full, sha], log)
            git(["-C", sub_repo, "update-ref", f"refs/heads/pinned/{sha}", sha], log)
            if git(["-C", sub_repo, "rev-parse", "-q", "--verify", "HEAD"], log, check=False) is None:
                git(["-C", sub_repo, "symbolic-ref", "HEAD", f"refs/heads/pinned/{sha}"], log)
            todo.append((sub_repo, sub_full, sha))


def cmd_fetch(seal_to):
    token = os.environ.get("PREVIEWS_INDEX_TOKEN", "")
    mask(secret_list("PREVIEWS_EXCLUDE"))
    if not token and os.environ.get("GITHUB_ACTIONS") == "true":
        sys.exit("Central sites: stopped, no PREVIEWS_INDEX_TOKEN.")
    transfer = need_key("PREVIEWS_TRANSFER_KEY")
    cache_key, cache_dir = os.environ.get("PREVIEWS_CACHE_KEY", ""), os.environ.get("CENTRAL_CACHE_DIR", "")
    stored = {}
    if cache_key and cache_dir:
        work = tempfile.mkdtemp(prefix="central-plan-")
        if unseal_dir(os.path.join(cache_dir, CACHE_PLAN), cache_key, work):
            with open(os.path.join(work, "plan.json")) as f:
                stored = {s["name"]: s["fp"] for s in json.load(f).get("sites", []) if s.get("fp")}
            say(f"Central cache: {len(stored)} stored sites.")
        else:
            say("Central cache: none usable, so every site is built.")
        shutil.rmtree(work, ignore_errors=True)
    else:
        say("Central cache: off.")
    src = tempfile.mkdtemp(prefix="central-src-")
    repos = os.path.join(src, "repos")
    os.makedirs(repos)
    logs = os.environ.get("CENTRAL_LOG_DIR") or tempfile.mkdtemp(prefix="central-logs-")
    todo = sites(token)
    plan, failed = [], 0
    for k, (name, kind, default) in enumerate(todo, 1):
        with open(os.path.join(logs, f"fetch-{k}.log"), "w", encoding="utf-8") as log:
            fp = fingerprint(name, token, log) if cache_key else None
            reuse = bool(fp and stored.get(name) == fp)
            try:
                if not reuse:
                    fetch_site(name, kind, default, token, repos, log)
                plan.append({"name": name, "kind": kind, "default": default, "fp": fp, "reuse": reuse})
                say(f"Central site {k} of {len(todo)}: " + ("unchanged, its last build will be reused." if reuse
                                                             else "fetched."))
            except Exception:
                failed += 1
                say(f"Central site {k} of {len(todo)}: fetch failed.")
    if failed:
        sys.exit(f"Central sites: {failed} of {len(todo)} could not be fetched.")
    extra = os.environ.get("CENTRAL_EXTRA_DIR", "")
    for folder, name in EXTRA_SITES.items():
        path = os.path.join(extra, folder) if extra else ""
        if not os.path.isdir(path):
            continue
        head = subprocess.run(["git", "-C", path, "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()
        fp = None
        if cache_key and SHA_RE.match(head):
            h = own_hash()
            h.update(f"extra:{folder}:{head}".encode())
            fp = h.hexdigest()
        reuse = bool(fp and stored.get(name) == fp)
        if not reuse:
            shutil.copytree(path, os.path.join(src, "extra", folder), symlinks=True,
                            ignore=shutil.ignore_patterns(".git"))
        plan.append({"name": name, "kind": "extra", "folder": folder, "default": "", "fp": fp, "reuse": reuse})
        say(f"{name}: " + ("unchanged, its last build will be reused." if reuse else "fetched."))
    with open(os.path.join(src, "plan.json"), "w") as f:
        json.dump({"sites": plan}, f)
    # Nothing handed on may carry a credential.
    for root, _, files in os.walk(src):
        for fn in files:
            p = os.path.join(root, fn)
            if not os.path.islink(p) and (fn == "config" or fn.endswith(".gitconfig")):
                with open(p, errors="replace") as f:
                    if re.search(r"extraheader|x-access-token|authorization", f.read(), re.I):
                        sys.exit("Central sites: stopped, a credential was found in the fetched copies.")
    seal_dir(src, os.path.join(seal_to, BUNDLE), transfer)
    shutil.rmtree(src, ignore_errors=True)
    to_build = sum(not s["reuse"] for s in plan)
    say(f"Central sites: {len(plan)} planned, {to_build} to build.")
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as f:
            f.write(f"build={'true' if to_build else 'false'}\n")


# --- build (job with no token; the builds' environment holds no secret) ----------------------------------------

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


def build_env(repos):
    """The runner's environment minus anything secret or Actions-internal, with git pointed at the local copies."""
    env = {k: v for k, v in os.environ.items()
           if not k.startswith(("PREVIEWS_", "GITHUB_", "ACTIONS_", "INPUT_", "STATE_", "GIT_CONFIG", "CENTRAL_"))
           and k not in ("GH_TOKEN", "GITHUB_TOKEN")}
    local = "file://" + os.path.realpath(repos) + "/"
    pairs = [(f"url.{local}.insteadOf", f"https://github.com/{OWNER}/"),
             (f"url.{local}.insteadOf", f"git@github.com:{OWNER}/"),
             (f"url.{local}.insteadOf", f"ssh://git@github.com/{OWNER}/"),
             ("protocol.file.allow", "always")]
    env["GIT_CONFIG_COUNT"] = str(len(pairs))
    for i, (k, v) in enumerate(pairs):
        env[f"GIT_CONFIG_KEY_{i}"], env[f"GIT_CONFIG_VALUE_{i}"] = k, v
    env["GIT_TERMINAL_PROMPT"] = "0"
    return env


INSTALL_WORDS = re.compile(r"\b(npm (ci|install|i)|pnpm install|yarn( install)?|pip3? install|apt(-get)? install|gem install|bundle install)\b")


def timed(times, label, t0):
    times[label] = times.get(label, 0) + time.monotonic() - t0


def build(name, repos, work, out_dir, log, times):
    import yaml  # installed by the workflow step
    env0 = build_env(repos)
    repo = os.path.join(work, "repo")
    url = f"https://github.com/{OWNER}/{name}"
    t0 = time.monotonic()
    if run(["git", "clone", "-q", "--depth", "1", "--branch", DEPLOY_REF, url, repo], work, env0, log):
        raise Fail("clone")
    timed(times, "clone", t0)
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
    base_env = dict(env0)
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
                    t0 = time.monotonic()
                    if run(cmd, repo, base_env, log):
                        raise Fail(f"step {i}")
                    timed(times, "submodules", t0)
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
        t0 = time.monotonic()
        if run(["bash", "--noprofile", "--norc", "-eo", "pipefail", "-c", script], cwd, env, log):
            raise Fail(f"step {i}")
        timed(times, "install" if INSTALL_WORDS.search(script) else "other steps", t0)
    if not out_path:
        raise Fail("no site")
    src = os.path.realpath(os.path.join(repo, out_path))
    if not src.startswith(repo + os.sep) or not os.path.isfile(os.path.join(src, "index.html")):
        raise Fail("no site")
    return copy_out(src, out_dir, name)


def copy_static(name, default, repos, work, out_dir, log):
    """The default branch as it is, for a site that "Deploy from a branch" served with no build."""
    repo = os.path.join(work, "repo")
    if run(["git", "clone", "-q", "--depth", "1", "--branch", default, f"https://github.com/{OWNER}/{name}", repo],
           work, build_env(repos), log):
        raise Fail("clone")
    if not os.path.isfile(os.path.join(repo, "index.html")):
        raise Fail("no site")
    return copy_out(repo, out_dir, name)


def build_gallery(name, default, repos, work, out_dir, log, times):
    """GALLERY_SITES: run the repository's own gallery script on its default branch, then add a previews.json."""
    g = GALLERY_SITES[name]
    repo, folder = os.path.join(work, "repo"), os.path.join(work, "gallery", g["path"])
    t0 = time.monotonic()
    if run(["git", "clone", "-q", "--depth", "1", "--branch", default, f"https://github.com/{OWNER}/{name}", repo],
           work, build_env(repos), log):
        raise Fail("clone")
    timed(times, "clone", t0)
    script = os.path.realpath(os.path.join(repo, g["script"]))
    if not script.startswith(repo + os.sep) or not os.path.isfile(script):
        raise Fail("no script")
    t0 = time.monotonic()
    env = dict(build_env(repos), CI="true")
    old = [os.path.join(work, "gallery", g["forward"])] if g.get("forward") else []
    if run(["bash", "--noprofile", "--norc", script, folder, *old], repo, env, log):
        raise Fail("script")
    timed(times, "other steps", t0)
    if not os.path.isfile(os.path.join(folder, "index.html")):
        raise Fail("no site")
    sha = (subprocess.run(["git", "-C", repo, "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip())
    site = os.path.join(work, "site")
    shutil.copytree(folder, os.path.join(site, g["path"]), symlinks=False)
    if old:
        if not os.path.isfile(os.path.join(old[0], "index.html")):
            raise Fail("no site")
        shutil.copytree(old[0], os.path.join(site, g["forward"]), symlinks=False)
    with open(os.path.join(site, "index.html"), "w", encoding="utf-8") as f:
        f.write(f'<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex">'
                f'<meta http-equiv="refresh" content="0;url={g["path"]}"><title>{name}</title>'
                f'<a href="{g["path"]}">{g["label"]}</a>\n')
    with open(os.path.join(site, "previews.json"), "w", encoding="utf-8") as f:
        json.dump({"schema": 1, "site": name, "visibility": "public", "previews": [
            {"path": g["path"], "label": g["label"], "branch": default, "sha": sha[:7]}]}, f, indent=2)
        f.write("\n")
    return copy_out(site, out_dir, name)


def copy_out(src, out_dir, name):
    dest = os.path.join(out_dir, "sites", name)
    if os.path.exists(dest):
        raise Fail("path taken")
    shutil.copytree(src, dest, symlinks=False, ignore=shutil.ignore_patterns(".git", ".github"))
    return count_files(dest)


def cmd_build(src, out_dir):
    if any(k.startswith("PREVIEWS_") for k in os.environ):
        sys.exit("Central sites: stopped, the build step must not be given a secret.")
    with open(os.path.join(src, "plan.json")) as f:
        plan = json.load(f)["sites"]
    mask(s["name"] for s in plan if s["kind"] != "extra")
    repos = os.path.join(src, "repos")
    os.makedirs(os.path.join(out_dir, "sites"), exist_ok=True)
    logs = os.environ.get("CENTRAL_LOG_DIR") or tempfile.mkdtemp(prefix="central-logs-")
    failed = built = 0
    for k, s in enumerate(plan, 1):
        if s["reuse"] or s["kind"] == "extra":
            continue
        work = tempfile.mkdtemp(prefix="central-")
        t0, times = time.monotonic(), {}
        with open(os.path.join(logs, f"site-{k}.log"), "w", encoding="utf-8") as log:
            try:
                if s["kind"] == "build":
                    n = build(s["name"], repos, work, out_dir, log, times)
                elif s["kind"] == "gallery":
                    n = build_gallery(s["name"], s["default"], repos, work, out_dir, log, times)
                else:
                    n = copy_static(s["name"], s["default"], repos, work, out_dir, log)
                built += 1
                parts = ", ".join(f"{label} {v:.0f} s" for label, v in times.items())
                say(f"Central site {k} of {len(plan)}: built, {n} files, {time.monotonic() - t0:.0f} s"
                    + (f" ({parts})." if parts else "."))
            except Fail as e:
                failed += 1
                log.write(f"\nFAILED: {e}\n")
                say(f"Central site {k} of {len(plan)}: failed ({re.sub(r'[^a-z0-9 :]', '', str(e))}).")
            except Exception:
                failed += 1
                say(f"Central site {k} of {len(plan)}: failed (error).")
        shutil.rmtree(work, ignore_errors=True)
    shutil.copy(os.path.join(src, "plan.json"), os.path.join(out_dir, "plan.json"))
    say(f"Central sites: {built} built, {failed} failed, {sum(s['reuse'] for s in plan)} to reuse"
        f" (the workflow builds {sum(s['kind'] == 'extra' and not s['reuse'] for s in plan)} more itself).")
    if failed:
        sys.exit(1)


def cmd_unseal(seal_from, dest):
    if not unseal_dir(os.path.join(seal_from, BUNDLE), need_key("PREVIEWS_TRANSFER_KEY"), dest):
        sys.exit("Central sites: stopped, the handed-over files failed their check.")
    with open(os.path.join(dest, "plan.json")) as f:
        mask(s["name"] for s in json.load(f)["sites"] if s["kind"] != "extra")


def cmd_seal(src, seal_to):
    seal_dir(src, os.path.join(seal_to, BUNDLE), need_key("PREVIEWS_TRANSFER_KEY"))


# --- assemble (job with the cache key; runs no code from the private repositories) -----------------------------

def cmd_assemble(seal_from, site_dir):
    mask(secret_list("PREVIEWS_EXCLUDE"))
    new = tempfile.mkdtemp(prefix="central-new-")
    if not unseal_dir(os.path.join(seal_from, BUNDLE), need_key("PREVIEWS_TRANSFER_KEY"), new):
        sys.exit("Central sites: stopped, the built sites failed their check.")
    with open(os.path.join(new, "plan.json")) as f:
        plan = json.load(f)["sites"]
    mask(s["name"] for s in plan if s["kind"] != "extra")
    cache_key, cache_dir = os.environ.get("PREVIEWS_CACHE_KEY", ""), os.environ.get("CENTRAL_CACHE_DIR", "")
    stored = tempfile.mkdtemp(prefix="central-stored-")
    if any(s["reuse"] for s in plan):
        if not (cache_key and cache_dir and unseal_dir(os.path.join(cache_dir, CACHE_FILE), cache_key, stored)):
            sys.exit("Central sites: stopped, the stored builds the plan reuses can't be read.")
    for k, s in enumerate(plan, 1):
        if s["reuse"]:
            src = os.path.join(stored, "sites", s["name"])
        else:
            src = os.path.join(new, "extra" if s["kind"] == "extra" else "sites", s["name"])
        dest = os.path.join(site_dir, s["name"])
        if not os.path.isfile(os.path.join(src, "index.html")):
            sys.exit(f"Central site {k} of {len(plan)}: missing.")
        if os.path.exists(dest):
            sys.exit(f"Central site {k} of {len(plan)}: path taken.")
        shutil.copytree(src, dest, symlinks=False)
        say(f"Central site {k} of {len(plan)}: {'reused' if s['reuse'] else 'new'}, {count_files(dest)} files.")
    say(f"Central sites: {len(plan)} of {len(plan)} in place ({sum(s['reuse'] for s in plan)} reused).")
    keep = [s for s in plan if s.get("fp")]
    if cache_key and cache_dir:
        for f in os.listdir(cache_dir) if os.path.isdir(cache_dir) else []:
            os.remove(os.path.join(cache_dir, f))
        if keep and not all(s["reuse"] for s in plan):
            work = tempfile.mkdtemp(prefix="central-store-")
            for s in keep:
                shutil.copytree(os.path.join(site_dir, s["name"]), os.path.join(work, "sites", s["name"]))
            seal_dir(work, os.path.join(cache_dir, CACHE_FILE), cache_key)
            shutil.rmtree(os.path.join(work, "sites"))
            with open(os.path.join(work, "plan.json"), "w") as f:
                json.dump({"sites": [{"name": s["name"], "fp": s["fp"]} for s in keep]}, f)
            seal_dir(work, os.path.join(cache_dir, CACHE_PLAN), cache_key)
            shutil.rmtree(work, ignore_errors=True)
            say(f"Central cache: saved, {len(keep)} sites.")
        else:
            say("Central cache: nothing changed, so nothing new stored.")
    shutil.rmtree(new, ignore_errors=True)
    shutil.rmtree(stored, ignore_errors=True)


def main():
    cmds = {"fetch": (cmd_fetch, 1), "unseal": (cmd_unseal, 2), "build": (cmd_build, 2), "seal": (cmd_seal, 2),
            "assemble": (cmd_assemble, 2)}
    if len(sys.argv) < 2 or sys.argv[1] not in cmds or len(sys.argv) != 2 + cmds[sys.argv[1]][1]:
        sys.exit(__doc__)
    fn, _ = cmds[sys.argv[1]]
    fn(*[os.path.realpath(a) for a in sys.argv[2:]])


if __name__ == "__main__":
    main()
