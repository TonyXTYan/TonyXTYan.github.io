# labs-shared

What the lab pages of [SRKit](https://github.com/TonyXTYan/SRKit), [GRKit](https://github.com/TonyXTYan/GRKit) and
[QMKit](https://github.com/TonyXTYan/QMKit) are to have in common: their styles, and the page code that builds controls and pages.
The physics stays in the kits.

**Stage 0 baseline preparation is authorized.** The kits take the page files in `pages/` from here, each at a commit that it names, so nothing here changes a live site by itself.

- [PLAN.md](PLAN.md): what is wanted. Start here.
- [BUILD.md](BUILD.md): how it gets built, in stages, and what has to be decided first.
- [LABS.md](LABS.md): area, level, tags and related labs proposed for every lab.
- [AUDIT.md](AUDIT.md): what was found in the labs as they are.
- [GRAPHICS.md](GRAPHICS.md): shared scientific rendering contract.
- [CLAIMS.md](CLAIMS.md): evidence and documentation integration contract.
- [pages/](pages/README.md): the shared parts of every page, as built: the bar over a lab, the list of labs, related labs and the row of kits.
- `handoff/`: what is to be mended inside the labs afterwards, for [QMKit](handoff/QMKit.md), [SRKit](handoff/SRKit.md) and [GRKit](handoff/GRKit.md).

This branch has its own root and shares no history with `main`, so it can't be merged into it by accident. A push to it runs only the
small check below. It starts no build of the site and changes nothing on https://tonyxtyan.github.io/.

## How a kit will pin it

As `main` pins its pictures on the branch `assets-only`: one file in the kit, `labs-shared.lock`, will hold the full hash of one commit
of this branch, and the kit's build will take the shared files from exactly that commit. A push here then changes no kit. A kit moves
to a newer version by a change of its lock file, tried by the kit's own tests like any other change.

## The check

`.github/workflows/check.yml` runs `tools/check.py` on every push to this branch. It fails if

- the branch shares history with `main`, or a push has rewritten it
- a file is missing, or is of a kind that doesn't belong here yet
- a link in the Markdown leads to no file here, or to a repository other than the public ones that it lists
- a file or a commit message has an email address, a path on somebody's computer, a link to a chat, or what looks like a key

To run it by hand: `python3 -I tools/check.py`. The workflow also runs the tests of the pages and tools: `node --test pages/*.test.mjs tools/*.test.mjs`.

`node tools/devices.mjs` tests every lab of the kits on this Mac's Chrome and Safari and on a phone or tablet that hangs on its cable. The top of the file says how.

Only add commits to this branch. Don't force-push or rewrite it: the commits that kits pin have to stay reachable.
