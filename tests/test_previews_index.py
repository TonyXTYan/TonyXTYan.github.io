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

    def render(self, hidden=False, exclude="excluded", fixture="fixture-folder-1234"):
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
        if fixture:
            self.assertNotIn(fixture, log.getvalue())
        self.assertNotIn("OtherDemo", log.getvalue())
        return dest.read_text() if dest.is_file() else None

    def stage_game(self):
        self.listing.write_text(json.dumps([{"name": "Lorentzia", "private": True}]))
        game = self.root / "Lorentzia"
        (game / "landing/media").mkdir(parents=True)
        (game / "landing/index.html").write_text("Product")
        (game / "landing/media/clip.mp4").write_bytes(b"clip")
        (game / "index.html").write_text("Game")
        (game / "main.js").write_text("play()")
        (game / "flight-library.html").write_text("Library")
        (game / "dev-old").mkdir()
        (game / "dev-old/index.html").write_text("Old game")
        (game / "previews.json").write_text(json.dumps({
            "schema": 1, "visibility": "private", "previews": [{"path": "dev-old/"}],
            "pages": [{"path": "flight-library.html", "label": "Flight library"}],
        }))
        return game

    def test_game_lives_only_beside_hidden_index(self):
        game = self.stage_game()
        public = self.render()
        with patch.object(index, "preview_branches", return_value=["dev/old"]):
            hidden = self.render(True)
        self.assertNotIn("Lorentzia", public)
        self.assertNotIn("fixture-folder-1234", public + hidden)
        self.assertIn('href="./Lorentzia/"', hidden)
        self.assertIn('href="./Lorentzia/flight-library.html"', hidden)
        self.assertIn('href="./Lorentzia/dev-old/"', hidden)
        self.assertIn("hidden only", hidden)
        self.assertEqual({p.name for p in game.iterdir()}, {"index.html", "media"})
        self.assertEqual((game / "index.html").read_text(), "Product")
        self.assertEqual((game / "media/clip.mp4").read_bytes(), b"clip")
        preview = self.root / "fixture-folder-1234/Lorentzia"
        self.assertEqual((preview / "index.html").read_text(), "Game")
        self.assertTrue((preview / "main.js").is_file())
        self.assertTrue((preview / "previews.json").is_file())
        self.assertFalse((preview / "landing").exists())

    def test_missing_hidden_path_keeps_only_the_landing(self):
        game = self.stage_game()
        self.assertIsNone(self.render(True, fixture=""))
        self.assertEqual({p.name for p in game.iterdir()}, {"index.html", "media"})
        self.assertFalse(list(self.root.rglob("main.js")))

    def test_invalid_hidden_path_keeps_only_the_landing(self):
        game = self.stage_game()
        self.assertIsNone(self.render(True, fixture="malformed/fixture"))
        self.assertEqual((game / "index.html").read_text(), "Product")
        self.assertFalse(list(self.root.rglob("main.js")))

    def test_stale_game_or_unsafe_landing_stops_deploy(self):
        game = self.stage_game()
        (game / "landing/media/main.js").touch()
        with self.assertRaises(SystemExit):
            self.render(True)
        (game / "landing").rename(game / "wrong")
        with self.assertRaises(SystemExit):
            self.render(True)

    def test_public_game_manifest_stops_deploy(self):
        game = self.stage_game()
        (game / "previews.json").write_text('{"visibility":"public","previews":[]}')
        with self.assertRaises(SystemExit):
            self.render(True)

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
