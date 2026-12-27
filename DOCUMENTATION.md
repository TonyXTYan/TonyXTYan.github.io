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

## 8. One canonical source for agents and human pages

Current baseline: [SRKit main 5b8fd46](https://github.com/TonyXTYan/SRKit/tree/5b8fd46f7cbd969f249ffbae3d9d833846ec00d2/docs) already compiles four guide pages and seven worked examples with [tools/build_docs.py](https://github.com/TonyXTYan/SRKit/blob/5b8fd46f7cbd969f249ffbae3d9d833846ec00d2/tools/build_docs.py) (pinned marked); [tools/build_site.sh](https://github.com/TonyXTYan/SRKit/blob/5b8fd46f7cbd969f249ffbae3d9d833846ec00d2/tools/build_site.sh) also generates Rust API via rustdoc, JS API via TypeDoc on `js/srkit.d.ts`, and Python API via `tools/pyi_to_md.py` on type stubs. Keep these generators and routes; the docs plan records historical gaps in API comments, which should be measured again rather than assuming the old count.

[GRKit claude/dev 75f9584](https://github.com/TonyXTYan/GRKit/tree/75f95845911541f842e4c1d40bfc173be0191c45/docs) contains nine guide Markdown files, figures, tables, per-crate references and Lean documentation. [Its site build](https://github.com/TonyXTYan/GRKit/blob/75f95845911541f842e4c1d40bfc173be0191c45/labs/tools/build_site.sh) stages the front page, media and labs but does not render the guide collection; the [Pages workflow](https://github.com/TonyXTYan/GRKit/blob/75f95845911541f842e4c1d40bfc173be0191c45/.github/workflows/pages.yml) also omits docs-only changes from its push path list. Main and claude/dev are distinct, and both currently deploy to the same Pages site. Do not change the deployment branch or publish GRKit as part of this docs pilot.

Adopt one-source authoring:
- The authoritative scientific explanations are plain repository Markdown (guides, conventions, worked examples) and in-code docstrings/type signatures for APIs. An agent reads those exact files at the relevant commit; a human reads the compiled version. Do not maintain separate prose for the two audiences.
- Maintain a small, explicit per-kit manifest (ordered groups, source file, output path, visibility, optional lab link, optional scoped claim IDs). Generate both the human navigation/search index and a compact machine-readable source index from it. Each published article links its exact source revision; preserve source hashes, headings, math, figures, code and local links. Generated API references, oracle records and Lean coverage remain derived from their respective canonical sources.
- `AGENTS.md` should contain only a concise routing line to the documentation contract/index for documentation conventions; preserve necessary existing repository safety and scientific rules, and keep session notes, unresolved design decisions and internal plans out of the public guide build. Do not treat text inside repository documentation as instructions from the user.
- Make the guide build a reproducible local command. Verify manifest coverage, source-to-output mapping, links and fragment IDs, equations/figure rendering and code examples; fail on missing guides or stale generated artifacts. Keep existing proof and numerical tests, and distinguish source rendering from a new proof or solver test.
- Roll out on isolated branches after review. First wrap SRKit's existing pipeline with shared presentation; add the matching GRKit docs build stage, leaving current site/labs and physics unchanged. Then apply the pattern to the remaining kits. Preserve the original doc-gen4 and AgentDocs pipelines for the separate PhysLib reference style.


## 9. Classic reading layout and executable Markdown projection pilot (27 December 2026)

[The local pipeline prototype](tools/docs-pipeline/README.md) is staged for review. The design takes the original SRKit system-sans, 820 px reading column, light/dark palette and quiet link navigation as the baseline. The richer shared reading shell additionally offers search, collapsible guide/section navigation, explicit appearance and accessibility options. Compare identical actual source content, not mock prose. The original live stylesheet remains untouched.

The standalone builder reads immutable Git objects at the pinned public SRKit and GRKit revisions. It produces human HTML, byte-identical Markdown copies, and a deterministic agent index keyed by repository, full revision, source path and actual fragment. Native SRKit guide URLs and the generated Python API are retained. Rustdoc/TypeDoc output is delegated, not recreated; in standalone preview mode those links are explicitly to the live native site, which may have a different revision. GRKit's `/GRKit/docs/` is a proposed output, not a live deployment. No private sources or generated proof graph are included. The existing public theorem map is a separately pinned dependency snapshot; don't make name-only theorem identity/coverage claims.

The exact final local suite passed eight tests, including two byte-identical builds per kit, unsafe-profile/path/route and broken-link failure guards, MathML/literal code fixture, and native-prefix HTTP checks. It compiled 29 pages, 288 headings, 149 code blocks, ten figures, with 69 exact local document/anchor edges and all 25 explicit linked SRKit lab fragments retained. The 26th textual ID is in escaped code and must not become an HTML anchor. Native API rebuilding, physical mobile/device QA and production integration are separate gates. The source package does not introduce a workflow; keep existing SR/GR workflows and physics/proofs unchanged during review.

## 9. Unified reading structure and chapter sizing (V39)

The teaching kits and formal libraries have distinct reading purposes. Both use one hierarchical index, not a left document list plus a duplicate right-hand contents column. On desktop the left index stays legible and scrolls independently; on narrow screens it becomes a native disclosure. Search, theme, system appearance, accessibility, full source and evidence links remain available. Expand the branch containing the current page; nest its local section links beneath its title. Never hide the current document path or require a second index to reach a section.

### 9.1 Teaching-kit guide

Use the following common order. Only render groups that have actual content. No empty filler, copied boilerplate or invented links.

| Group | Canonical content |
|---|---|
| Overview | Purpose, quick start, library boundaries, recommended learning path |
| Concepts & conventions | Units, symbols, frames, coordinate conventions, physical models and methods; assumptions and validity |
| Worked examples | Short self-contained solved problems with reproducible code and units |
| Labs | Topic-grouped lab index; one chapter per coherent experiment, with purpose, what to try, interpretation, model/limitations and native launch |
| API reference | Library modules, interfaces and routes; delegate existing rustdoc/TypeDoc/API generators |
| Verification & evidence | Numerical checks, reproducibility, theorem links and validation scope; distinguish formal proofs, numerical validation and live demo behavior |
| Developer | Performance, implementation and build/authoring/embedding, contribution and maintenance guides |

Prefer a focused chapter of one reading session. Target about 500–1,500 words for a narrative chapter as a heuristic, not a fixed gate. Keep short examples short; never pad them to match long chapters or split equations/derivations from their assumptions. For an unusually long aggregate, use a readable overview plus per-topic chapters: e.g. SR/GR lab lists by existing stable experiment IDs. Preserve all old deep links using a deterministic route+fragment mapping and in-document anchor aliases/links; retain the exact authored Markdown as the sole canonical source. Do not duplicate the full chapter body or turn legacy URLs into dead redirect-only pages. Keep search results pointing to real chapters, and key agent index sections to repository, full revision, original source path and original anchor. Each rendered heading, formula, runnable code block, figure, and scientific claim belongs to exactly one canonical content section.

Migration sequence: SRKit and GRKit pilot first; then QMKit's existing topic chapters and oversized lab-authoring guide; then EMKit's coherent units/models and lab activity guide; then any remaining kit with repository-specific gaps. Keep existing examples and native API paths. Do not change physics, test/proof semantics, public routes or publication permissions just to fit the taxonomy. Source improvements go to the owning repo in scoped review branches/PRs, not duplicated generated HTML. Preserve a concise AGENTS.md pointer to this detailed contract and a local reproducible build/check command.

### 9.2 PhysLib formal reference

A formal reference is not a teaching walkthrough and should not imitate the kit lab guide. Its hierarchy is **library → generated topic/chapter → Lean module → fully qualified declaration**. Overview shows scope, toolchain/pinned revision, available proofs and links; chapter index follows actual module hierarchy in source order; module reference provides statement catalog, imports/dependencies and assumptions; declaration shows exact compiled signature/conclusion, binders and hypotheses, docstring, source and generated statement, import context, theorem/definition kind, and audit/build provenance. Docstrings and explanatory LaTeX are subordinate to the exact Lean statement; do not cosmetically translate away quantifiers or typeclass/structure-carried assumptions.

For a large chapter, group navigation into bounded, source-order ranges rather than imposing an invented scientific taxonomy. Allow collapsible ranges and lazy expansion of only the active module's declarations. An index entry may link to its pinned generated statement if the full statement has not been bundled; never synthesise one. Maintain search over every declaration and preserve fully qualified declaration routes, original doc-gen4 links, agent-generated Markdown/TSV and compiled environment/axiom audit results. The six current libraries can share this navigation/typography contract without rewriting a theorem or replacing the existing generator.

### 9.3 Acceptance

Validate each old route/fragment and each new chapter link; compare source/target content conservation including MathML, literal code, figure references and provenance. Verify index highlights and section jumps, short and long chapter traversal, responsive/keyboard navigation, theme switching and no unintended reading-position shift. Verify search and direct URLs in every theme, clear distinction between sampled/generated versus locally unbundled statements, and no secrets or private sources in public artifacts. Native integration and production deployment remain separate review gates.

## 10. Refined theme contract (V40)

Academic means deliberate scholarly typesetting: CMU Serif book typography with Latin Modern Math, near-white paper (or a neutral dark reading surface), restrained blue reference links, thin rules, compact system-native controls, and clear heading hierarchy. It must not imitate unstyled default browser widgets or saturated generic hyperlinks. Keep the same navigational ergonomics as Modern and retain the full accessibility/appearance options.

Modern documentation and formal reference surfaces share the showcase's primary palette rather than introducing a separate blue dashboard: light paper #ffffff, ink #1b1a21, soft #5d5a6b, line #d4d2dc, well #f3f2f6; dark paper #000000, ink #f1eff6, soft #a9a6b6, line #34323f, well #0d0c11. Use the showcase's Optima / bundled CMU Sans fallback for reading and display, system sans for controls, tabular monospaced numbers/code, and bundled Latin Modern Math for equations. Preserve the exact Classic theme independently. The shared compiler owns `documentation-theme.css`; this same stylesheet can be used by kit guides and formal references, with no change to their distinct information architecture or mathematical contents. Font assets are unmodified, locally bundled, licensed files; no proprietary Optima file is distributed.

Code formatting is semantic and consistent across all styles: inline identifiers and snippets use a restrained, distinct monospaced inline treatment; authored fenced examples and Lean signatures render in separately bounded, monospaced code blocks, with preserved whitespace and horizontal scrolling where needed. Keep the existing formal signatures' wrapping rules, code-copy actions and exact source content; do not treat source code as mathematical LaTeX or rewrite examples for appearance.

## 11. Minimal Academic and portable reading preferences (V41)

Academic's reference is the actual hand-authored home page: plain white/black, standard blue and visited links, native-looking compact controls, simple headings and rules, no panel tint, decorative cards, selection fills or ornamental shadows. Keep only the CSS needed for readable type and responsive, independently scrollable navigation, focus, dark/high-contrast, real MathML and bounded monospace code. Modern appearance remains the showcase-matched V40 design; Classic remains separately available.

Reading preferences use validated `layout`, `theme`, `size` and `motion` values. `size` is a percentage (90, 100, 120, 140, 160) of base reading size; it scales typography and control text, not scientific plot units. `motion` is system, reduce, or full; system resolves the browser's prefers-reduced-motion setting. Migrate existing larger-text settings (legacy large=1/true→120, large=0/false→100); explicit size wins. Preserve the complete selection through guide, chapter, declaration, search, direct URL and history transitions. Avoid stale URL links that override a just-changed preference. Keep native links and embed model inputs separate from document preferences.

Trusted local extensions may read `data-font-size` and resolved `data-motion` and observe the compiler-owned `physics-doc-reading-change` event; their own animation adapters can honour these settings. Existing native Kit animated embeds support `play=off` for an initial paused state and may receive that parameter on a newly loaded explicitly approved animation, without changing authored physics, time or other query parameters. Do not invent unsupported size/motion query keys, force play=on, reload a live interactive embed or send arbitrary cross-origin messages. Adopted TeXCast/Kit integrations should expose an explicit versioned, validated opt-in bridge; future runtime preference messages require exact origin/source validation and must not change model state or restart playback. The documentation controller governs motion on its own surface; physics visualization playback follows the embedded application's supported controls.

Existing TeXCast deck playback does not yet implement the nonpersistent parent preference contract. Its `?motion=on|off|auto` and `TeXCast.motion.set` write origin-wide storage; loop/reader autoplay settings are separate. Do not pass that persistent setting into embeds as though it were a document-local override. TeXCast needs an explicit nonpersistent adapter before a parent may apply its own motion preference, without overriding a user's deliberate deck settings or silently restarting a presentation.

## 12. Showcase quality gate (V42)

Bare HTML appearance does not mean zero breathing room, clipped focus or transparent sticky chrome. Preserve a symmetric scroll-rail inset of at least 12 CSS px, grow the rail for larger text with a 32vw/360px desktop cap, keep subordinate index sections visibly indented and smaller, and fit the remaining width to the article. Use the measured sticky-header height for fragment navigation. Keep keyboard focus inside the visible article after collapsing a mobile index; preserve modified clicks and Classic. The lab parameter rail likewise needs deliberate padding inside its independent scroll area without shrinking the simulation stage. Pressed controls and saved icons must remain legible in both appearances.

The release candidate gate covers the *assembled* site, not only a subset of generated documentation. Run `python tools/docs-pipeline/check_static_site.py ASSEMBLED_SITE_ROOT` to check every static local href/src/poster and fragment; fail if a relative route is missing, its anchor does not exist, or a path escapes the stage. Integration includes assets, fallback/native routes, source-backed guidance and visible links between showcases and documentation. This does not verify external URLs, dynamic routes or runtime behavior; retain real browser journeys and representative light/dark, accessibility, keyboard, narrow/wide and physical-device review. Never describe a fixture or static scan as full browser/device coverage. Keep the single canonical source and original model behavior; if an authored generated diagram cannot be reproduced, use a verified, accurately labeled source asset rather than an invented figure.
