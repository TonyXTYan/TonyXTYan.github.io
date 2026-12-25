"""Tests of tools/lean_map.py on two tiny made-up libraries."""
import json
import pathlib
import sys
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "tools"))
import lean_map  # noqa: E402

A, B = "a" * 40, "b" * 40
CONFIG = {
    "libraries": [{"repo": "one", "root": "One", "title": "One"}, {"repo": "two", "root": "Two", "title": "Two"}],
    "physlib": {"repo": "https://example.org/physlib"},
    "areas": {"GR": "General relativity"},
    "examples": [["One.last", "The last one"], ["One.gone", "Not there"]],
}


class LeanMapTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.libs, self.links = pathlib.Path(temp.name, "libs"), pathlib.Path(temp.name, "links")
        self.links.mkdir()
        self.counts = {}
        self.library("one", A, "One/TimeOfFlight/Far", [("One.shape", "structure"), ("One.first", "theorem"),
                                                         ("One.last", "theorem")])
        self.library("two", B, "Two/GR/Orbit", [("Two.base", "def")])
        self.edges("one", ("One.first", "One.shape", "statement"), ("One.last", "One.first", "proof"),
                   ("One.last", "One.first", "proof"), ("One.last", "Two.base", "proof"),
                   ("One.last", "Two.base", "statement"), ("One.last", "Physlib.x", "proof"),
                   ("One.last", "One.last", "proof"))
        self.edges("two")

    def library(self, repo, commit, page, names):
        docs = self.libs / repo / "docs"
        (docs / page).parent.mkdir(parents=True)
        (docs / f"{page}.md").write_text(
            "# A title\n\nModule `X`, source [`X`](X).\n\n## Overview\n\nWhat it\nis **for**.\n\n### `x`\n")
        rows = [f"{n}\t{k}\tdocs/{page}.md\t{page}.lean\tSays \"{n}\"." for n, k in names]
        (docs / "declarations.tsv").write_text("\n".join(["name\tkind\tpage\tsource\tsummary", *rows]) + "\n")
        self.counts[repo] = [commit, len(names), 0]

    def edges(self, repo, *rows):
        self.counts[repo][2] = len(rows)
        (self.links / f"{repo}-fork.tsv").write_text("name\tkind\tmodule\nPhyslib.x\tdef\tPhyslib.Some.File\n")
        self.summary()
        (self.links / f"{repo}-edges.tsv").write_text("\n".join("\t".join(r) for r in [("from", "to", "where"), *rows]) + "\n")

    def summary(self):
        rows = [f"{repo}\t{c}\tf\t{n}\t{e}" for repo, (c, n, e) in self.counts.items()]
        (self.links / "libraries.tsv").write_text(
            "\n".join(["library\tcommit\tphyslib_fork_commit\tnodes\tedges", *rows]) + "\n")

    def build(self, commits=None):
        commits = commits or {"one": A, "two": B}
        return lean_map.build(self.libs, self.links, CONFIG, commit_of=lambda repo: commits[repo.name])

    def test_links_and_measures(self):
        data = self.build()
        self.assertEqual(data["names"], ["shape", "first", "last", "base"])
        self.assertEqual(data["kinds"], "sttd")
        # each pair once; a use in the statement wins over one in the proof; nothing uses itself
        self.assertEqual(data["stated"], [[], [0], [3], []])
        self.assertEqual(data["proved"], [[], [], [1], []])
        self.assertEqual(data["depth"], [0, 1, 2, 0])
        self.assertEqual(data["below"], [0, 1, 3, 0])
        self.assertEqual(data["above"], [2, 1, 0, 1])
        self.assertEqual(data["outside"], [["Physlib.x", "Physlib.Some.File"]])
        self.assertEqual(data["outsideUses"], [[], [], [0], []])
        self.assertEqual(data["examples"], [[2, "The last one"]])
        self.assertEqual(data["physlib"]["commit"], "f")

    def test_titles(self):
        data = self.build()
        self.assertEqual([a[2] for a in data["areas"]], ["Time of flight", "General relativity"])
        self.assertEqual(data["files"][0], [0, "TimeOfFlight.Far", "A title", "What it is **for**."])
        self.assertEqual(data["summaries"][0], 'Says "One.shape".')

    def test_wrong_commit(self):
        with self.assertRaisesRegex(SystemExit, "one is checked out at bbbbbbb"):
            self.build({"one": B, "two": B})

    def test_circle(self):
        self.edges("one", ("One.first", "One.last", "proof"), ("One.last", "One.first", "proof"))
        with self.assertRaisesRegex(SystemExit, "circle"):
            self.build()

    def test_unknown_source(self):
        self.edges("one", ("One.hidden", "One.last", "proof"))
        with self.assertRaisesRegex(SystemExit, "One.hidden"):
            self.build()

    def test_unknown_target(self):
        self.edges("one", ("One.last", "Else.where", "proof"))
        with self.assertRaisesRegex(SystemExit, "Else.where"):
            self.build()

    def test_wrong_counts(self):
        for place, word in ((1, "results"), (2, "links")):
            self.counts["one"][place] += 1
            self.summary()
            with self.assertRaisesRegex(SystemExit, word):
                self.build()
            self.counts["one"][place] -= 1

    def test_dump_is_json(self):
        data = self.build()
        self.assertEqual(json.loads(lean_map.dump(data)), json.loads(json.dumps(data)))


if __name__ == "__main__":
    unittest.main()
