#!/usr/bin/env python3
"""Build the previews index (sites-m4q8zt/index.html) from every Pages site's previews.json.

Finds the account's repositories that have a GitHub Pages site, reads each site's opt-in manifest
(docs/previews-manifest.md), keeps only entries whose visibility is exactly "public", checks that each link
loads, and writes one static noindex page. Private entries are dropped the moment a manifest is parsed, before
anything is printed or written, so they never reach the page, this repository or the Action's log. The log
gives counts and the names of sites that have public previews, nothing else.

Usage (the Action runs the first form):
    python3 -I tools/previews_index.py --out sites-m4q8zt/index.html
    python3 -I tools/previews_index.py --out /tmp/x.html --origin http://127.0.0.1:8000 --repos-file repos.json

Environment: GITHUB_REPOSITORY_OWNER (the account; required unless --owner), GITHUB_TOKEN (raises the API rate
limit), PREVIEWS_INDEX_TOKEN (optional; lets the listing include private repositories, whose Pages sites are
public). Only Python's standard library is used.
"""
import argparse
import html
import json
import os
import re
import sys
import urllib.error
import urllib.request

UA = "previews-index"
MAX_MANIFEST = 1_000_000
PATH_RE = re.compile(r"^(?!/)(?!.*\.\.)(?!.*[?#:])[A-Za-z0-9._~/-]+/$")
SHA_RE = re.compile(r"^[0-9a-f]{4,40}$")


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
    """The manifest's public entries, validated. Private and malformed entries are dropped here, unseen."""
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
        if not isinstance(p, dict) or p.get("visibility") != "public":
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
    return {"generated": gen[:40] if isinstance(gen, str) else "", "previews": keep}


def render(origin, sites):
    e = html.escape
    rows = []
    for s in sites:
        mark = "" if s["live"] else ' <span class="bad">(missing)</span>'
        rows.append(f'<h2><a href="{e(s["url"])}" rel="nofollow noreferrer">{e(s["name"])}</a>{mark}</h2>')
        if s["previews"] is None:
            continue
        note = "Previews from its previews.json" + (f', written {e(s["generated"])}' if s["generated"] else "") + "."
        rows.append(f'<p class="note">{note}</p>')
        if not s["previews"]:
            rows.append('<p class="note">No public previews.</p>')
            continue
        rows.append("<ul>")
        for p in s["previews"]:
            label = p["label"] or p["branch"] or p["path"]
            extra = " ".join(x for x in (p["branch"] if p["label"] else "", "@ " + p["sha"] if p["sha"] else "") if x)
            bad = "" if p["live"] else ' <span class="bad">(missing)</span>'
            rows.append(f'<li><a href="{e(p["url"])}" rel="nofollow noreferrer">{e(label)}</a>'
                        f'{" <span class=note>" + e(extra) + "</span>" if extra else ""}{bad}</li>')
        rows.append("</ul>")
    n_prev = sum(len(s["previews"] or []) for s in sites)
    return f"""<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Previews</title>
<!-- Generated by tools/previews_index.py; do not edit. Linked only from the home page footer; noindex keeps it out
     of search results. Only manifest entries marked public are listed (docs/previews-manifest.md). -->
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
<p class="note">{len(sites)} sites on {e(origin.split("//", 1)[-1])}, {n_prev} public previews.</p>
{chr(10).join(rows)}
</body>
</html>
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--owner", default=os.environ.get("GITHUB_REPOSITORY_OWNER", ""))
    ap.add_argument("--origin", help="defaults to https://<owner>.github.io")
    ap.add_argument("--repos-file", help="a JSON list of {name, has_pages}, instead of asking the API (for tests)")
    a = ap.parse_args()
    if not a.owner:
        sys.exit("No owner: pass --owner or set GITHUB_REPOSITORY_OWNER.")
    origin = (a.origin or f"https://{a.owner.lower()}.github.io").rstrip("/")
    user_site = f"{a.owner.lower()}.github.io"
    repos = list_repos(a.owner, os.environ.get("GITHUB_TOKEN"), os.environ.get("PREVIEWS_INDEX_TOKEN"), a.repos_file)

    sites = []
    for name, has_pages, private in repos:
        if not has_pages:
            continue
        base = "/" if name.lower() == user_site else f"/{name}/"
        url = origin + base
        manifest = None
        status, body = request(url + "previews.json")
        if status == 200:
            manifest = public_previews(body)  # private entries are gone after this line
        site = {"name": "Home" if base == "/" else name, "url": url, "live": request(url, "HEAD")[0] == 200,
                "generated": manifest["generated"] if manifest else "",
                "previews": None if manifest is None else []}
        for p in (manifest or {"previews": []})["previews"]:
            purl = url + p["path"]
            site["previews"].append({**p, "url": purl, "live": request(purl, "HEAD")[0] == 200})
        # A private repository's site is listed only when it publishes public previews, so the page never names a
        # private repository that hasn't opted in.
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
    # Log only counts, and the names of sites that list public previews.
    with_pub = [s for s in sites if s["previews"]]
    print(f"{len(sites)} Pages sites listed, {sum(1 for s in sites if s['previews'] is not None)} with a readable manifest, "
          f"{sum(len(s['previews']) for s in with_pub)} public previews.")
    for s in with_pub:
        print(f"  {s['name']}: {len(s['previews'])} public")


if __name__ == "__main__":
    main()
