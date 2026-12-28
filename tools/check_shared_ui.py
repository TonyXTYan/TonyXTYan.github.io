#!/usr/bin/env python3
"""Verify the public, pinned presentation core and optional native vendor copy."""
import argparse
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "shared-ui/v1"


def verify(vendor=None):
    manifest = json.loads((ROOT / "manifest.json").read_text())
    assert manifest["schema"] == 1
    files = manifest["files"]
    assert set(files) == {p.name for p in ROOT.iterdir() if p.is_file()} - {"manifest.json", "README.md"}
    assert all(re.fullmatch(r"[a-z0-9-]+\.(mjs|css)", name) for name in files)
    required_adapters = set(manifest["consumer_adapters"])
    for name, expected in files.items():
        data = (ROOT / name).read_bytes()
        assert hashlib.sha256(data).hexdigest() == expected, name
        # Shared package contains only portable public code, never a staged
        # site mount, preview address, or private data inventory.
        assert not re.search(rb"/review/|chatgpt\.site|chatgpt\.com|claude\.ai", data, re.I), name
        for target in re.findall(r"(?:from|import)\s*['\"]\./([^'\"]+)['\"]", data.decode()):
            assert target in files or target in required_adapters, (name, target)
        if vendor is not None:
            assert (vendor / name).is_file() and hashlib.sha256((vendor / name).read_bytes()).hexdigest() == expected, ("vendor differs", name)
    print(f"PASS {len(files)} immutable shared presentation files; {len(required_adapters)} explicit kit adapters" + ("; exact vendored bytes" if vendor else ""))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--vendor", type=Path)
    verify(parser.parse_args().vendor)
