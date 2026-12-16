# tonyxtyan.github.io

GitHub Pages user site, served at https://tonyxtyan.github.io/.

| Path | Purpose |
| --- | --- |
| `/` | Home: a list of projects, written by hand in `index.html` |
| `/PencilMaps/` | PencilMaps app page, published from the PencilMaps repo's `site/` (GitHub Pages, Actions) |
| `/PencilMaps/support/` | App Store support URL |
| `/PencilMaps/privacy/` | App Store privacy policy URL |
| `/HeLab/` | Published from the HeLab repo's `gh-pages` branch |
| `/SRKit/` | The Relativistic Navigator, published from the SRKit repo (GitHub Pages, Actions) |
| `/Apple-Silicon-Pareto-Frontier/` | Apple Silicon work per joule, published from that repo |
| `/TeXCast/` | TeXCast examples (demo, sample talk, sample article), published from the TeXCast repo (GitHub Pages, Actions) |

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

PencilMaps' public site and the private sites are built into this site too, by `pages.yml` (`tools/central_build.py` for the private ones, each with its own repository's build steps), so those repositories use no Actions of their own. Their build steps run in a job with no token: a separate job fetches their code first, and the hand-over between jobs is encrypted with the secret `PREVIEWS_TRANSFER_KEY`. Unchanged sites are reused from an encrypted cache (secret `PREVIEWS_CACHE_KEY`). Their Pages must be off (Settings > Pages > Deploy from a branch, branch None), or GitHub serves their own site at the same address.

`404.html` sends any other casing of a project site's path (e.g. `/pencilmaps/privacy/`) to the right one, so the
paths work case-insensitively. Add a project to its `sites` list when it gets a site.

The home page is deliberately old-school: hand-written HTML with no CSS, scripts or fonts. To add a project,
copy one `<dt>`/`<dd>` pair in `index.html`, and update the "Last modified" line.

Plain static HTML; `.nojekyll` turns off Jekyll so a future `/.well-known/` folder (universal links) is served as-is.

## Commit heat map

`assets/heatmap.svg` is a commit heat map: commits per week for every project on the page, one row per project, all on the same weeks. `tools/heatmap.py` draws it from the project list in `index.html` and each project's public repository, using only Python and git. It is not shown on the page for now. The GitHub Action in `.github/workflows/heatmap.yml` redraws and commits it when run by hand from the Actions tab; its comments say how to put it back on a weekly schedule. To show it, add an `<img src="assets/heatmap.svg">` to the page. To redraw it by hand:

    python3 tools/heatmap.py --source index.html --style classic --out assets/heatmap.svg
