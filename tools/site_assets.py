#!/usr/bin/env python3
"""Put the front page's pictures and clips into a built site, and check that none is missing.

The pictures and clips live on the branch assets-only, not on main; main pins one commit of that branch in
assets-only.lock (README.md, "Pictures and clips").

    python3 -I tools/site_assets.py lock [REPO]          print the pinned commit (40 hex digits) or fail
    python3 -I tools/site_assets.py place ASSETS SITE    copy ASSETS/assets/ into SITE/assets/, never over a file
    python3 -I tools/site_assets.py check REPO SITE      fail if a page of REPO names a file under assets/ that
                                                         SITE doesn't have

ASSETS is a checkout of the pinned commit. "check" reads only the HTML files of REPO itself (never the private
sites put into SITE later), so it prints only paths from this public repository.
"""
import os
import re
import shutil
import subprocess
import sys
from html.parser import HTMLParser
from urllib.parse import unquote, urlsplit

LOCK = "assets-only.lock"
SHA = re.compile(r"[0-9a-f]{40}")
URL_ATTRS = {"src", "href", "poster", "data-src"}
SRCSET_ATTRS = {"srcset", "imagesrcset"}


def read_lock(repo="."):
    with open(os.path.join(repo, LOCK), encoding="ascii") as f:
        sha = f.read().strip()
    if not SHA.fullmatch(sha):
        raise SystemExit(f"{LOCK} must hold one full commit id (40 hex digits).")
    return sha


class _Refs(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.urls = []

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if not value:
                continue
            if name in URL_ATTRS:
                self.urls.append(value.strip())
            elif name in SRCSET_ATTRS:
                self.urls.extend(part.split()[0] for part in value.split(",") if part.strip())

    handle_startendtag = handle_starttag


def asset_refs(html_path, repo):
    """Paths, relative to the site root, of every file under assets/ that the page names."""
    parser = _Refs()
    with open(html_path, encoding="utf-8") as f:
        parser.feed(f.read())
    page_dir = os.path.relpath(os.path.dirname(html_path), repo)
    found = set()
    for url in parser.urls:
        parts = urlsplit(url)
        if parts.scheme or parts.netloc or not parts.path:
            continue  # another site, or a link to a place on this page
        path = unquote(parts.path)
        rel = path.lstrip("/") if path.startswith("/") else os.path.join(page_dir, path)
        rel = os.path.normpath(rel).replace(os.sep, "/")
        if rel.startswith("assets/"):
            found.add(rel)
    return found


def repo_pages(repo):
    out = subprocess.run(["git", "-C", repo, "ls-files", "-z", "--", "*.html"],
                         check=True, capture_output=True, text=True).stdout
    return [os.path.join(repo, p) for p in out.split("\0") if p]


def missing(repo, site):
    gone = []
    for page in repo_pages(repo):
        for rel in sorted(asset_refs(page, repo)):
            if not os.path.isfile(os.path.join(site, rel)):
                gone.append((os.path.relpath(page, repo), rel))
    return gone


def place(assets, site):
    src = os.path.join(assets, "assets")
    if not os.path.isdir(src):
        raise SystemExit("The assets checkout has no assets/ folder.")
    count = 0
    for root, dirs, files in os.walk(src):
        dirs.sort()
        for name in sorted(files):
            path = os.path.join(root, name)
            rel = os.path.relpath(path, assets)
            dest = os.path.join(site, rel)
            if os.path.lexists(dest):
                raise SystemExit(f"{rel} is on main and on assets-only; keep it in one place.")
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            shutil.copy2(path, dest)
            count += 1
    print(f"Placed {count} files from assets-only.")


def main(argv):
    if len(argv) >= 1 and argv[0] == "lock" and len(argv) <= 2:
        print(read_lock(argv[1] if len(argv) == 2 else "."))
    elif len(argv) == 3 and argv[0] == "place":
        place(argv[1], argv[2])
    elif len(argv) == 3 and argv[0] == "check":
        gone = missing(argv[1], argv[2])
        for page, rel in gone:
            print(f"{page} names {rel}, which isn't in the pinned assets-only commit or on main.")
        if gone:
            return 1
        print("Every file the pages name under assets/ is in place.")
    else:
        print(__doc__.strip(), file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
