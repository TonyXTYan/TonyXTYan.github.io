#!/usr/bin/env python3
"""Draw a commit heat map of the projects on this page, one row per project,
all on one shared week-by-week time axis, as a static SVG.

Reads the project list from the page itself (projects.js or index.html), so a
project added to the page shows up in the heat map on the next run. Commits are
read with git from each public repository, all branches, merge commits left out,
dated by when they were written (author date).

    python3 tools/heatmap.py --source projects.js --style paper --out assets/heatmap.svg

Needs only Python 3 and git. The GitHub Action in .github/workflows/heatmap.yml
runs it every Monday and commits the new picture if it changed.
"""
import argparse, datetime as dt, html, os, re, subprocess, sys, tempfile

OWNER = "TonyXTYan"

STYLES = {
    # cells from no commits to most; text and the page colour behind it
    "classic": dict(font="Times New Roman, Times, serif", size=17, text="#000000", muted="#555555",
                    cells=["#ebedf0", "#9be9a8", "#40c463", "#30a14e", "#216e39"], bg="#ffffff"),
    "paper": dict(font="CMU Serif, Latin Modern Roman, Georgia, serif", size=17, text="#1A2236", muted="#586378",
                  cells=["#EDF0F5", "#BFCDEB", "#7F9BD6", "#3F66BC", "#2448A0"], bg=None,
                  dark=dict(text="#E7ECF4", muted="#9BA7BD",
                            cells=["#1A2338", "#22386B", "#3557A6", "#5F84D9", "#93B4FF"])),
    "spacetime": dict(font="Archivo, Helvetica Neue, Arial, sans-serif", size=16, text="#EDEFF7", muted="#A3ACCB",
                      cells=["#1A2247", "#3B3E7A", "#6560A8", "#8F82D4", "#B6A4FF"], bg="#0F1530"),
    "helium": dict(font="Big Shoulders, Arial Narrow, Helvetica Neue, sans-serif", size=19, text="#1A1400", muted="#1A1400",
                   cells=["rgba(26,20,0,0.08)", "rgba(26,20,0,0.28)", "rgba(26,20,0,0.5)", "rgba(26,20,0,0.72)", "#1A1400"],
                   bg=None, weight="700",
                   dark=dict(text="#FFC930", muted="#FFC930",
                             cells=["rgba(255,201,48,0.1)", "rgba(255,201,48,0.3)", "rgba(255,201,48,0.52)",
                                    "rgba(255,201,48,0.75)", "#FFC930"])),
}
LEVELS = [1, 4, 11, 31]  # commits in a week for levels 1..4: 1-3, 4-10, 11-30, 31+


def projects(source):
    text = open(source, encoding="utf-8").read()
    found = []
    if source.endswith(".js"):
        for m in re.finditer(r'name:\s*"([^"]+)",\s*repo:\s*"([^"]+)"', text):
            found.append((m.group(1), m.group(2)))
    else:  # hand-written HTML: each <article> and each kit's <li> names a project in its <h3> and links its repo
        for block in re.findall(r'<article\b.*?</article>|<li data-kit=.*?</li>', text, flags=re.S):
            name = re.search(r"<h3>(.*?)</h3>", block)
            repo = re.search(r'github\.com/%s/([\w.-]+)"' % OWNER, block)
            if name and repo:
                found.append((html.unescape(re.sub("<.*?>", "", name.group(1))), repo.group(1)))
    seen, out = set(), []
    for name, repo in found:
        if repo not in seen:
            seen.add(repo); out.append((name, repo))
    return out


def commit_dates(repo, work):
    path = os.path.join(work, repo + ".git")
    url = "https://github.com/%s/%s.git" % (OWNER, repo)
    if not os.path.isdir(path):
        subprocess.run(["git", "clone", "--quiet", "--bare", "--filter=blob:none", url, path], check=True)
    else:
        subprocess.run(["git", "-C", path, "fetch", "--quiet", url, "+refs/heads/*:refs/heads/*"], check=True)
    log = subprocess.run(["git", "-C", path, "log", "--all", "--no-merges", "--format=%H %as"],
                         check=True, capture_output=True, text=True).stdout
    dates = {}
    for line in log.splitlines():
        h, d = line.split()
        dates[h] = dt.date.fromisoformat(d)
    return list(dates.values())


def monday(d):
    return d - dt.timedelta(days=d.weekday())


def level(n):
    return sum(n >= t for t in LEVELS)


def draw(rows, style, today):
    s = STYLES[style]
    first = monday(min(min(ds) for _, ds in rows if ds))
    last = monday(today)
    weeks = (last - first).days // 7 + 1
    cw, ch, gap = 4, 19, 1
    fs = s["size"]
    # room for the longest name; the page's own font is not available inside an <img>, so allow for a wide fallback
    longest = max(len(name) for name, _ in rows)
    label_w = int(longest * fs * (0.62 if s.get("weight") == "700" else 0.54) + 16)
    label_w += -label_w % (cw + gap)
    top, left = 8, label_w
    width = left + weeks * (cw + gap) + 10
    axis_y = top + len(rows) * (ch + gap) + 4
    height = axis_y + 58
    out = []
    out.append('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="%d" height="%d" role="img" '
               'aria-label="Commits per week for each project on this page, on one shared time axis">'
               % (width, height, width, height))
    css = (".t{font-family:%s;font-size:%dpx;fill:%s;font-weight:%s}.m{fill:%s;font-size:%dpx}"
           % (s["font"], fs, s["text"], s.get("weight", "400"), s["muted"], fs - 2))
    css += "".join(".c%d{fill:%s}" % (i, c) for i, c in enumerate(s["cells"]))
    css += ".a{stroke:%s;stroke-width:1}" % s["muted"]
    if "dark" in s:
        d = s["dark"]
        css += ("@media (prefers-color-scheme:dark){.t{fill:%s}.m{fill:%s}.a{stroke:%s}%s}"
                % (d["text"], d["muted"], d["muted"], "".join(".c%d{fill:%s}" % (i, c) for i, c in enumerate(d["cells"]))))
    out.append("<style>%s</style>" % css)
    out.append('<defs><pattern id="e" patternUnits="userSpaceOnUse" x="%d" y="%d" width="%d" height="%d">'
               '<rect class="c0" width="%d" height="%d"/></pattern></defs>' % (left, top, cw + gap, ch + gap, cw, ch))
    if s["bg"]:
        out.append('<rect width="100%%" height="100%%" fill="%s"/>' % s["bg"])
    for r, (name, ds) in enumerate(rows):
        y = top + r * (ch + gap)
        out.append('<text class="t" x="%d" y="%.1f" text-anchor="end">%s</text>'
                   % (left - 8, y + ch - 4.5, html.escape(name)))
        # empty weeks: one row filled with a pattern of empty cells, so the file stays small
        out.append('<rect fill="url(#e)" x="%d" y="%d" width="%d" height="%d"/>' % (left, y, weeks * (cw + gap) - gap, ch))
        counts = {}
        for d in ds:
            w = (monday(d) - first).days // 7
            counts[w] = counts.get(w, 0) + 1
        for w in range(weeks):
            n = counts.get(w, 0)
            x = left + w * (cw + gap)
            title = ""
            if n:
                title = "<title>%s, week of %s: %d commit%s</title>" % (
                    html.escape(name), (first + dt.timedelta(weeks=w)).strftime("%-d %b %Y"), n, "" if n == 1 else "s")
            if n:
                out.append('<rect class="c%d" x="%d" y="%d" width="%d" height="%d">%s</rect>' % (level(n), x, y, cw, ch, title))
    # one tick at the start of each year, and today
    for year in range(first.year + 1, today.year + 1):
        w = (monday(dt.date(year, 1, 1)) - first).days // 7
        x = left + w * (cw + gap) - gap / 2
        out.append('<line class="a" x1="%.1f" x2="%.1f" y1="%d" y2="%d"/>' % (x, x, axis_y - 4, axis_y + 4))
        out.append('<text class="t m" x="%.1f" y="%d" text-anchor="middle">%d</text>' % (x, axis_y + 20, year))
    x = left + (weeks - 1) * (cw + gap) + cw
    out.append('<text class="t m" x="%.1f" y="%d" text-anchor="end">this week</text>' % (x, axis_y + 20))
    # key
    ky = axis_y + 38
    out.append('<text class="t m" x="%d" y="%d">Commits per week, all branches. Updated %s.</text>'
               % (left, ky + 12, today.strftime("%-d %B %Y")))
    kx = width - 10 - 5 * 16 - 90
    out.append('<text class="t m" x="%d" y="%d" text-anchor="end">none</text>' % (kx - 6, ky + 12))
    for i in range(5):
        out.append('<rect class="c%d" x="%d" y="%d" width="13" height="13"/>' % (i, kx + i * 16, ky))
    out.append('<text class="t m" x="%d" y="%d">31 or more</text>' % (kx + 5 * 16 + 4, ky + 12))
    out.append("</svg>")
    return "\n".join(out) + "\n"


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--source", required=True, help="projects.js or index.html")
    ap.add_argument("--style", required=True, choices=sorted(STYLES))
    ap.add_argument("--out", required=True)
    ap.add_argument("--cache", help="folder to keep the repository clones in between runs")
    a = ap.parse_args()
    today = dt.date.today()
    work = a.cache or tempfile.mkdtemp()
    os.makedirs(work, exist_ok=True)
    rows = []
    for name, repo in projects(a.source):
        try:
            rows.append((name, commit_dates(repo, work)))
        except subprocess.CalledProcessError as e:
            print("skipped %s: %s" % (repo, e), file=sys.stderr)
    if not rows:
        sys.exit("no projects found in %s" % a.source)
    svg = draw(rows, a.style, today)
    with open(a.out, "w", encoding="utf-8") as f:
        f.write(svg)
    print("wrote %s: %d projects" % (a.out, len(rows)))


if __name__ == "__main__":
    main()
