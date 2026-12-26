# Documentation style contract

Status: proposed for the documentation adoption stage. No production switch or physics/proof changes. Companion to [PLAN.md](PLAN.md), [GRAPHICS.md](GRAPHICS.md), and [CLAIMS.md](CLAIMS.md).

## Goals

One familiar experience across the Physics Kits, without flattening different scientific models into one textbook or replacing the existing build systems. Source Markdown stays useful on GitHub and offline. Generated API pages and Lean documentation retain their original builders and stable URLs. Inventory each actual builder; do not assume that every Lean site uses doc-gen4.

## 1. Shared information architecture

Each kit should have a concise README with the following sections (omit genuinely inapplicable sections rather than inventing content):

1. Purpose, current release/status, license and primary docs/labs links.
2. Quick start: minimal working example for each actually supported binding; link to fuller examples.
3. Capabilities and boundaries: physical model, units/conventions, model limitations.
4. Installation/build/test commands, prerequisites and supported platforms.
5. Reproducibility and evidence: links to numerical tests, oracle/reference comparisons, formal coverage and known gaps.
6. Source layout, contribution and license/credits.

A documentation landing page should link to Learning, Lab guide, API/reference, Units/conventions, Validation and proofs, Examples, and release/version info as applicable. Preserve old routes and anchors or provide redirects, not a link-breaking rewrite.

A lab guide should consistently explain: what you can see and try; physical model and assumptions; what each control/reading means with units; how the computation maps to the model/API; validation and limits; related lab, source and evidence links. Short introductory guides and advanced reference pages can coexist. Do not restate a long derivation mechanically in every lab.

## 2. Visual system

- Share Modern and Academic typography, system/light/dark/high-contrast appearance preferences and the semantic scientific graphics palette. Optima when installed locally, licensed CMU Sans fallback for prose; system controls, tabular/monospace numeric readouts, LaTeX-style math. Do not redistribute proprietary Optima.
- Stable document header and breadcrumb; visible kit selection, page/table-of-contents navigation, search where supported, readable code/math, accessible copy and anchors. Desktop side navigation and mobile disclosure; no horizontal scroll except for legitimately wide tables/code/equations.
- Use shared tokens for headings, links, code blocks, tables, figure captions, warning/note blocks and evidence cards. Let each kit choose its own intro, figures and physical colour semantics. An observational sky stays appropriately dark even in light appearance; ordinary diagrams can follow the page.
- Preserve accessible rendered math and original TeX/MathML; current kit and Lean-documentation math engines can remain. Do not mandate rewriting every equation or font in native canvas.
- Prefer inline SVG or existing scientific figure output; use shared graphics vocabulary and descriptive alternatives. Caption describes what the image shows, not an unsupported claim.

## 3. Evidence and documentation generation

[CLAIMS.md](CLAIMS.md) is authoritative for evidence. Use one minimal schema to link a scoped model claim to its source API, version, model assumptions, numerical test/reference and formal theorem (when available). Keep evidence distinctions explicit: formula theorem vs executable algorithm proof vs numerical comparison vs visual demonstration; state precision/tolerance, units, exact head and limits. Never infer that an entire lab is proved from one theorem, or that a proof of exact arithmetic certifies floating-point code. Existing Lean coverage files and oracle/test reports are the inputs; generate backlinks or compact summaries rather than duplicating their content manually.

The existing Lean documentation generator retains its own output, theorem statements, assumptions, declaration links and pinned compiler/version. The shared stylesheet wraps it; do not replace the generator. Add non-invasive optional evidence links from kit docs to the compiled theorem index. For a proof that cannot be compiled in the current environment, label that limitation.

## 4. Agent guidance

Keep AGENTS.md concise: one line pointing to this kit's detailed documentation contract, e.g. “Follow [documentation and evidence conventions](docs/documentation-style.md) for scientific explanations, units, examples, citations and validation.” Local contract pins this shared specification and records kit-specific exceptions. When an API/model/default changes, the same PR updates relevant guide, example, coverage or claims; avoid stale copied status counts.

## 5. Adoption and acceptance

1. Inventory existing doc builders, sources, routes, font/math assets and examples. Establish exact frozen baselines and check links and code examples. Keep access-restricted sources private.
2. Pilot on SRKit and GRKit review branches after the lab UI gate; compare one learning page, API reference, lab guide and proof/evidence page per kit. Separate docs-only changes from physics changes. Trial CSS with existing doc-gen output separately.
3. Check modern/academic light/dark, keyboard navigation, 390px/desktop and large text, copyable code/equations, stable URLs, offline use where currently supported, source links, current API signatures and claims/proof metadata. Generate tests for missing headings, broken links, invalid references and stale examples; distinguish unrun compile/backend tests.
4. Get review before production switch; then adopt per kit in batches. Do not add a new hosted CI requirement for private kits or publish private evidence. Use the existing local validation path and record results with commit-pinned milestones.


## 6. A separate PhysLib reference style

Apply a coherent second visual profile to the related `physlib_*` Lean repositories (QuantumMechanics, QuantumOptics, Relativity, ColdAtoms, StatisticalMechanics, Electromagnetism; inventory future siblings and the umbrella project's scope). Do not assume the upstream/community `physlib` fork is ours to redesign. It remains a dependency/reference unless its owner chooses to adopt the style.

The PhysLib sites are reference libraries, not simulation workbenches. Use compact module/theorem navigation, declaration search, mathematical statements, source and import links, assumptions, notation and exact theorem names as first-class content. Keep a distinct proof-reference header/sidebar and dense readable theorem pages. Share font/palette/appearance/accessibility tokens and evidence backlink format with the Physics Kits, not their card/gallery or lab-control UI. Maintain both the existing `scripts/AgentDocs.lean` generator and the pinned doc-gen4 site pipeline, anchors, original Lean/Mathlib version, source URLs and theorem declarations; add a scoped stylesheet and small metadata extensions only. README structure: scientific scope, what is proved, what is assumed/not proved, module index, dependencies, checking instructions and axiom audit, links to related projects. No claim of theorem coverage without the pinned exact source and machine check.

Pilot the reference stylesheet on ColdAtoms' existing generated pages with an unchanged proof tree, then check another library with different modules (e.g. Relativity) before rolling it out to the rest. Test theorem links, search, code/math rendering, assumption display, module navigation, light/dark/system, responsive/reduced-motion and accessibility; compare the original declaration index and links byte-for-byte apart from intentional presentation assets. Keep all current proof compilation and axiom gates. Cross-link a kit's scoped claims to pinned declarations, but preserve distinct numerical versus formal evidence. The six public siblings currently share a two-layer toolchain: custom `scripts/AgentDocs.lean` emits compiled signatures, hypothesis metadata, declaration TSV and Markdown/`--site` data; `.github/workflows/docs-site.yml` also clones external doc-gen4 pinned at `b3ed25bf7905565f793c47f2a13737d742d96f14`, runs `single/fromDb`, then `scripts/docs_site.py links/finish`. ColdAtoms additionally generates topic pages with `scripts/topic_pages.py --site build/doc` and pinned KaTeX. Retain both layers. Preserve full theorem signatures as authoritative even when hypothesis summaries omit structure-carried assumptions. Do not invent routes where a library has only generated Markdown. The umbrella Lean index should list all currently adopted siblings from a checked manifest, instead of hard-coding the old four-library count.

## 7. EMKit's independent documentation baseline (27 December 2026)

Rebase the EMKit documentation adapter on the existing published docs at [EMKit documentation](https://tonyxtyan.github.io/EMKit/docs/) and the exact source [af9daa9](https://github.com/TonyXTYan/EMKit/tree/af9daa9517c1c1b6d05deff0ebf5cf1caaa2ad45). Preserve its grouped navigation (Fields and optics, Magnetic resonance, Verification), page contents, MathML generated by Pandoc, native source and evidence links, and on-demand experiment embeds with an ordinary Open lab fallback. The shared styling should be a presentation layer, not a rewrite of the scientific prose, solver, or existing builder. The spin-echo guide is a concrete pilot: its native experiment opens at the documented stopped state and unloads when its disclosure is closed. Review equivalent behavior in all adopter kits.

The two visual prototypes are separate: a kit guide with a unified navigation, search, reading and evidence layout, and a PhysLib declaration reference with a complete searchable index and selected exact generated statements. Prototype coverage is not a migration or a proof rerun. Preserve remaining production routes and native generators before each adoption.
