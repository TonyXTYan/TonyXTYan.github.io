"""The heat map reads the list of projects off the front page."""

import importlib.util
from pathlib import Path
import unittest

REPO = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("heatmap", REPO / "tools" / "heatmap.py")
heatmap = importlib.util.module_from_spec(spec)
spec.loader.exec_module(heatmap)


class HeatmapTests(unittest.TestCase):
    def test_finds_projects_and_kits(self):
        found = heatmap.projects(str(REPO / "index.html"))
        self.assertIn(("CHSH Game", "CHSH-Game"), found)
        self.assertIn(("SR Kit", "SRKit"), found)
        text = (REPO / "index.html").read_text(encoding="utf-8")
        self.assertEqual(sum(f'data-kit="{repo}"' in text for _, repo in found), text.count("<li data-kit="))


if __name__ == "__main__":
    unittest.main()
