"""The pictures and clips: placing them from assets-only, and finding a page's missing ones."""

import contextlib
import importlib.util
import io
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import unittest

REPO = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("site_assets", REPO / "tools" / "site_assets.py")
assets = importlib.util.module_from_spec(spec)
spec.loader.exec_module(assets)


def git(*args, cwd):
    return subprocess.run(["git", *args], cwd=cwd, check=True, capture_output=True, text=True).stdout


class SiteAssetsTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)

    def make_repo(self, pages):
        repo = self.root / "repo"
        for rel, text in pages.items():
            (repo / rel).parent.mkdir(parents=True, exist_ok=True)
            (repo / rel).write_text(text)
        git("init", "-q", cwd=repo)
        git("add", "-A", cwd=repo)
        return repo

    def test_refs_cover_every_kind_of_link(self):
        repo = self.make_repo({
            "index.html": '<img src="assets/figures/a.jpg"><a href="assets/figures/a-full.jpg">'
                          '<video poster="assets/figures/v.jpg"><source src="/assets/figures/v.mp4"></video>'
                          '<picture><source srcset="assets/figures/s.jpg 1x, assets/figures/s2.jpg 2x"></picture>'
                          '<a href="/GRKit/"><img src="https://example.org/assets/x.jpg"><a href="#top">',
            "AIP2026/index.html": '<img src="../assets/figures/b.jpg">',
        })
        self.assertEqual(assets.asset_refs(str(repo / "index.html"), str(repo)), {
            "assets/figures/a.jpg", "assets/figures/a-full.jpg", "assets/figures/v.jpg",
            "assets/figures/v.mp4", "assets/figures/s.jpg", "assets/figures/s2.jpg"})
        self.assertEqual(assets.asset_refs(str(repo / "AIP2026/index.html"), str(repo)), {"assets/figures/b.jpg"})

    def test_place_then_check(self):
        repo = self.make_repo({"index.html": '<img src="assets/figures/a.jpg"><img src="assets/heatmap.svg">',
                               "assets/heatmap.svg": "<svg/>"})
        site = self.root / "site"
        site.mkdir()
        (site / "assets").mkdir()
        (site / "assets/heatmap.svg").write_text("<svg/>")
        self.assertEqual(assets.missing(str(repo), str(site)), [("index.html", "assets/figures/a.jpg")])
        checkout = self.root / "checkout"
        (checkout / "assets/figures").mkdir(parents=True)
        (checkout / "assets/figures/a.jpg").write_bytes(b"jpg")
        (checkout / "README.md").write_text("not copied")
        with contextlib.redirect_stdout(io.StringIO()):
            assets.place(str(checkout), str(site))
        self.assertEqual((site / "assets/figures/a.jpg").read_bytes(), b"jpg")
        self.assertFalse((site / "README.md").exists())
        self.assertEqual(assets.missing(str(repo), str(site)), [])
        with self.assertRaises(SystemExit):  # a file in both places
            assets.place(str(checkout), str(site))

    def test_lock_must_be_a_full_commit_id(self):
        (self.root / assets.LOCK).write_text("abc123\n")
        with self.assertRaises(SystemExit):
            assets.read_lock(str(self.root))
        (self.root / assets.LOCK).write_text("0" * 40 + "\n")
        self.assertEqual(assets.read_lock(str(self.root)), "0" * 40)

    def test_pinned_commit_has_every_asset_the_pages_name(self):
        sha = assets.read_lock(str(REPO))
        try:
            git("cat-file", "-e", f"{sha}^{{commit}}", cwd=REPO)
        except subprocess.CalledProcessError:
            self.skipTest("the pinned assets-only commit isn't fetched (git fetch origin assets-only)")
        have = set(git("ls-tree", "-r", "--name-only", sha, "--", "assets", cwd=REPO).split())
        have |= set(git("ls-files", "--", "assets", cwd=REPO).split())
        for page in assets.repo_pages(str(REPO)):
            for rel in assets.asset_refs(page, str(REPO)):
                self.assertIn(rel, have, f"{Path(page).relative_to(REPO)} names {rel}")


if __name__ == "__main__":
    unittest.main()
