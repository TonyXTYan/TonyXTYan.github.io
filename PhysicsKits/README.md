# Physics Kits public catalogue

The single public hub is **`/PhysicsKits/`**. Kit homepages, labs and documentation remain native, under each kit's own published path. The catalogue has no independent simulation implementation. Preview assets are referenced at their published native locations; a missing native preview is represented by an explicit placeholder, not an invented simulation. The exact source pins, native path hashes and excerpt evidence accompanying this build are in [release.json](release.json).

## Update/release

Generate from four clean native builds, each produced from the supplied source commit, using Python 3 and lxml:

```sh
python tools/build_physics_kits.py \
  --kit QMKit=/path/to/qm/site=/path/to/qm/repo=40_character_commit \
  --kit SRKit=/path/to/sr/site=/path/to/sr/repo=40_character_commit \
  --kit GRKit=/path/to/gr/site=/path/to/gr/repo=40_character_commit \
  --kit EMKit=/path/to/em/site=/path/to/em/repo=40_character_commit
python -m unittest tests/test_physics_kits.py -v
```

The generator fails on mismatched native counts, missing canonical paths, missing media or native documentation anchors, malformed source pins, or excerpts that do not occur in the actual source lines. Update reviewed classifications and authored source history deliberately when adding cards; do not conflate suggested learning levels with official course assignments. Dates reflect designated source paths, not releases or deployment activity.

The public website is static, with no package installation necessary at runtime. New native outputs must be deployed and checked at their production routes before this hub is deployed. Native versioned font and live-preview module paths depend on those outputs. Do not substitute private preview paths. Root aliases use client-side redirects with query and hash preservation (not HTTP 301); unknown suffixes remain 404. Explicit singular redirects are static pages; lowercase and mixed-case aliases (including /physicskits/) use the root 404 so the repository remains safely check-outable on case-insensitive filesystems. The only genuinely blocked preview assets are marked on their own records.

The UI borrows the existing tested kit catalogue and uses the native project's [MIT license](ui/LICENSE); CMU Sans license and binary assets remain hosted in QMKit's versioned shared asset directory.
