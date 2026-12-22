# Previews manifest (`previews.json`)

The previews index (`/previews/`) lists every hidden preview build on tonyxtyan.github.io: builds of
branches named `claude/dev`, `claude/dev/<name>` or `dev/<name>` that a project's deploy publishes under its
site. They are found from each repository's branches, private ones included, with no setup: the build of branch
`dev/new-ui` is expected at `/<Repo>/dev-new-ui/` (the branch name with `/` turned into `-`), and it is listed
once that address loads. A site can also publish a manifest, `previews.json`, to label its previews, list ones at
other paths, or mark itself or a preview private.

The machine-readable schema is [`previews-manifest.schema.json`](previews-manifest.schema.json).

## Where it lives

At the root of the project's Pages site, written by its own deploy:

    https://tonyxtyan.github.io/<Repo>/previews.json

## Format

```json
{
  "schema": 1,
  "generated": "2026-12-16 00:40 UTC",
  "previews": [
    {
      "path": "dev-lensed-sky-2026-12-16/",
      "branch": "dev/lensed-sky-2026-12-16",
      "sha": "abc1234",
      "label": "Lensed sky",
      "visibility": "public"
    }
  ]
}
```

| Field | Required | Meaning |
| --- | --- | --- |
| `schema` | no | Format version. `1` today; a reader skips a manifest with a version it doesn't know. |
| `discovery` | no | Use `"manifest"` to list only the supplied entries on both indexes. For a single scene library set its path to `"./"`. Old branch URLs can then redirect to the library without appearing as separate builds. The default `"branches"` also probes branch names. |
| `generated` | no | When the deploy wrote the file. |
| `previews` | yes | One entry per published preview. |
| `previews[].path` | yes | The preview's folder, relative to the site's root, ending in `/`. No scheme, host, leading `/`, `..`, `?` or `#`. |
| `visibility` | no | `"private"` keeps the whole site off the index, branch builds included. Defaults to `"public"`. |
| `previews[].visibility` | no | `"private"` keeps this preview off the index. Defaults to `"public"`. |
| `previews[].branch` | no | The branch the preview was built from. |
| `previews[].sha` | no | Short commit hash it was built from. |
| `previews[].label` | no | A short human name. Defaults to `branch`, then `path`. |
| `pages`, `previews[].pages` | no | Pages of the site, or of one preview, to link on the hidden page only (see below). |
| `site`, `source` | no | The repository name and the `branch@sha` the deploy built from. Informational; the index does not read them. |

## What happens to each entry

The page is written at each deploy of this site (`.github/workflows/pages.yml`): on every push to `main`, by
hand ("Pages", then "Run workflow"), and after each "Commit heat map" run. Between deploys, a small script on
the page (and on the hidden page) re-reads each listed public site's `previews.json` when the page is opened and
adds any public entry the page doesn't list yet, once its page loads, marked "new since this page was built". It
reads same-site manifests only, checks paths the same way, and sets text without HTML. It can't apply the exclude
list (that stays secret), so it only covers public repositories, whose manifests are public anyway. A redeploy
lists them properly.

`tools/previews_index.py --out _site/previews/index.html --site-dir _site` finds every repository of the account
that has a Pages site, or whose site this deploy builds itself (`tools/central_build.py`; those are read from the
site folder, since they aren't live yet), gathers its previews (from its branches and its `previews.json`), and
writes the page into the deployed site only.

- A preview is listed only once its address loads.
- **Marked private** (the whole manifest, or one entry): dropped as soon as the manifest is read. It never reaches
  the page, this repository, or the Action's log.
- **Exclude list.** The repository secret `PREVIEWS_EXCLUDE` holds terms separated by commas or new lines. A
  repository whose name contains a term is skipped whole, and so is any preview whose branch, path, label or page
  mentions one, ignoring case. It is a secret so that the terms are never written in this public repository, and
  Actions masks them in logs.
- **Without the exclude list the build fails closed:** it lists the public sites with no previews at all.
- A private repository's site is listed only when it has previews.
- The log gives counts and the names of sites that list previews, nothing else.
- Nothing else is hard-coded: a new repository shows up once it has a Pages site, and its previews once they are
  published.

A private preview stays reachable to anyone who has its address, because Pages sites are public. Keep a site's own
private index (if it has one) unlinked from anywhere public; this index never links to one.

## The index page

`/previews/` is linked from the home page footer ("Previews", `rel="nofollow"`) and nowhere else (not
`sitemap.xml`). It carries `<meta name="robots" content="noindex, nofollow">`, and every link on it is
`rel="nofollow"`, so it stays out of search results. It is not in `robots.txt`, because a
crawler must fetch a page to see its `noindex`, and a `Disallow` line would print the address. Its old address, `/sites-m4q8zt/`,
redirects there. This repository is public, so anyone can open the page: everything not marked private or on the exclude list is shown.

Repositories that are private are not found by the build, because the Action's own token sees only public
repositories. To include the public previews of a private repository's site, add a fine-grained token with read-only
"Metadata" and "Contents" access as the secret `PREVIEWS_INDEX_TOKEN`; the previews pages use it only to list those
repositories and their branch names. (The same token also fetches the code of the sites this repository builds
itself, in the workflow's `fetch` job only: see the README.)

## The hidden page of every preview

A second page lists every preview build, private ones and those on the exclude list included, with a note on
each that says whether it is also on the public page. It is built by `.github/workflows/pages.yml` when the site
is published (`tools/previews_index.py --hidden _site`) and exists only in the deployed site, never in this
repository:

- Its address is `https://tonyxtyan.github.io/<path>/`, where `<path>` is the repository secret
  `PREVIEWS_HIDDEN_PATH` (16 to 128 letters, digits, `-` or `_`). Without that secret no hidden page is built.
- The build's log gives counts only, and the path is masked.
- The uploaded site is deleted right after the deploy, because a public repository's run artifacts can be
  downloaded by anyone while they are kept.
- It carries `noindex, nofollow`, sends no referrer, and nothing links to it.
- It also links the pages a manifest lists in `"pages"`: at the top level (pages of the site) and on each preview
  (pages of that build), each a relative path such as `"board.html"` or `{"path": "board.html", "label": "Board"}`.
  A page is linked once it loads. The public page doesn't show them.

This needs **Settings > Pages > Source** set to **GitHub Actions**. The site then redeploys on every push to
`main`, by hand ("Pages", then "Run workflow"), and after each "Commit heat map" run.

### Lorentzia

The public address `/Lorentzia/` serves the game’s product page. Its two free sandboxes are separate sites.
The playable build, flight library, manifest and branch previews live together under
`/<PREVIEWS_HIDDEN_PATH>/Lorentzia/`. Open the game from the hidden index. Its links are relative, so the
address stays out of the HTML. Anyone with the URL can play and download the files.

Keep the **Hidden page of every preview** step before the Pages upload, even when the secret is unset.
It splits the assembled build on every deploy, including cache hits. Only the contents of `landing/` move to
the public address. The permitted files are defined in `tools/previews_index.py`. A stale build missing that
directory or a private manifest stops the deploy. A missing or invalid secret publishes only the product page.
Run `python3 -I -m unittest discover -s tests` locally to exercise both paths with a dummy address.
