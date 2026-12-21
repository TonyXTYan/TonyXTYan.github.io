"""Exercise both index builders entirely from temporary local sites."""

import contextlib
import importlib.util
import io
import json
import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

source = Path(__file__).resolve().parents[1] / "tools" / "previews_index.py"
spec = importlib.util.spec_from_file_location("previews_index", source)
index = importlib.util.module_from_spec(spec)
spec.loader.exec_module(index)


class PreviewIndexTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.listing = self.root / "repos.json"
        self.listing.write_text(json.dumps([{"name": name, "private": True}
                                           for name in ("PublicDemo", "OtherDemo")]))
        for name in ("PublicDemo", "OtherDemo"):
            folder = self.root / name
            (folder / "dev-old").mkdir(parents=True)
            (folder / "index.html").write_text("Start flight")
            (folder / "dev-old" / "index.html").write_text("Old redirect")
            (folder / "second.html").write_text("Other scene")
            (folder / "previews.json").write_text(json.dumps({
                "schema": 1, "discovery": "manifest",
                "visibility": "public" if name == "PublicDemo" else "private",
                "previews": [{"path": "./", "label": name + " library"}],
                "pages": [{"path": "second.html", "label": "Second scene"}],
            }))

    def render(self, hidden=False, exclude="excluded"):
        fixture = "fixture-folder-1234"
        dest = self.root / (fixture if hidden else "previews") / "index.html"
        args = ["index", "--repos-file", str(self.listing), "--owner", "Example"]
        args.extend(["--hidden", str(self.root)] if hidden else
                    ["--site-dir", str(self.root), "--out", str(dest)])
        env = {"PREVIEWS_INDEX_TOKEN": "unit-test", "PREVIEWS_EXCLUDE": exclude,
               "PREVIEWS_HIDDEN_PATH": fixture}
        with patch.dict(os.environ, env, clear=True), patch.object(sys, "argv", args), \
                patch.object(index, "request", side_effect=AssertionError("Unexpected network request")), \
                contextlib.redirect_stdout(io.StringIO()) as log:
            index.main()
        self.assertNotIn(fixture, log.getvalue())
        self.assertNotIn("OtherDemo", log.getvalue())
        return dest.read_text()

    def test_only_library_survives_and_visibility_is_preserved(self):
        with patch.object(index, "preview_branches", side_effect=AssertionError("Unexpected discovery")):
            public, hidden = self.render(), self.render(True)
        for page in (public, hidden):
            self.assertEqual(page.count(">PublicDemo library<"), 1)
            self.assertNotIn("dev-old/", page)
            self.assertNotIn("/./", page)
        self.assertNotIn("OtherDemo", public)
        self.assertNotIn("second.html", public)
        self.assertEqual(hidden.count(">OtherDemo library<"), 1)
        self.assertIn("OtherDemo/second.html", hidden)

    def test_exclusion_rules_still_apply(self):
        self.assertNotIn("PublicDemo", self.render(exclude=""))
        self.assertNotIn("PublicDemo", self.render(exclude="Start flight"))

    def test_default_discovery_still_probes_branches(self):
        (self.root / "PublicDemo" / "previews.json").write_text('{"previews":[]}')
        with patch.object(index, "preview_branches", return_value=["dev/old"]) as probe:
            for page in (self.render(), self.render(True)):
                self.assertIn("PublicDemo/dev-old/", page)
                self.assertNotIn("OtherDemo/dev-old/", page)
        self.assertEqual(probe.call_count, 2)


if __name__ == "__main__":
    unittest.main()
