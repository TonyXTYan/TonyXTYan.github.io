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
repo's own pages; redraw it with `python3 -I tools/sitemap.py . https://tonyxtyan.github.io/ --exclude 'tools/*' --exclude 'assets/*'`
after adding a page.

`sites-m4q8zt/` is an unlisted page (noindex, nothing links to it) that lists every site on the domain with its
pages, read live from each site's `sitemap.xml`, and its previews, from each site's `previews.json`, and marks each
link live or missing. The sites are listed in `sites-m4q8zt/sites.json`. A site that keeps its own unlisted preview
index (`previewIndex` in `sites.json`) is linked through that index only, under a generic label, so none of its
previews is named in this public repository.

`404.html` sends any other casing of a project site's path (e.g. `/pencilmaps/privacy/`) to the right one, so the
paths work case-insensitively. Add a project to its `sites` list when it gets a site.

The home page is deliberately old-school: hand-written HTML with no CSS, scripts or fonts. To add a project,
copy one `<dt>`/`<dd>` pair in `index.html`, and update the "Last modified" line.

Plain static HTML; `.nojekyll` turns off Jekyll so a future `/.well-known/` folder (universal links) is served as-is.

## Commit heat map

`assets/heatmap.svg` is a commit heat map: commits per week for every project on the page, one row per project, all on the same weeks. `tools/heatmap.py` draws it from the project list in `index.html` and each project's public repository, using only Python and git. It is not shown on the page for now. The GitHub Action in `.github/workflows/heatmap.yml` redraws and commits it when run by hand from the Actions tab; its comments say how to put it back on a weekly schedule. To show it, add an `<img src="assets/heatmap.svg">` to the page. To redraw it by hand:

    python3 tools/heatmap.py --source index.html --style classic --out assets/heatmap.svg
