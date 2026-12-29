"""Checks the branch labs-shared: README.md says what for. Needs only Python and git.

    python3 -I tools/check.py

BEFORE, if it is set, is the commit that the branch stood at before a push.
"""

import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NEEDED = ["README.md", "PLAN.md", "BUILD.md", "LABS.md", "AUDIT.md", "GRAPHICS.md", "CLAIMS.md", "AGENTS.md", "handoff/QMKit.md", "handoff/SRKit.md", "handoff/GRKit.md", "tools/check.py", ".github/workflows/check.yml"]
KINDS = {".md", ".py", ".yml", ".js", ".mjs", ".css", ".json"}
PUBLIC = {"SRKit", "GRKit", "QMKit", "EMKit", "ThermoKit", "CMKit", "MathKit", "TonyXTYan.github.io", "Better-Timetable-for-AIP-2026", "TeXCast"}  # repositories that may be linked
PRIVATE = {
    "an email address": r"[\w.+-]+@[\w-]+\.\w[\w.-]*",
    "a path on a computer": r"/(?:Users|home|root|mnt|private)/|\b[A-Z]:\\",
    "a link to a chat": r"claude\.ai/|chatgpt\.com/|\bc(?:msg|se|han)_\w{6}",
    "a key": r"\b(?:gh[pousr]_|github_pat_|sk-|AKIA|xox[abp]-)\w{8}|-----BEGIN [A-Z ]*PRIVATE",
}
FINE = {"noreply@anthropic.com", "checkout@v4", "setup-node@v4"}  # who signs the commits, and a step of the workflow
NONE = "0" * 40
wrong = []


def git(*words):
    return subprocess.run(["git", "-C", str(ROOT), *words], capture_output=True, text=True)


def private(where, text):
    for what, pattern in PRIVATE.items():
        for found in re.finditer(pattern, text):
            if found[0] not in FINE:
                wrong.append(f"{where}: {what}")  # and not what it is, because this log is public


files = git("ls-files").stdout.split("\n")[:-1]
wrong += [f"{name} is missing" for name in NEEDED if name not in files]
for name in files:
    path = ROOT / name
    if path.suffix not in KINDS:
        wrong.append(f"{name}: a kind of file that doesn't belong here yet")
        continue
    text = path.read_text(encoding="utf-8")
    if name != "tools/check.py":  # which has the patterns themselves
        private(name, text)
    for owner, repo in re.findall(r"github\.com/([\w.-]+)/([\w.-]+)", text):
        if owner != "TonyXTYan" or repo.removesuffix(".git") not in PUBLIC:
            wrong.append(f"{name}: a link to a repository that isn't on the list")
    if path.suffix == ".md":
        for to in re.findall(r"\]\(([^)\s]+)\)", text):
            if not re.match(r"https://|#", to) and not (path.parent / to.split("#")[0]).exists():
                wrong.append(f"{name}: {to} isn't there")

private("a commit message", git("log", "--format=%B").stdout)
if git("rev-parse", "-q", "--verify", "origin/main").returncode:
    wrong.append("origin/main isn't here to compare with: git fetch origin main")
elif git("merge-base", "HEAD", "origin/main").returncode != 1:
    wrong.append("this branch shares history with main")
before = os.environ.get("BEFORE", "")
if before and before != NONE and git("merge-base", "--is-ancestor", before, "HEAD").returncode:
    wrong.append("the push rewrote this branch, so commits that kits have pinned may be lost")

for line in wrong:
    print(f"WRONG  {line}")
if not wrong:
    print(f"{len(files)} files, all right")
sys.exit(bool(wrong))
