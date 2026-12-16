# Previews manifest (`previews.json`)

Each project site on tonyxtyan.github.io can list its dev previews (builds of branches such as `claude/dev` or
`dev/<name>-<date>`) in one file, so that this repository can gather them into one index. It is opt-in: a
site with no manifest is simply listed without previews.

The machine-readable schema is [`previews-manifest.schema.json`](previews-manifest.schema.json).

## Where it lives

At the root of the project's Pages site, written by its own deploy:

    https://tonyxtyan.github.io/<Repo>/previews.json

## Format

```json
{
  "schema": 1,
  "generated": "2026-12-16T00:40:00Z",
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
| `generated` | no | When the deploy wrote the file (ISO 8601). |
| `previews` | yes | One entry per published preview. |
| `previews[].path` | yes | The preview's folder, relative to the site's root, ending in `/`. No scheme, host, leading `/`, `..`, `?` or `#`. |
| `previews[].visibility` | yes | `"public"` or `"private"`. **Anything other than exactly `"public"`, or a missing field, counts as private.** |
| `previews[].branch` | no | The branch the preview was built from. |
| `previews[].sha` | no | Short commit hash it was built from. |
| `previews[].label` | no | A short human name. Defaults to `branch`, then `path`. |

## What happens to each entry

The build has no schedule: it runs when started by hand from the Actions tab ("Previews index", then "Run
workflow") and when the script or the workflow changes on `main`. Run it after a site publishes new previews.


`tools/previews_index.py`, run by `.github/workflows/previews-index.yml`, finds every public repository
of the account that has a Pages site, reads each site's `previews.json`, and writes `sites-m4q8zt/index.html`.

- **Public entries** are listed on that page with a link, and marked missing if the link doesn't load.
- **Private entries** are dropped as soon as the manifest is read. They never reach the page, this repository, or the
  Action's log: the log gives counts and the names of sites that have public previews, nothing else.
- A **private repository's** site is listed only if its manifest has at least one public entry, so the page never
  names a private repository that hasn't opted in.
- Nothing is hard-coded: a new repository shows up once it has a Pages site, and its previews once it publishes a
  manifest.

A private preview stays reachable to anyone who has its address, because Pages sites are public. Keep a site's own
private index (if it has one) unlinked from anywhere public; this index never links to one.

## The index page

`/sites-m4q8zt/` is linked from the home page footer ("Previews", `rel="nofollow"`) and nowhere else (not
`sitemap.xml`). It carries `<meta name="robots" content="noindex, nofollow">`, and every link on it is
`rel="nofollow"`, so it stays out of search results. It is not in `robots.txt`, because a
crawler must fetch a page to see its `noindex`, and a `Disallow` line would print the address. This repository is
public, so anyone can open the page: list only previews that are fine to show.

Repositories that are private are not found by the build, because the Action's own token sees only public
repositories. To include the public previews of a private repository's site, add a fine-grained token with read-only
"Metadata" access to all repositories as the secret `PREVIEWS_INDEX_TOKEN`; the build uses it to list repositories
only.
