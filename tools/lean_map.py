#!/usr/bin/env python3
"""Write the data of /lean/map/: every result of the four Lean libraries, and which one uses which.

    python3 -I tools/lean_map.py LIBS LINKS lean/map/data.json [--text DIR] [--made-up-links]

LIBS   a folder with a checkout of each library, named as its repository, at the commit its links were made from
LINKS  a folder with the links that Lean itself reports from the compiled proofs, as make_theorem_map.py writes them
       (README.md, "Theorem map"):
         libraries.tsv             the commit of each library, the commit of its Physlib fork, and counts
         <repository>-edges.tsv    from, to, where; "where" is statement, definition or proof
         <repository>-fork.tsv     name, kind, module of the names of the Physlib fork that are used

The names, kinds and summaries come from docs/declarations.tsv, and the titles of the files from docs/*.md. The
libraries, the titles of their folders and the examples on the page are in tools/lean_map.json.

--text DIR also writes the reference pages, one JSON file for each library. The site doesn't need them: it reads
each page from GitHub at the same commit. A preview that may not fetch from GitHub does.

It fails if a checkout isn't at the commit of its links, if a count differs from libraries.tsv, if a link has an
unknown end, or if results use one another in a circle.
"""
import argparse
import csv
import datetime
import json
import pathlib
import re
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent
KINDS = {"theorem": "t", "def": "d", "abbrev": "d", "opaque": "d", "structure": "s", "class": "s",
         "inductive": "s", "instance": "i", "axiom": "a"}


def fail(text):
    raise SystemExit(f"lean_map: {text}")


def table(path):
    """The rows of a tab-separated file, as dictionaries."""
    with open(path, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f, delimiter="\t", quoting=csv.QUOTE_NONE))


def area_title(key, titles):
    words = re.sub(r"(?<=[a-z])(?=[A-Z])", " ", key).split()
    return titles.get(key) or " ".join([words[0]] + [w.lower() for w in words[1:]])


def heading(page):
    """The title of a reference page and the first paragraph of its overview, without the lists and headings."""
    text = page.read_text(encoding="utf-8")
    title = re.search(r"^# (.+)$", text, re.M)[1]
    intro = text.split("\n### ", 1)[0]
    for block in intro.split("\n\n")[1:]:
        block = " ".join(block.split())
        if block and not re.match(r"[#*`|>-]|Module `|\d+\. ", block):
            return title, block
        if block.startswith("**"):
            return title, block
    return title, ""


def order(uses):
    """The results in an order where each comes after everything it uses; fails on a circle."""
    done, out = [0] * len(uses), []
    for start in range(len(uses)):
        if done[start]:
            continue
        done[start] = 1
        stack = [(start, iter(uses[start]))]
        while stack:
            node, rest = stack[-1]
            for nxt in rest:
                if done[nxt] == 1:
                    fail(f"results use one another in a circle, through number {node}")
                if not done[nxt]:
                    done[nxt] = 1
                    stack.append((nxt, iter(uses[nxt])))
                    break
            else:
                stack.pop()
                done[node] = 2
                out.append(node)
    return out


def measure(uses):
    """For each result: the longest chain beneath it, how many it rests on, and how many rest on it."""
    seq = order(uses)
    depth, below, above = [0] * len(uses), [0] * len(uses), [0] * len(uses)
    for n in seq:
        for m in uses[n]:
            depth[n] = max(depth[n], depth[m] + 1)
            below[n] |= below[m] | (1 << m)
    for n in reversed(seq):
        for m in uses[n]:
            above[m] |= above[n] | (1 << n)
    return depth, [b.bit_count() for b in below], [a.bit_count() for a in above]


def build(libs, links, config, commit_of=None, today=None):
    names, kinds, files_of, summaries = [], [], [], []
    libraries, areas, files, index = [], [], [], {}
    made = {row["library"]: row for row in table(links / "libraries.tsv")}
    for lib_no, lib in enumerate(config["libraries"]):
        repo, root = libs / lib["repo"], lib["root"]
        head = (commit_of or git_head)(repo)
        wanted = made[lib["repo"]]
        if head != wanted["commit"]:
            fail(f"{lib['repo']} is checked out at {head[:7]}, but its links are from {wanted['commit'][:7]}")
        libraries.append({"repo": lib["repo"], "root": root, "title": lib["title"], "commit": head})
        seen_area, seen_file = {}, {}
        rows = table(repo / "docs/declarations.tsv")
        if len(rows) != int(wanted["nodes"]):
            fail(f"{lib['repo']} has {len(rows)} results, but libraries.tsv counts {wanted['nodes']}")
        for row in rows:
            name, page = row["name"], row["page"]
            module = page.removeprefix("docs/").removesuffix(".md").replace("/", ".")
            key = module.split(".")[1]
            if key not in seen_area:
                seen_area[key] = len(areas)
                areas.append([lib_no, key, area_title(key, config["areas"])])
            if module not in seen_file:
                seen_file[module] = len(files)
                files.append([seen_area[key], module.removeprefix(root + "."), *heading(repo / page)])
            index[name] = len(names)
            names.append(name.removeprefix(root + "."))
            kinds.append(KINDS[row["kind"]])
            files_of.append(seen_file[module])
            summaries.append(row["summary"])
    stated, proved = [set() for _ in names], [set() for _ in names]
    outside, outside_index, outside_uses = [], {}, [set() for _ in names]
    for lib in config["libraries"]:
        modules = {row["name"]: row["module"] for row in table(links / f"{lib['repo']}-fork.tsv")}
        rows = table(links / f"{lib['repo']}-edges.tsv")
        if len(rows) != int(made[lib["repo"]]["edges"]):
            fail(f"{lib['repo']} has {len(rows)} links, but libraries.tsv counts {made[lib['repo']]['edges']}")
        for row in rows:
            source, target, where = row["from"], row["to"], row["where"]
            if where not in ("statement", "definition", "proof"):
                fail(f"unknown kind of link: {where}")
            if source not in index:
                fail(f"{source} uses something but is not in docs/declarations.tsv")
            n = index[source]
            if target in index:
                if index[target] != n:
                    (proved if where == "proof" else stated)[n].add(index[target])
            elif target in modules:
                if target not in outside_index:
                    outside_index[target] = len(outside)
                    outside.append([target, modules[target]])
                outside_uses[n].add(outside_index[target])
            else:
                fail(f"{source} uses {target}, which is in none of the libraries")
    for n, s in enumerate(stated):
        proved[n] -= s
    depth, below, above = measure([sorted(s | p) for s, p in zip(stated, proved)])
    examples = []
    for name, label in config["examples"]:
        if name in index:
            examples.append([index[name], label])
        else:
            print(f"lean_map: the example {name} is gone; choose another in tools/lean_map.json", file=sys.stderr)
    forks = {made[lib["repo"]]["physlib_fork_commit"] for lib in config["libraries"]}
    if len(forks) > 1:
        fail("the libraries use different commits of the Physlib fork")
    return {
        "made": (today or datetime.date.today()).isoformat(),
        "libraries": libraries,
        "physlib": {"repo": config["physlib"]["repo"], "commit": forks.pop()},
        "areas": areas,
        "files": files,
        "examples": examples,
        "names": names,
        "kinds": "".join(kinds),
        "file": files_of,
        "summaries": summaries,
        "stated": [sorted(s) for s in stated],
        "proved": [sorted(p) for p in proved],
        "depth": depth,
        "below": below,
        "above": above,
        "outside": outside,
        "outsideUses": [sorted(o) for o in outside_uses],
    }


def git_head(repo):
    return subprocess.run(["git", "-C", str(repo), "rev-parse", "HEAD"], check=True, capture_output=True,
                          text=True).stdout.strip()


def dump(data):
    """One key to a line, so that a refresh is a readable diff in git."""
    rows = (f"{json.dumps(k)}:{json.dumps(v, ensure_ascii=False, separators=(',', ':'))}" for k, v in data.items())
    return "{\n" + ",\n".join(rows) + "\n}\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("libs", type=pathlib.Path)
    parser.add_argument("links", type=pathlib.Path)
    parser.add_argument("out", type=pathlib.Path)
    parser.add_argument("--text", type=pathlib.Path)
    args = parser.parse_args()
    config = json.loads((HERE / "lean_map.json").read_text(encoding="utf-8"))
    data = build(args.libs, args.links, config)
    if args.text:
        args.text.mkdir(parents=True, exist_ok=True)
        for lib in config["libraries"]:
            docs = args.libs / lib["repo"] / "docs"
            pages = {p.relative_to(docs).as_posix(): p.read_text(encoding="utf-8")
                     for p in sorted((docs / lib["root"]).rglob("*.md"))}
            (args.text / f"{lib['repo']}.json").write_text(json.dumps(pages, ensure_ascii=False), encoding="utf-8")
        data["text"] = args.text.name + "/"
    args.out.write_text(dump(data), encoding="utf-8")
    links = sum(map(len, data["stated"])) + sum(map(len, data["proved"]))
    print(f"{data['kinds'].count('t')} theorems, {len(data['names'])} results, {links} links, "
          f"{len(data['outside'])} names from Physlib, longest chain {max(data['depth'])}")


if __name__ == "__main__":
    main()
