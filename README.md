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

`404.html` sends any other casing of a project site's path (e.g. `/pencilmaps/privacy/`) to the right one, so the
paths work case-insensitively. Add a project to its `sites` list when it gets a site.

The home page is deliberately old-school: hand-written HTML with no CSS, scripts or fonts. To add a project,
copy one `<dt>`/`<dd>` pair in `index.html`, and update the "Last modified" line.

Plain static HTML; `.nojekyll` turns off Jekyll so a future `/.well-known/` folder (universal links) is served as-is.

## Commit heat map

`assets/heatmap.svg` shows commits per week for every project on the page, one row per project, all on the same weeks. `tools/heatmap.py` draws it from the project list in `index.html` and each project's public repository, using only Python and git. The GitHub Action in `.github/workflows/heatmap.yml` redraws it every Monday morning, whenever `index.html` changes, and on demand from the Actions tab, and commits it if it changed. To redraw it by hand:

    python3 tools/heatmap.py --source index.html --style classic --out assets/heatmap.svg
