#!/usr/bin/env python3
"""Build the previews index (/previews/, written at deploy time): every preview build on the account's Pages sites.

Finds the account's repositories that have a GitHub Pages site. For a public repository it lists the branches
named claude/dev, claude/dev/<name> or dev/<name> and checks whether each one's build is published at the
site's path for it (the branch name with "/" turned into "-", so dev/new-ui is /<repo>/dev-new-ui/); every one
that loads is listed. A site's opt-in previews.json (docs/previews-manifest.md) can add more previews or give
them labels. A manifest with discovery="manifest" lists the canonical entries itself. This keeps redirects for
old branch bookmarks from becoming extra previews. Public listings always require public visibility.

Anything marked "private" in a manifest (the whole site, or one entry) is dropped as soon as it is read.
Everything else is listed, private repositories included, but only with an exclude list: the repository
secret PREVIEWS_EXCLUDE (comma or newline separated, kept as a secret so its terms are never written in this
public repository and are masked in logs). A repository whose name contains a term is skipped whole, and so is
any preview whose branch, path, label or page mentions one. Without that secret the build fails closed: no
private repository is listed at all. The log gives counts and the names of sites that list previews, nothing else.

Sites that this deploy builds itself (tools/central_build.py) are read from the site folder (--site-dir, or the
--hidden folder), since they aren't live yet when the page is written.

Usage (the Pages workflow runs the first form):
    python3 -I tools/previews_index.py --out _site/previews/index.html --site-dir _site
    python3 -I tools/previews_index.py --out /tmp/x.html --origin http://127.0.0.1:8000 --repos-file repos.json

Environment: GITHUB_REPOSITORY_OWNER (the account; required unless --owner), GITHUB_TOKEN (raises the API rate
limit), PREVIEWS_INDEX_TOKEN (optional; lets the build see private repositories and their branches),
PREVIEWS_EXCLUDE (the exclude list, matched without regard to case). Only Python's standard library is used.
"""
import argparse
import html
import json
import os
from pathlib import Path
import re
import sys
import tempfile
import urllib.error
import urllib.request

UA = "previews-index"
MAX_MANIFEST = 1_000_000
PATH_RE = re.compile(r"^(?!/)(?!.*\.\.)(?!.*[?#:])[A-Za-z0-9._~/-]+/$")
SHA_RE = re.compile(r"^[0-9a-f]{4,40}$")
BRANCH_RE = re.compile(r"^(?:claude/dev|claude/dev/[A-Za-z0-9._-]+|dev/[A-Za-z0-9._-]+)$")
MAX_PAGE = 3_000_000


def preview_branches(api, owner, repo, token):
    """Branch names that may have a preview build. [] if the API can't be read."""
    out, page = [], 1
    while page <= 20:
        status, body = request(f"{api}/repos/{owner}/{repo}/branches?per_page=100&page={page}",
                               token=token)
        if status != 200 or body is None:
            return out
        try:
            batch = json.loads(body)
        except ValueError:
            return out
        out += [b["name"] for b in batch if isinstance(b, dict) and isinstance(b.get("name"), str)
                and BRANCH_RE.match(b["name"])]
        if len(batch) < 100:
            return out
        page += 1
    return out


def excluded(terms, *texts):
    low = " ".join(t for t in texts if t).lower()
    return any(t in low for t in terms)


def request(url, method="GET", token=None, limit=MAX_MANIFEST):
    """Returns (status, body bytes or None). Never raises for HTTP or network errors."""
    headers = {"User-Agent": UA}
    if token:
        headers["Authorization"] = "Bearer " + token
        headers["Accept"] = "application/vnd.github+json"
    req = urllib.request.Request(url, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, (r.read(limit + 1) if method == "GET" else None)
    except urllib.error.HTTPError as e:
        return e.code, None
    except Exception:
        return 0, None


def local_site(site_dir, name, user_site):
    """SITE_DIR/<name>/ when this deploy built that site itself (tools/central_build.py), else None."""
    if not site_dir or name.lower() == user_site:
        return None
    d = os.path.join(site_dir, name)
    return d if os.path.isfile(os.path.join(d, "index.html")) else None


def site_request(local, url):
    """request(), except that pages under url are read from the folder local when this deploy built the site."""
    def get(u, method="GET", token=None, limit=MAX_MANIFEST):
        if not local or not u.startswith(url):
            return request(u, method, token, limit)
        rel = u[len(url):]
        root = os.path.realpath(local)
        f = os.path.realpath(os.path.join(root, rel, "index.html" if rel.endswith("/") or not rel else ""))
        if not f.startswith(root + os.sep) or not os.path.isfile(f):
            return 404, None
        if method == "HEAD":
            return 200, None
        with open(f, "rb") as fh:
            return 200, fh.read(limit + 1)
    return get


def list_repos(owner, token, private_token, repos_file):
    """[(name, has_pages, private)] for the owner's repositories."""
    if repos_file:
        with open(repos_file, encoding="utf-8") as f:
            return [(r["name"], bool(r.get("has_pages")), bool(r.get("private"))) for r in json.load(f)]
    def fetch(base, tok):
        out, page = [], 1
        while True:
            status, body = request(f"{base}&per_page=100&page={page}", token=tok)
            if status != 200 or body is None:
                sys.exit(f"Listing repositories failed (HTTP {status}).")
            batch = json.loads(body)
            out += [(r["name"], bool(r.get("has_pages")), bool(r.get("private"))) for r in batch
                    if r.get("owner", {}).get("login", owner).lower() == owner.lower()]
            if len(batch) < 100:
                return out
            page += 1

    # Public repositories always; with the optional token, also those it can see (private ones included).
    found = {n: (n, p, priv) for n, p, priv in fetch(f"https://api.github.com/users/{owner}/repos?type=owner", token)}
    if private_token:
        for n, p, priv in fetch("https://api.github.com/user/repos?affiliation=owner&visibility=all", private_token):
            found.setdefault(n, (n, p, priv))
    return list(found.values())


def public_previews(manifest_bytes):
    """The manifest's listable entries, validated. Anything marked private, and malformed entries, are dropped here,
    unseen. Returns None for an unreadable manifest, and {"private": True} for one whose whole site is private."""
    if manifest_bytes is None or len(manifest_bytes) > MAX_MANIFEST:
        return None
    try:
        m = json.loads(manifest_bytes)
    except ValueError:
        return None
    if not isinstance(m, dict) or m.get("schema", 1) != 1 or not isinstance(m.get("previews"), list):
        return None
    if m.get("visibility", "public") != "public":
        return {"private": True, "generated": "", "previews": []}
    keep = []
    for p in m["previews"]:
        if not isinstance(p, dict) or p.get("visibility", "public") != "public":
            continue
        path = p.get("path")
        if not isinstance(path, str) or len(path) > 200 or not PATH_RE.match(path):
            continue
        def s(k, n):
            v = p.get(k)
            return v[:n] if isinstance(v, str) else ""
        sha = s("sha", 40)
        keep.append({"path": path, "branch": s("branch", 200), "sha": sha if SHA_RE.match(sha) else "",
                     "label": s("label", 120)})
    gen = m.get("generated")
    return {"private": False, "generated": gen[:40] if isinstance(gen, str) else "", "previews": keep,
            "manifest_only": m.get("discovery") == "manifest"}


PAGE_RE = re.compile(r"^(?!/)(?!.*\.\.)(?!.*[?#:])[A-Za-z0-9._~/-]+$")


def page_list(v):
    """A manifest's "pages": a list of paths (or {"path", "label"}), relative to the site or preview, validated."""
    out = []
    for x in (v if isinstance(v, list) else [])[:50]:
        path, label = (x, "") if isinstance(x, str) else (x.get("path"), x.get("label")) if isinstance(x, dict) else (None, None)
        if isinstance(path, str) and len(path) <= 200 and PAGE_RE.match(path):
            out.append({"path": path, "label": label[:120] if isinstance(label, str) else ""})
    return out


def all_previews(manifest_bytes):
    """Every entry of a manifest, validated, for the hidden page: {"site_private", "previews": [{..., "private"}]}."""
    if manifest_bytes is None or len(manifest_bytes) > MAX_MANIFEST:
        return None
    try:
        m = json.loads(manifest_bytes)
    except ValueError:
        return None
    if not isinstance(m, dict) or m.get("schema", 1) != 1 or not isinstance(m.get("previews"), list):
        return None
    keep = []
    for p in m["previews"]:
        if not isinstance(p, dict):
            continue
        path = p.get("path")
        if not isinstance(path, str) or len(path) > 200 or not PATH_RE.match(path):
            continue
        def s(k, n):
            v = p.get(k)
            return v[:n] if isinstance(v, str) else ""
        sha = s("sha", 40)
        keep.append({"path": path, "branch": s("branch", 200), "sha": sha if SHA_RE.match(sha) else "",
                     "label": s("label", 120), "private": p.get("visibility", "public") != "public",
                     "pages": page_list(p.get("pages"))})
    return {"site_private": m.get("visibility", "public") != "public", "previews": keep,
            "pages": page_list(m.get("pages")), "manifest_only": m.get("discovery") == "manifest"}


LIVE_JS = """<script>
// Adds previews that a public site's previews.json lists but this page doesn't yet (it is rebuilt only when this
// repository's workflow runs). Same-origin manifests only; paths checked as in tools/previews_index.py; text set
// with textContent; a preview is added only once its page loads.
(() => {
  const PATH = /^(?!\\/)(?!.*\\.\\.)(?!.*[?#:])[A-Za-z0-9._~\\/-]+\\/$/;
  const str = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");
  for (const sec of document.querySelectorAll("section[data-live]")) {
    const base = new URL(sec.dataset.live, location.href);
    if (base.origin !== location.origin) continue;
    const have = new Set([...sec.querySelectorAll("li > a")].map(a => new URL(a.href).pathname));
    fetch(new URL("previews.json", base), {cache: "no-cache"}).then(r => r.ok ? r.json() : null).then(async m => {
      if (!m || typeof m !== "object" || (m.schema ?? 1) !== 1 || (m.visibility ?? "public") !== "public"
          || !Array.isArray(m.previews)) return;
      for (const p of m.previews.slice(0, 200)) {
        if (!p || typeof p !== "object" || (p.visibility ?? "public") !== "public") continue;
        const path = str(p.path, 200);
        if (!PATH.test(path)) continue;
        const url = new URL(path, base);
        if (url.origin !== location.origin || !url.pathname.startsWith(base.pathname) || have.has(url.pathname)) continue;
        have.add(url.pathname);
        const ok = await fetch(url, {method: "HEAD", cache: "no-cache"}).then(r => r.ok, () => false);
        if (!ok) continue;
        let ul = sec.querySelector("ul");
        if (!ul) { sec.querySelector("p.none")?.remove(); ul = sec.appendChild(document.createElement("ul")); }
        const li = ul.appendChild(document.createElement("li")), a = li.appendChild(document.createElement("a"));
        a.href = url.href; a.rel = "nofollow noreferrer";
        const label = str(p.label, 120), branch = str(p.branch, 200), sha = str(p.sha, 40);
        a.textContent = label || branch || path;
        const extra = [label ? branch : "", /^[0-9a-f]{4,40}$/.test(sha) ? "@ " + sha : ""].filter(Boolean).join(" ");
        const note = li.appendChild(document.createElement("span"));
        note.className = "note";
        note.textContent = (extra ? " " + extra : "") + " (new since this page was built)";
      }
    }).catch(() => {});
  }
})();
</script>"""


def section_open(s):
    """A site's block; data-live lets the page script refresh a public site's previews from its manifest."""
    live = s.get("live_url")
    return f'<section data-live="{html.escape(live)}">' if live else "<section>"


def render(origin, sites):
    e = html.escape
    rows = []
    for s in sites:
        mark = "" if s["live"] else ' <span class="bad">(missing)</span>'
        rows.append(section_open(s))
        rows.append(f'<h2><a href="{e(s["url"])}" rel="nofollow noreferrer">{e(s["name"])}</a>{mark}</h2>')
        if not s["previews"]:
            rows.append("</section>")
            continue
        rows.append("<ul>")
        for p in s["previews"]:
            label = p["label"] or p["branch"] or p["path"]
            extra = " ".join(x for x in (p["branch"] if p["label"] else "", "@ " + p["sha"] if p["sha"] else "") if x)
            rows.append(f'<li><a href="{e(p["url"])}" rel="nofollow noreferrer">{e(label)}</a>'
                        f'{" <span class=note>" + e(extra) + "</span>" if extra else ""}</li>')
        rows.append("</ul></section>")
    n_prev = sum(len(s["previews"]) for s in sites)
    return f"""<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Previews</title>
<!-- Generated by tools/previews_index.py; do not edit. Linked only from the home page footer; noindex keeps it out
     of search results. See docs/previews-manifest.md for what is listed. -->
<style>
  :root {{ color-scheme: light dark; }}
  body {{ font: 15px/1.45 -apple-system, system-ui, sans-serif; max-width: 52rem; margin: 2rem auto; padding: 0 1rem; }}
  h1 {{ font-size: 1.3rem; }} h2 {{ font-size: 1.05rem; margin: 1.4rem 0 .2rem; }}
  .note {{ color: #777; font-size: .85rem; margin: .1rem 0; }} .bad {{ color: #c0392b; font-size: .85rem; }}
  ul {{ margin: .3rem 0; padding-left: 1.2rem; }}
</style>
</head>
<body>
<h1>Previews</h1>
<p class="note">{len(sites)} sites on {e(origin.split("//", 1)[-1])}, {n_prev} preview builds.</p>
{chr(10).join(rows)}
{LIVE_JS}
</body>
</html>
"""


HIDDEN_PATH_RE = re.compile(r"^[A-Za-z0-9_-]{16,128}$")
GAME = "Lorentzia"
LANDING_FILES = {"index.html", "site.css", "site.js", "mark.svg"}
MEDIA_EXTENSIONS = {".webp", ".jpg", ".jpeg", ".png", ".avif", ".svg", ".mp4", ".webm", ".woff2", ".txt"}


def split_game(root, hidden):
    """Run on the assembled copy only. Cached builds must be usable after a change of hidden address."""
    public = root / GAME
    landing = public / "landing"
    if not public.exists():
        return
    required = [public / f for f in ("index.html", "flight-library.html", "previews.json", "landing/index.html")]
    if (public / ".git").exists() or any(not p.is_file() or not p.stat().st_size for p in required):
        sys.exit("Missing public landing page or unlisted game. Refusing to publish.")
    manifest = all_previews((public / "previews.json").read_bytes())
    if not manifest or not manifest["site_private"]:
        sys.exit("The unlisted game requires a private preview manifest.")
    for path in landing.rglob("*"):
        rel = path.relative_to(landing)
        if path.is_symlink() or not (
            (rel.parts[0] == "media" and (path.is_dir() or path.suffix.lower() in MEDIA_EXTENSIONS))
            or (path.is_file() and str(rel) in LANDING_FILES)
        ):
            sys.exit("Unexpected public landing file. Refusing to publish.")

    # Without a valid secret, discard only the staged copy of the game and still publish the landing.
    # Renames stay on one filesystem. Any failure stops the job before the Pages artifact is created.
    with tempfile.TemporaryDirectory(dir=root.parent) as tmp:
        dest = (hidden or Path(tmp)) / GAME
        if hidden:
            hidden.mkdir()
        public.rename(dest)
        (dest / "landing").rename(public)
    print("Public landing page staged. Unlisted game " + ("moved beside the hidden index." if hidden else "omitted."))


def render_hidden(sites):
    e = html.escape
    rows = []
    for s in sites:
        tags = " ".join(t for t in ("unlisted repository" if s["private"] else "",
                                    "marked unlisted" if s["site_private"] else "") if t)
        rows.append(section_open(s))
        rows.append(f'<h2><a href="{e(s["url"])}" rel="nofollow noreferrer">{e(s["name"])}</a>'
                    f'{" <span class=tag>" + e(tags) + "</span>" if tags else ""}</h2>')
        if s.get("pages"):
            rows.append('<p class="pages">Pages: ' + ", ".join(
                f'<a href="{e(g["url"])}" rel="nofollow noreferrer">{e(g["label"] or g["path"])}</a>' for g in s["pages"])
                + "</p>")
        if not s["previews"]:
            rows.append('<p class="note none">No preview builds.</p></section>')
            continue
        rows.append("<ul>")
        for p in s["previews"]:
            label = p["label"] or p["branch"] or p["path"]
            extra = " ".join(x for x in (p["branch"] if p["label"] else "", "@ " + p["sha"] if p["sha"] else "") if x)
            where = "also on the public page" if p["public"] else "hidden only"
            rows.append(f'<li><a href="{e(p["url"])}" rel="nofollow noreferrer">{e(label)}</a>'
                        f'{" <span class=note>" + e(extra) + "</span>" if extra else ""}'
                        f' <span class="{"note" if p["public"] else "tag"}">{where}</span>'
                        + ("<br><span class=pages>" + ", ".join(
                            f'<a href="{e(g["url"])}" rel="nofollow noreferrer">{e(g["label"] or g["path"])}</a>'
                            for g in p.get("pages", [])) + "</span>" if p.get("pages") else "") + "</li>")
        rows.append("</ul></section>")
    n_prev = sum(len(s["previews"]) for s in sites)
    n_hidden = sum(1 for s in sites for p in s["previews"] if not p["public"])
    return f"""<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex, nofollow, noarchive">
<meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>All previews</title>
<style>
  :root {{ color-scheme: light dark; }}
  body {{ font: 15px/1.45 -apple-system, system-ui, sans-serif; max-width: 52rem; margin: 2rem auto; padding: 0 1rem; }}
  h1 {{ font-size: 1.3rem; }} h2 {{ font-size: 1.05rem; margin: 1.4rem 0 .2rem; }}
  .note {{ color: #777; font-size: .85rem; margin: .1rem 0; }}
  .tag {{ color: #b9770e; font-size: .8rem; }} .pages {{ font-size: .85rem; margin: .1rem 0; }}
  ul {{ margin: .3rem 0; padding-left: 1.2rem; }}
</style>
</head>
<body>
<h1>All previews</h1>
<p class="note">Every preview build, unlisted ones included: {len(sites)} sites, {n_prev} builds, {n_hidden} of them
not on the public Previews page. This page has no links to it; keep its address to yourself.</p>
{chr(10).join(rows)}
{LIVE_JS}
</body>
</html>
"""


def hidden_main(a, origin, user_site, repos):
    """Write <site dir>/<secret path>/index.html listing every preview. Logs counts only, never a name or the path."""
    secret = os.environ.get("PREVIEWS_HIDDEN_PATH", "").strip()
    hidden = Path(a.hidden) / secret if HIDDEN_PATH_RE.fullmatch(secret) else None
    if hidden and os.environ.get("GITHUB_ACTIONS") == "true":
        print(f"::add-mask::{secret}")
    split_game(Path(a.hidden), hidden)
    if not hidden:
        print("Hidden page: not built (PREVIEWS_HIDDEN_PATH is missing or not 16 to 128 letters, digits, - or _).")
        return
    terms = [t.strip().lower() for t in re.split(r"[,\n]", os.environ.get("PREVIEWS_EXCLUDE", "")) if t.strip()]
    token, private_token = os.environ.get("GITHUB_TOKEN"), os.environ.get("PREVIEWS_INDEX_TOKEN")
    sites = []
    for name, has_pages, private in repos:
        # A site built into this deploy (tools/central_build.py) is read from SITE_DIR, since it isn't live yet.
        local = local_site(hidden if name == GAME else a.hidden, name, user_site)
        if not has_pages and not local:
            continue
        base = "/" if name.lower() == user_site else f"/{name}/"
        # The game lives beside this index. Relative links keep the secret out of the HTML itself.
        url = f"./{GAME}/" if name == GAME and local else origin + base

        request = site_request(local, url)
        status, body = request(url + "previews.json")
        manifest = all_previews(body) if status == 200 else None
        site_private = bool(manifest and manifest["site_private"])
        found = {p["path"]: dict(p) for p in (manifest or {"previews": []})["previews"]}
        if (private_token or not private) and not (manifest and manifest["manifest_only"]):
            for b in preview_branches(a.api.rstrip("/"), a.owner, name, private_token if private else token):
                path = b.replace("/", "-") + "/"
                found.setdefault(path, {"path": path, "branch": b, "sha": "", "label": "", "private": False,
                                        "pages": []})
        # Would the public page list this site's previews? The same rules as the public build.
        site_public = bool(terms) and not excluded(terms, name) and not site_private
        site = {"name": "Home" if base == "/" else name, "url": url, "private": private,
                "site_private": site_private, "previews": [],
                "live_url": "" if private or site_private else base,
                "pages": [{**g, "url": url + g["path"]} for g in (manifest or {"pages": []})["pages"]
                          if request(url + g["path"], "HEAD")[0] == 200]}
        for path in sorted(found):
            p = found[path]
            purl = url if path == "./" else url + path
            status, page = request(purl, limit=MAX_PAGE)
            if status != 200:
                continue
            public = site_public and not p["private"] and not excluded(
                terms, p["branch"], p["path"], p["label"], (page or b"").decode("utf-8", "replace"))
            pages = [{**g, "url": purl + g["path"]} for g in p.get("pages", [])
                     if request(purl + g["path"], "HEAD")[0] == 200]
            site["previews"].append({**p, "url": purl, "public": public, "pages": pages})
        sites.append(site)
    sites.sort(key=lambda s: (s["name"] != "Home", s["name"].lower()))
    out = os.path.join(a.hidden, secret)
    os.makedirs(out, exist_ok=True)
    with open(os.path.join(out, "index.html"), "w", encoding="utf-8") as f:
        f.write(render_hidden(sites))
    n = sum(len(s["previews"]) for s in sites)
    print(f"Hidden page: built, {len(sites)} sites, {n} previews"
          f"{'' if private_token else ' (no PREVIEWS_INDEX_TOKEN, so no private repositories)'}.")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", help="the public index page to write")
    ap.add_argument("--hidden", metavar="SITE_DIR",
                    help="instead, write the hidden page of every preview into SITE_DIR/$PREVIEWS_HIDDEN_PATH/")
    ap.add_argument("--site-dir", help="with --out: the site being deployed, to read sites it built itself")
    ap.add_argument("--owner", default=os.environ.get("GITHUB_REPOSITORY_OWNER", ""))
    ap.add_argument("--origin", help="defaults to https://<owner>.github.io")
    ap.add_argument("--api", default="https://api.github.com", help="the REST API's base (for tests)")
    ap.add_argument("--repos-file", help="a JSON list of {name, has_pages, private}, instead of asking the API (for tests)")
    a = ap.parse_args()
    if not a.owner:
        sys.exit("No owner: pass --owner or set GITHUB_REPOSITORY_OWNER.")
    origin = (a.origin or f"https://{a.owner.lower()}.github.io").rstrip("/")
    user_site = f"{a.owner.lower()}.github.io"
    if bool(a.out) == bool(a.hidden):
        sys.exit("Pass exactly one of --out or --hidden.")
    repos = list_repos(a.owner, os.environ.get("GITHUB_TOKEN"), os.environ.get("PREVIEWS_INDEX_TOKEN"), a.repos_file)
    if a.hidden:
        return hidden_main(a, origin, user_site, repos)

    terms = [t.strip().lower() for t in re.split(r"[,\n]", os.environ.get("PREVIEWS_EXCLUDE", "")) if t.strip()]
    token, private_token = os.environ.get("GITHUB_TOKEN"), os.environ.get("PREVIEWS_INDEX_TOKEN")
    sites, skipped = [], 0
    for name, has_pages, private in repos:
        if name == GAME:
            continue  # Only the landing page is public. No preview discovery on this route.
        local = local_site(a.site_dir, name, user_site)
        if not has_pages and not local:
            continue
        if private and not terms:
            continue  # fail closed: no private repository is listed without an exclude list
        if terms and excluded(terms, name):
            skipped += 1
            continue
        base = "/" if name.lower() == user_site else f"/{name}/"
        url = origin + base
        request = site_request(local, url)
        manifest = None
        status, body = request(url + "previews.json")
        if status == 200:
            manifest = public_previews(body)  # anything marked private is gone after this line
        if manifest and manifest["private"]:
            continue  # the site marks itself private
        found = {p["path"]: dict(p) for p in (manifest or {"previews": []})["previews"]}
        # Fail closed: without the exclude list no page can be checked, so no previews are listed at all.
        if not terms:
            found = {}
        elif not (manifest and manifest["manifest_only"]):
            for b in preview_branches(a.api.rstrip("/"), a.owner, name, private_token if private else token):
                path = b.replace("/", "-") + "/"
                found.setdefault(path, {"path": path, "branch": b, "sha": "", "label": ""})
        site = {"name": "Home" if base == "/" else name, "url": url, "live": request(url, "HEAD")[0] == 200,
                "previews": [], "live_url": "" if private else base}
        for path in sorted(found):
            p = found[path]
            purl = url if path == "./" else url + path
            status, page = request(purl, limit=MAX_PAGE)
            if status != 200:
                continue  # not published (or gone): a branch only counts once its build is live
            if terms and excluded(terms, p["branch"], p["path"], p["label"],
                                  (page or b"").decode("utf-8", "replace")):
                skipped += 1
                continue
            site["previews"].append({**p, "url": purl})
        # A private repository's site is listed only when it has previews.
        if private and not site["previews"]:
            continue
        sites.append(site)
    sites.sort(key=lambda s: (s["name"] != "Home", s["name"].lower()))
    for s in sites:
        if s["previews"]:
            s["previews"].sort(key=lambda p: p["path"])

    page = render(origin, sites)
    os.makedirs(os.path.dirname(a.out) or ".", exist_ok=True)
    with open(a.out, "w", encoding="utf-8") as f:
        f.write(page)
    # Log only counts, and the names of sites that list previews.
    with_pub = [s for s in sites if s["previews"]]
    print(f"{len(sites)} Pages sites listed, {sum(len(s['previews']) for s in with_pub)} previews; exclude list "
          f"{'on' if terms else 'missing, so no previews are listed'}, {skipped} dropped by it.")
    for s in with_pub:
        print(f"  {s['name']}: {len(s['previews'])}")


if __name__ == "__main__":
    main()
