# assets-only

Storage only: the pictures and clips of the front page of https://tonyxtyan.github.io/, kept off `main` so that
`main` stays small. This branch has its own root and shares no history with `main`, so it can't be merged into it
by accident. Every file sits at the path it is served at: `assets/figures/chsh.svg` here is
https://tonyxtyan.github.io/assets/figures/chsh.svg on the site.

Nothing here runs: it has no workflows, so a push to it starts no
build and changes nothing on the live site.

`main` pins one commit of this branch in its `assets-only.lock`. The Pages build checks out exactly that commit
and copies its `assets/` folder into the site, and the build fails if a page on `main` names a file under
`assets/` that the pinned commit doesn't have. So the page and its pictures always change together, in one commit
on `main`.

The pictures of https://tonyxtyan.github.io/PhysicsKits/ are in `assets/kits/`.

To add or replace a picture, commit it here under `assets/figures/`, then point `assets-only.lock` on `main` at
the new commit in the same change that edits the page. `main`'s README has the steps.

Only add commits to this branch. Don't force-push or rewrite it: the commits that `main` pinned in the past have
to stay reachable, or an old `main` can't be rebuilt.
