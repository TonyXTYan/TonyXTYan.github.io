# tonyxtyan.github.io

GitHub Pages user site, served at https://tonyxtyan.github.io/.

| Path | Purpose |
| --- | --- |
| `/` | Home: a list of projects, written by hand in `index.html` |
| `/AIP2026/` | Short address that forwards to `/Better-Timetable-for-AIP-2026/` |
| `/Better-Timetable-for-AIP-2026/` | AIP Congress 2026 timetable, published from that repo |
| `/PencilMaps/` | PencilMaps app page and manual, built here by `pages.yml` from the PencilMaps repo's `site/` and `manual/` |
| `/PencilMaps/support/` | App Store support URL |
| `/PencilMaps/privacy/` | App Store privacy policy URL |
| `/HeLabCore/` | HeLab's manual, published from the public HeLabCore repo |
| `/HeLab/` | Old address: `404.html` forwards it to `/HeLabCore/` (the HeLab repo is private now) |
| `/SRKit/` | SRKit's landing page and documentation, published from the SRKit repo (GitHub Pages, Actions) |
| `/demo_SRKit_Navigator/` | The Relativistic Navigator, published from that repo |
| `/SpaceCockpit/` | Vector flight playground, built from the private SpaceCockpit repo’s `claude/dev` branch |
| `/demo_SRKit_first_person/` | SRKit first-person demo, built here by `pages.yml` from that repo's `claude/dev` (below) |
| `/demo_GRKit_first_person/` | GRKit first-person demo with single and binary black holes, built from `claude/dev` |
| `/AIP26_DIST/` | Copied here by `pages.yml` from that repo's default branch as it is (below) |
| `/QMKit/`, `/QMKit/lab/<name>/` | QMKit's labs, a grid and a page for each; the old addresses under `/QMKit/demo/` and `/QMKit/demos/` forward to them; published from the QMKit repo (GitHub Pages, Actions) |
| `/physlib_Extensions/` | Eight Lean physics libraries, published by [physlib_Extensions](https://github.com/TonyXTYan/physlib_Extensions) |
| `/lean/`, `/lean/map/` | Compatibility links to the project overview and theorem map |
| `/PhysicsKits/` | Every lab of the kits on one page, published from the [PhysicsKits](https://github.com/TonyXTYan/PhysicsKits) repo (GitHub Pages, Actions); `404.html` forwards `/PhysicKit/`, `/PhysicsKit/` and `/PhysicKits/` to it |
| `/previews/` | Index of preview builds, written at each deploy (below) |
| `/Apple-Silicon-Pareto-Frontier/` | Apple Silicon work per joule, published from that repo |
| `/TeXCast/` | TeXCast examples (demo, sample talk, sample article), published from the TeXCast repo (GitHub Pages, Actions) |
| `/ThoughtGauge/` | How much a language model must be told to rebuild a paper, published from that repo |

## Search engines and the overall index

`robots.txt` is read only here, at the domain root, so it names the sitemap of every project site that has one
(each project site's `sitemap.xml` may list only pages under its own folder). The root `sitemap.xml` lists this
repo's own pages; redraw it with `python3 -I tools/sitemap.py . https://tonyxtyan.github.io/ --exclude 'tools/*' --exclude 'assets/*' --exclude 'docs/*'`
after adding a page.

`/previews/` is a noindex page, linked only from the home page footer (rel="nofollow"), listing every Pages site of the account and its
public dev previews. `.github/workflows/pages.yml` writes it at each deploy with `tools/previews_index.py`, which finds
the sites itself and reads each one's `previews.json`, so it is never stored in this repository. Entries marked private
never reach the page, this repository or the Action's log. (`sites-m4q8zt/` is its old address and now only redirects
there.) The manifest format, for other repositories to follow, is [`docs/previews-manifest.md`](docs/previews-manifest.md).

## Sites built here

Some sites are built into this site by `pages.yml`, so their repositories need no separate Pages deployments:

- PencilMaps' public site: the workflow checks out only `site/` and `manual/` and builds the manual with MkDocs.
- `demo_SRKit_first_person`, `demo_GRKit_first_person` and `SpaceCockpit` (private repositories with public sites), along with the private repositories named in the
  secret `PREVIEWS_EXCLUDE` that have a `.github/workflows/pages.yml` on `claude/dev`: `tools/central_build.py`
  runs the steps of that workflow's `build` job, from the `claude/dev` branch (its `dev/*` preview branches are
  fetched too, for the site's own preview builds), and puts the result at `/<repository name>/`.
  Both first-person demos package a single scene library. Their manifests use `"discovery": "manifest"` to keep
  the legacy branch redirects out of both indexes.
- `AIP26_DIST`: its default branch, copied as it is.

The workflow runs on a push to `main`, by hand ("Pages", then "Run workflow") and after each "Commit heat map" run;
a push to one of those repositories does not start it, so run it by hand to publish their new `claude/dev`. A site
whose branches haven't moved since the last build is reused from an encrypted cache instead of being rebuilt.

The work is split over three jobs so that no code from those repositories runs where a credential is: `fetch`
(holds the read-only token, runs none of their code) copies what each build reads; `build` (no token, and no secret
in the steps that run their code) builds from those copies, with git pointed at them; `pages` puts the site
together. The private repositories' names are secret: each job masks them, the script prints only counts and site
numbers, and each build's own output goes to a file on the runner, not the log. If any site fails, the run fails and
the live site stays as it is. The sites' own Pages must be off (Settings > Pages > Deploy from a branch, branch
None), or GitHub serves their own site at the same address.

Repository secrets, by role:

| Secret | Role |
| --- | --- |
| `PREVIEWS_INDEX_TOKEN` | Fine-grained, read-only ("Metadata" and "Contents"): fetches the code of the sites built here and lets the previews pages list private repositories and their branches |
| `PREVIEWS_EXCLUDE` | Terms kept off the public previews page; its private repository names are also the private sites to build |
| `PREVIEWS_TRANSFER_KEY` | Encrypts and signs what passes between the three jobs |
| `PREVIEWS_CACHE_KEY` | Encrypts and signs the cache of built sites (the `build` job never has it) |
| `PREVIEWS_HIDDEN_PATH` | Address of the hidden page of every preview ([`docs/previews-manifest.md`](docs/previews-manifest.md)) |

## Other files

`404.html` sends any other casing of a project site's path (e.g. `/pencilmaps/privacy/`) to the right one, so the
paths work case-insensitively. Add a project to its `sites` list when it gets a site, but only paths that are
already public: the list is in a public file, so sites kept unlisted stay out of it.

The home page is hand-written HTML in `index.html`. It has the two styles of the kits' pages, Modern and Academic, with
the same menu behind the circle, and a visitor's choice there holds on the kits' and the Lean sites too.

| File | What it is |
| --- | --- |
| `home/kits.css`, `home/look.js` | The kits' own style sheet and menu, from the branch `labs-shared`. Each says which commit it is from. Never edited here: `git fetch origin labs-shared`, then `node tools/home_look.mjs` |
| `home/home.css` | What this page adds: a row for each project, a cell for each kit, and both of them in Academic |
| `home/clips.js` | Plays the clips while they are on screen, unless the reader asks for less motion or to save data |

To add a project, copy one `<article>` and update the "Last modified" line. On a row's pictures, `--r` is each one's width
over its height, `--n` how many there are and `--sum` the sum of their `--r`, which is how they come out equally high. To
change the lab that a kit features, change the address, the picture and the title in the kit's `<li>`. A picture that has a
dark and a light version is there twice, with `when-dark` and `when-light`.

The theorem map and the falling tower under Physics in Lean were drawn by the theorem explorer's own code. The pictures of
the labs are the kits' own, from the `assets-only` branch of each.

Plain static files with no build step; `.nojekyll` turns off Jekyll so a future `/.well-known/` folder (universal links) is served as-is.

## Pictures and clips

The front page's pictures and clips are not on `main`. They live on the branch `assets-only`, which has its own
root (no history shared with `main`, so it can't be merged by accident) and holds nothing but `assets/figures/`
and a README. `main` pins one commit of that branch in `assets-only.lock`. The `pages` job checks out exactly that
commit and copies its `assets/` folder into the site, at the same addresses (`assets/figures/chsh.svg` is
https://tonyxtyan.github.io/assets/figures/chsh.svg), then fails if any page of this repository names a file under
`assets/` that isn't there. A push to `assets-only` starts no build and changes nothing live until `main`'s lock
points at it, so the page and its pictures always change together. `tools/site_assets.py` does the placing and
the check.

To add or replace a picture:

    git fetch origin assets-only
    git worktree add ../io-assets assets-only            # once; later just git -C ../io-assets pull
    cp new-picture.jpg ../io-assets/assets/figures/
    git -C ../io-assets add assets/figures/new-picture.jpg
    git -C ../io-assets commit -m "New picture for the front page"
    git -C ../io-assets push origin assets-only
    git -C ../io-assets rev-parse HEAD > assets-only.lock
    # edit index.html, then commit it together with assets-only.lock and push to main

Only add commits to `assets-only`; never force-push or rewrite it, because `main`'s older pins must stay
reachable. To preview the page locally with its pictures, put a copy in place (ignored by `.gitignore`):

    git fetch origin assets-only
    git archive "$(cat assets-only.lock)" assets/figures | tar -x

`python3 -m pytest tests` checks that the pinned commit has every file the pages name (it skips that check when
the commit isn't fetched), and `node --test tests/*.test.*` that `home/` still has what `labs-shared` had at the commit it names.

## Theorem map

The [project repository](https://github.com/TonyXTYan/physlib_Extensions) owns the
[theorem explorer](https://tonyxtyan.github.io/physlib_Extensions/explorer/) (once called the theorem map), its snapshot, notices and tests.
These old entry points forward the query string and fragment so saved links still select the right result.
The portfolio keeps the original scripts, style sheet, data and licence notices at their old URLs
for open tabs and direct data readers. This includes the four-library export at `/lean/map/data.json`.
The project site publishes future snapshot updates.

## Commit heat map

`assets/heatmap.svg` is a commit heat map: commits per week for every project on the page, one row per project, all on the same weeks. `tools/heatmap.py` draws it from the project list in `index.html` and each project's public repository, using only Python and git. It is not shown on the page for now. The GitHub Action in `.github/workflows/heatmap.yml` redraws and commits it when run by hand from the Actions tab; its comments say how to put it back on a weekly schedule. To show it, add an `<img src="assets/heatmap.svg">` to the page. To redraw it by hand:

    python3 tools/heatmap.py --source index.html --style classic --out assets/heatmap.svg
