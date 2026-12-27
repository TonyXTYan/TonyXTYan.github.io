# Shared UI overhaul progress

## Stage 0 — preparation in progress

Coordinator: ChatGPT Dot. Source baselines are being recorded on isolated checkouts. Do not change lab internals or publish a live site during this stage. The only changes here are planning and governance.

| Public kit | Candidate baseline | Verified gate / remaining work |
| --- | --- | --- |
| QMKit | `f33b0c1b81ca7e1accac5d2112fbfa56886a59ac` | Exact main combined CI and Pages success; reproducible reference capture underway. Open overlapping change #197 must be reconciled or excluded from this frozen baseline. |
| SRKit | `5b8fd46f7cbd969f249ffbae3d9d833846ec00d2` | Exact main CI and Pages success; reference capture underway. |
| GRKit | `75f95845911541f842e4c1d40bfc173be0191c45` (dev candidate) | Exact four checks green; 49 Node tests and browser journeys reported by CI. Main and merge base have identical trees; dev is 81 commits ahead / two history-only commits behind. Reconciliation requires separate approval; no merge or publication yet. |

Additional kit baselines and previews, when applicable, are kept in their own permitted environments. Public outputs contain no private references. The current candidate snapshots are not yet a fully accepted baseline: repeat deterministic readings/pictures, record existing routes, test actual physical devices and resolve active change ownership.

Public planning additions: [GRAPHICS.md](GRAPHICS.md), [CLAIMS.md](CLAIMS.md), [AGENTS.md](AGENTS.md). Initial specs are provisional until the independent pilots establish the form of the shared APIs.

## Next gate

Freeze the Stage 0 evidence and resolve external merge/release gates. Then extract the shared layer unchanged, add the shared declarations/graphics/evidence contracts, and review working previews privately. No physical model changes as part of overhaul. Only after pilot regression checks and acceptance should independent agents migrate the remaining lab declarations in batches.

## Prototype milestones 1–20 — 27 December 2026

**Status:** working reference prototype, not a production migration or final design approval. The staged preview remains separate from the public kit sites. The inventory currently contains **95 public labs: 67 QMKit, 22 SRKit and 6 GRKit**. Nine labs exercise the shared interface with their pinned original simulator/model/control definitions; **86 remain frozen originals, not migrated**. The numerical verification of the owning kits and formal evidence are separate from this interface milestone.

| Iteration group | Decisions and delivered prototype work |
| --- | --- |
| V1–V5: alternative designs | Several visual directions were explored and independently critiqued. The useful scope is a scientific catalogue and a compact simulation workbench, with animation and actual simulator mounts rather than illustrative mock controls. Generic dashboard/card styling was not accepted as the default. |
| V6–V10: pilot and layout | Nine representative real labs in the three public kits; native controls retained with tighter desktop density and usable touch targets. Retain unique actions, presets and accessibility alternatives; suppress only proven duplicate view controls. Offer two coherent experiences, **Modern** and **Academic** (plain, compact HTML). Page appearance and physical canvas rendering are independent; dark observational skies stay dark by default. |
| V11–V14: catalogue | Shared browse/search/filter/sort/group/saved model; independent grid/list and density, per-lab optional descriptions, anchored details and a link to the frozen original. Theme and appearance choices are consolidated into View options; preserve preferences through compatible links and transitions. Animated previews should respect visibility and motion preferences. |
| V15–V20: shared interaction and presentation | Continue the native lab interface rather than replacing its physics. Theme/routing consistency, locally supplied licensed typography choices, preview policies, settings-link round trips and configurable left/right/hidden control panels with narrow-screen stacking. Keep numerical, mathematics and prose font roles distinct. Preview-only debug selectors are not final production navigation. |

**Current pilot coverage:** QMKit: Double slit, Tunnelling, Photon pairs from a crystal, A quantum fluid under control, Build your own universe. SRKit: Twin paradox, A star that bends light. GRKit: Black hole orbits, Two black holes merge.

### Evidence and review limits

- A current local test pass at this checkpoint had eight passing suites, including 1,248 catalogue state combinations, 190 duplicate-control fixtures, 855 preview policy checks, 198 scene/canvas policy checks, 1,088 exact settings-delta round trips across the 95 pinned schemas, font asset/link validation, experience routing and panel placement/storage. These are specific software checks, not 95 fully migrated simulations or proof of physical equivalence.
- An independent desktop browser pass exercised Academic grid/list and Compact density, subject filter, save/un-save, saved-only results, entry to Black hole orbits, return to filtered catalogue and reset. Those flows worked. Review items include the position of the information disclosure in wide list layouts, identifying pilot labs without opening each information panel, inline recovery from empty results and View options responsiveness. Do not treat reported feedback as fixed until separately rechecked.
- Mobile and physical-device performance, browser/GPU coverage, accessibility/motion behavior in all labs, exhaustive control and visual regression, export fidelity, and all source/claim comparisons are still gates. No production deployment or cross-kit integration is claimed. The earlier GRKit dev-to-main reconciliation is still a separate unresolved gate; no merge is implied by the pilot.

### Next work

1. Close and re-test the interaction findings, inspect every new view/export control with independent reviewers, and obtain explicit agreement on the final interface direction before expanding beyond pilots.
2. Freeze the baseline and shared contracts, then turn the prototype components into tested and pinned kit adapters. Preserve current models, declarations, deep links and embeds. Reconcile external source branches separately.
3. Migrate the remaining 86 public labs in independent batches, with invariant numerical checks, graphics/claims and documentation mapping, device and accessibility verification. Additional eligible kits adopt the same contracts independently; this public inventory does not enumerate private material.
4. Keep implementation, proof/reference checking, and release approval separate. Nothing here authorizes a main-branch merge or a live-site switch. See [BUILD.md](BUILD.md), [GRAPHICS.md](GRAPHICS.md) and [CLAIMS.md](CLAIMS.md) for gates.

## V21 — independent interaction review and corrections

Four independent hands-on reviews informed this iteration. The following is a **prototype checkpoint**, not a claim that the full Stage 2 gate has passed.

- Tested all nine mounted pilot labs in both Modern and Academic: **18 popup/stage geometry passes**. View/export popovers are isolated from the native viewport; opening or closing these controls did not change stage geometry, and there were zero renderer resizes while paused in the tested paths. The first-screen canvas fits beneath the actual introduction rather than requiring removal of its explanatory context.
- Narrative readouts are presented separately from their numerical counterparts. Theme pilots are visibly identified; the catalogue information panel opens near its control and empty results offer local recovery. Docking settings preserve URL and focus behavior. The merger's model-scope note remains visible.
- The placement suite passed 120 fixtures alongside the existing local automated suites. These are geometry, component and interaction checks, not an independent rerun of each physical model or a guarantee of device-level performance.
- **Open native-renderer issue:** spectral annotations in the quantum-fluid chart can still overlap in certain narrow-chart conditions. This is a lab rendering issue for a dedicated follow-up; document the context and verify the correction in that chart, rather than globally shrinking labels or changing physical values. Cloud browser timings are noisy; a physical Mac check remains outstanding.
- No public rollout, final theme acceptance, production migration or release approval is asserted. The inventory remains nine pilots and 86 frozen originals.

### How the prototype relates to the original plan

[PLAN.md](PLAN.md) defines the target; [BUILD.md](BUILD.md) defines the actual dependency order. Retain the original stage gates:

| Stage | Original order and deliverable | Current status and remaining gate |
| --- | --- | --- |
| 0 | Resolve overlapping work and GRKit dev/main reconciliation; exact pinned baselines, stills/readings, route and performance capture; deterministic repeat. | Candidate snapshots and prototype inputs recorded. The complete repeatable all-lab baseline and reconciliation are not yet signed off. |
| 1a | Extract QMKit shared code unchanged and switch QMKit, SRKit, GRKit to pinned copies; every baseline still and reading unchanged. | Prototype uses frozen sources and adapters; extraction into the shared production layer and consumer pins remain to be completed, with regression evidence. |
| 1b | Define the additive lab declaration contract (freeze after Stage 2). | Prototype tests exercise existing declarations and settings links. The common schema and backwards-compatible metadata must still be finalized. |
| 1c | Parallel Page, Controls, Address, Colour, Drawing, Documentation and Tests workstreams; independent all-lab numerical and visual checks. | Many Page, Controls, Address and Colour concepts are working in the preview. Complete shared implementation, scientific graphics and evidence contracts, documentation, numerical/unit, accessibility, performance and compatibility gates are outstanding. |
| 2 | Original four trials: SRKit twins, QMKit quantum-fluid, QMKit standard-model, GRKit merger; additional paired apparatus/chart and slide adapter; HDR example in QMKit laser. All prescribed widths, themes, keyboard/touch, offline, graphics levels and unit systems; physical devices; then freeze the contract. | The nine current pilots include three of the original four, not the Standard Model; the extra six demonstrate broader UX. The original missing/extended trials and full test matrix are still required. Prototype usability review is not the gate. |
| 3 | Ten non-overlapping migration batches (Q1–Q7, S1–S2, G1), plus docs, Lean stylesheet trial, Physics Kits landing page, offline, processor/headset and system tests. | The landing catalogue and several examples have been explored early. No production batch is considered migrated by exploring its labs in the prototype; recalculate the batch inventory against the final public baseline before assigning. |
| 4 | Private staging, independent visitor audit, physical Mac/phone/tablet tests, Tony's HDR/touch/headset review and explicit release approval; only then coordinated switch. | Early staging and independent prototype reviews inform design; production switch is not approved. |
| 5 | Refresh and hand off each kit's unresolved lab issues, separately from the UI overhaul. | Not started. Record validated lab-specific follow-ups now, including quantum-fluid spectral label overlap, without treating them as fixed. |

The sequence has deliberately been supplemented by a quick, reversible prototype and catalogue design exploration before completing Stages 0–1. This reduces the risk of extracting or migrating into an unwanted interface; it does **not** replace or reorder the production acceptance gates. Once Tony agrees on the final design direction, return to the first incomplete baseline/extraction gate, verify the missing original trials, and use the unchanged stage dependencies for migration.

## V22 — catalogue overlay/compositing and grid polish

Screenshot feedback identified the stale pixels as lingering from the **catalogue View options**, not the lab menu. The prototype now shares an isolated top-layer/fixed popover controller between catalogue and lab menus; catalogue hover information also uses the top layer. While View options is open, animated preview media is paused and hidden, with static posters retained. On dismissal animation is allowed to resume after two animation frames only for the current close generation; rapid reopening invalidates stale resume work. A user's disabled-motion preference is preserved. Grid cards use full-width, normally wrapped titles with aligned secondary actions; migration/preview explanatory boilerplate is moved into About.

**Verification:** four palette/theme combinations tested in a browser. With the pilot filter active, opening the catalogue menu left zero visible moving preview layers and nine posters; closing it left no panel rectangle, hid the popover and resumed animation only where enabled. Escape dismissal and theme switching were exercised. The placement tests passed 360 fixtures, alongside rapid-reopen gate tests.

**Outstanding:** re-test the screenshot defect on a physical Mac/WebKit; the browser evidence establishes the expected state transitions, not that the original Mac compositor artifact has been eliminated. No production migration, live publication, or change to the original staged acceptance gates.

## V23 — View, Export, Simulation and Debug separation

The shared interface prototype now separates view-only presentation, export/settings sharing, and simulation parameters into clearly named **View**, **Export**, and **Simulation** menus (without the redundant word “options”). Distinguish **Physicist** model/solver/accuracy controls and interpreted readings from **Debug** implementation diagnostics.

- The schema audit covers all 95 public records (75 look flags and 265 advanced flags). These legacy flags are inventory evidence, **not automatic semantic classifications**. The nine pilots explicitly review 22 rendering fields; their native DOM controls move into View without duplicate plot switches. Physical mass, normalization and computation parameters remain in Simulation/model controls rather than being relabeled as appearance. The nine pilots were checked for no duplicate rendering controls, removal of the old generic Advanced label and separate Debug diagnostics.
- Export now includes settings-text read/edit/apply and native iframe, JavaScript and TeXCast serializers. TeXCast export remains explicitly limited to the original QMKit capability. Verified an SPDC settings round trip with `p.source=bbo2&zoom=8`, and exercised native iframe/TeXCast export.
- System appearance follows the OS media query; observational sky defaults and explicit canvas overrides remain independent. Browser appearance switching and three mocked OS preference changes were checked.

**Scope:** this checkpoint remains a locally verified UI prototype; its nine mounted pilots and audited schemas do not mean all 95 labs have migrated. Physical Mac review, wider compatibility and model regression gates remain pending. No public rollout, final acceptance, or production pin change.

## V24 — Advanced parameters and opt-in debug

The former Simulation disclosure is now **Advanced parameters** (including model and solver controls). The catalogue and lab developer bars are hidden by default and explicitly enabled with `?debug=1`. This flag follows navigation between themed labs and the catalogue; normal shared settings links strip the debug flag and preview font. Normal browsing ignores debug-only pilot filters and font overrides.

Verification: all existing regression suites passed, plus nine pilot debug-routing fixtures. In the browser, normal SPDC had no visible developer chrome or diagnostic panel; explicit debug enabled live diagnostics. The catalogue showed nine pilots under the debug filter and all 95 after returning to ordinary browsing, with the standard font restored. No production source or model changes; physical-device and migration gates still apply.

## V25 — Standard Model Feynman diagrams stress-test

The tenth themed pilot mounts the pinned QMKit Standard Model lab without modifying its physics or original page. Its native Build / Explore / Reference rail retains Sandbox, Levels, Processes, Loops, Protons, Mirror, Vertices and Particles as the single primary mode selector. The equation/Lagrangian visibility and particle-colour choices move into View. Physical regulator, selected amplitude terms and other model controls remain advanced parameters. Native MadGraph and FeynCalc file generators move into Export with their original conditional visibility and handlers. Share links explicitly exclude hand-drawn boards and level progress.

Verified all eight modes in Modern light and Academic dark at desktop size: active mode, rendered canvas, no duplicate side selector, no page overflow. Checked the equation toggle, produced a native calculator script, and observed colour controls disappear in Mirror. All prior Node test suites passed; the schema audit now covers 10 reviewed pilots and 24 approved rendering controls. Physical Mac catalogue-popup retest was reported satisfactory by the owner. This is a UI port, not a numerical physics certification. Responsive/mobile and remaining production contract tests are still open; 85 original labs remain unported.

## V26 — Categorized view hierarchy and visual QA

User feedback exposed a real visual failure missed by the functional V25 checks: parent categories and subviews appeared as a flat row with inconsistent active states. The shared adapter now marks verified native category and subview groups, and the stylesheet uses separate, stable rows: selected category filled above, selected child underlined below. Both rows scroll independently when necessary, preserve native buttons, hidden states, focus and renderer head clearance. The active state does not change button font weight or reorder the row.

Regression: tested all eight modes across Modern light/dark and Academic light/dark (32 combinations), checking actual selected parent/child, nonoverlapping rails, stable category positions and rail height, no duplicate controls or page overflow. Visually inspected representative screenshots in each pairing and both original reported states, plus larger text and hidden-parameters layout. Independent source review confirmed the adapter and native clearance; all Node suites, including categorized fail-closed fixtures, passed. Narrow physical-device/200% zoom verification remains open. No production or physics changes.

## V27 — Parameter panel scrolling

Reproduced a usability problem in both themes: the full-page scroll used by an expanded Advanced parameters list eventually crops the live canvas and removes View/Export from reach before the last controls/readings are visible. Desktop full labs now use a height-matched, independently scrolling parameters/readings pane beside the live stage. Wheel scroll is contained inside that pane; regular page scrolling still reaches explanatory notes. Narrow/touch layouts, embedded labs and detached panels remain document-scrolled. The keyboard focus region supports Home/End/Page and arrow scrolling while leaving native input interaction intact; the extra focus stop is removed in the detached panel and restored when docked. The intro subtitle/provenance use desktop width rather than unnecessary wrapping.

Browser regression: V26 reproduced with screenshots in Modern and Academic; V27 verified both layouts of Standard Model with the expanded list scrolled to bottom, stage and View/Export unchanged. Checked scrolling in all ten pilots across QM/SR/GR, compared dock/hidden restoration, confirmed outer-page notes can still be scrolled and returned to, exercised Home/End from focused pane. All Node suites, eight keyboard boundary cases and detach/reattach/narrow fixture pass. Independent source review cleared the main behavior; its minor popup focus isolation finding was addressed with regression coverage. Physical Mac/touch validation remains open. No production source or physics changes.

## V28 — Shared settings audit (issue #5)

Independent review of the earlier V23 prototype identified remaining sharing contract and accessibility gaps. V24 already removed debug/preview-font flags; V28 now constructs settings links from an explicit validated allowlist of portable appearance, layout, panel and canvas preferences, plus the exact minimal model delta. It drops unrelated query data, credentials, old state, embed/debug flags and hash. Unsupported/duplicate version markers and unknown/reserved/duplicate model keys reject; model-specific limits remain governed by the native solver. The intentional appearance preferences remain shareable, rather than conflating them with debug.

Settings text now applies against defaults, not the previous model parameter state; native preset dependencies and limits are retained and range normalization is surfaced. Canonical model names take precedence over legacy aliases when both are present. The Export action says Copy settings link, warns on long links as an advisory rather than a hard browser limit, and selects generated output on clipboard failure. Touch text targets enlarged. Hand-drawn boards, progress and playback state are not claimed to be included in a generic fresh-settings link.

Verification: 1,088 minimal URL, full and delta settings-text round trips across 95 frozen schemas; URL allowlist/version/duplicate/default/clipboard fallback unit fixtures and all existing Node suites pass. Live SPDC confirmed debug and unrelated keys dropped, System retained, partial text restored omitted zoom to its default with source-dependent settings preserved, duplicate input rejected without mutation, and Tab/Escape focus entered and returned from both View and Export. Independent source review found an orphaned dock preference with duplicate panel keys; fixed with fixture. Academic View/Export both use the shared top-layer placement controller rather than old static CSS alignment. Existing hosted kit adapters are not claimed updated: preserve distinct fresh-settings, replay/state and game setup semantics when integrating them, with visible invalid-link feedback and backward-compatibility tests. No production changes or publication of the private preview source.


## V29 — Native SRKit and GRKit integration trial

Tony chose the two smaller relativity kits as the first independently reviewable implementations, before touching the remaining kits. The isolated `dot/shared-ui-pilot` branches are published without merging main, reconciling GRKit main/dev, enabling CI, or switching production sites:

- [SRKit source at 19f3d5e](https://github.com/TonyXTYan/SRKit/commit/19f3d5ead3fb5ab4c8728bbd82c5fa9811af91e4), base `5b8fd46f7cbd969f249ffbae3d9d833846ec00d2`: Twin paradox and A star that bends light at native lab routes, original layouts and embeds preserved. 204/204 native/local tests pass.
- [GRKit source at 39147fd](https://github.com/TonyXTYan/GRKit/commit/39147fd1427e443c2373e44ec1e8eb5f898bcffe), base `75f95845911541f842e4c1d40bfc173be0191c45`: Black hole orbits and Two black holes merge at native lab routes, original-layout fallbacks and embeds preserved. 51/51 native numerical/site tests pass; merger copy distinguishes IMRPhenomD calibrated to numerical relativity, instantaneous exact Kerr, and approximate historical light paths.

Both reviewed source trees match their tested trees. 40 of 41 common vendored files are byte-identical; only the kit-specific catalogue stylesheet differs intentionally. Each kit has a concise AGENTS pointer to the detailed contract. Local builds used the matching existing pinned engines: no fresh Rust/WASM build is claimed, no hosted push workflow runs observed. Physics computation and formal proofs are not changed.

Parallel review and fixes: compact picture-first catalogue grids in both themes, hover/focus details with touch fallback, aligned pilot badges, accessible white controls over GRKit's dark intro film, and native original-route parity. SRKit retains a deliberately compact text/Doppler-strip intro and GRKit retains its distinct animated apple/ants film and live interaction with visibility handling. Browser QA on the local review builds confirmed both catalogue layouts, actual running SR/GR labs, setting-link subpaths, view control deduplication, advanced panel scroll, debug gating, original/embed routes, GR interactive intro and revised scope wording. Physical Mac/iPhone, fresh Rust compilation, reduced-motion/device acceptance and full production catalogue search/sort/filter parity remain gates. The other 20 SR and four GR labs still use their original layouts; no blanket migration claim.

Pause here for Tony's review before further kit adoption or production switch.


## V30 — All native SRKit and GRKit labs and full catalogue

Tony approved completing the two relativity kits first. Both isolated review branches now implement all 28 native lab routes, preserving original layouts, embeds, native rendering/interaction and scoped model evidence. No production switch or main/dev reconciliation.

- [SRKit 899e577](https://github.com/TonyXTYan/SRKit/commit/899e577bcb57d2f6709dcc590e2579314137d07d): 22/22 native routes, all 295 local tests passed; original native outputs and embeds preserved across source migration. Gravity caveat persists in ungrouped results, and older navigation anchors retain their topic behavior.
- [GRKit 6b056b0](https://github.com/TonyXTYan/GRKit/commit/6b056b0073fa9ba62a23bae5f134f3beb8e0d827): 6/6 native routes, 56 local numerical/site/catalogue checks followed by 10 targeted checks after final menu refinement. Native film/interactive intro retained. Both remote trees match tested source; no hosted push workflow runs observed. Matching existing pinned engines were used for local browser builds; no fresh Rust compilation or physical-device claim.
- 42 of 44 common vendored files byte-identical; the two intentional differences are kit-specific catalogue CSS and data adapter. Full shared catalogue: compact View next to search, System/light/dark/high contrast and Modern/Academic, topic/saved filters, grid/list, density, ordering/grouping, descriptions and motion controls. Native thumbnails preserved and motion temporarily gated under popup. Original lab controls classified explicitly; physical settings and solver knobs remain in Parameters/Advanced rather than purely visual menus.

Independent all-schema test: 761 URL/text cases (436 SR, 325 GR), including range endpoints, presets, exact delta, conditional values and debug exclusion. All 28 mounted in local Chrome: first 15 SR in Modern dark and Academic light with View/Export/Original and no horizontal overflow; remaining seven SR and all six GR with targeted controls, presets, conditional groups and native original/embeds. Tested catalogue search, saved-only, grid/list/density/group/sort, appearance, consolidated View menu, gravity caveat and filter badge, motion off and focus restoration. No release-blocking browser issue observed. Physical Mac/iPhone, touch, accessibility/zoom and fresh Rust build remain explicit acceptance gates. Documentation source/release assets are not fully included in prototype previews.

Documentation task clarified separately: [DOCUMENTATION.md](DOCUMENTATION.md) defines consistent kit documentation, and a distinct PhysLib proof-reference profile retaining doc-gen and compiled theorem links. Prototype these separately before production adoption; do not change model or proof scope based on visual design.


### Documentation pilot: Classic and one-source build (27 December)

- Original-vs-Classic visual comparison uses the actual SRKit lab guide and original unchanged CSS; all 25 linked source fragments resolve in both. The shared kit reading shell offers the Classic option without removing Academic or Modern. No production style change.
- The isolated [Markdown projection source](tools/docs-pipeline/README.md) compiles the pinned SRKit and GRKit inputs at native project prefixes: 29 pages, 288 headings, eight passing deterministic/validation tests, exact Markdown copies and typed agent index. All 25 legacy lab fragment targets and three delegated native routes are retained. A rich private preview and separate compact standalone output are for review, not deployment; no Rust/JS API or proof rebuild was claimed.
- Next: approve style, then integrate SRKit native builder/overlay and GRKit non-deploy docs stage with all native assets and links; only then review remaining kits and separate PhysLib reference style. No production merge/deploy.

### V34 — Independent documentation regression pass

- Compiler fixes: parsed Markdown AST distinguishes actual anchors from literal examples; nested math preserved; strict passive resource policy rejects unsupported HTML attributes and unsafe SVG; native/delegated links and figures retain query/fragment, and same-repository links pin exact existing targets. Agent index exposed in every footer.
- Validator now independently rebuilds pinned sources before comparing the complete artifact inventory, hashes and manifest, then checks routes, anchors and typed graph edges. 12/12 tests passed, including deterministic SR/GR builds, negative fixtures, native and preview prefixes. SRKit 16 pages/195 headings; GRKit 13 pages/93 headings. No new scientific certification, no native builder or production changes.

### Documentation shell follow-up (V35)

The compact standalone compiler output now carries the same documentation navigation expectation as the richer review: persistent grouped left index, full-text/page/section search, current-page highlighting, local contents, responsive collapsible navigation, repository/issue/source/Agent index footer, and native API links. The compiler owns its local script and deterministic search index, and validates both against a pinned rebuild. Native production pages are unchanged; exact snapshot and browser verification recorded separately.

### Documentation appearance contract (V36)

The compiled shell uses the same View preferences as the rich documentation preview: Academic, Modern, retained Classic, System/Light/Dark/High contrast and Larger text; controls remain system sans, numeric and code roles remain monospaced. Preferences are applied before first paint and retained in kit-local document navigation. Header/footer use the kit-specific showcase label. No production rollout.

### Documentation popup and theme distinction (V37)

View is now anchored below its trigger with a manually managed native top layer and fixed fallback, shared placement behaviour with showcase menus. No full-screen modal or backdrop. Preserve focus and reading position; same source, index, routes and evidence. Academic has flat square controls, compact serif reading and plain blue links, while Modern has a restrained reference-workspace rail, active-page accent, clean hierarchy and modern spacing. Classic remains available. Private rich review pages also use the anchored View; Search retains its own modal.

### Documentation math rendering (V38)

A parsed TeX expression is now required to emit native MathML, with exact equation counts in the agent index and the licensed unmodified Latin Modern Math font included locally. Keep displayed equations scrollable and code spans literal. Source notation upgrades are reviewed in each owning kit, with no physics/model changes or production rollout.

Exact review pins: SRKit PR #16 at `175a59f3a8f3e5eae1d70843b50cf1a812b1a545` (312 MathML expressions, 16 compiled pages); GRKit PR #34 at `339d5e3a328791d8cf34d5298206c8e3d071fb86` (265 expressions, 13 compiled pages). EMKit PR #10 at `96a3e000069fe237f88f4bc4bf80e4593eaa0f09` updates five guides (191 native MathML expressions). All three PRs are unmerged; no production deployment. QMKit already provides a strict TeX-to-MathML native builder. Local compiler tests: 14 passed; both exact reviewed SR/GR sources passed standalone validation.

### Unified documentation reading structure (V39)

One hierarchical navigation panel replaces separate page and local-contents rails. Use one common kit taxonomy and a distinct formal-reference hierarchy (library, topic, module, declaration). See DOCUMENTATION.md §9 for source-of-truth, sizing, anchor compatibility, and migration acceptance. Public source changes remain scoped to this compiler pilot; private previews are not production migrations.

The SRKit lab aggregate now links to 25 authored sections (22 actual labs plus context/authoring chapters); GRKit to nine authored sections (six actual labs plus supporting chapters). Both preserve old fragment aliases, 577 total MathML expressions, 95 code blocks and ten figures; 63 generated pages, including 34 split chapters. Canonical Markdown is not physically duplicated or rearranged. All 28 native launch links are validated against the pinned source; native pages are delegated, not newly deployed. The private reference preview separately demonstrates collapsed topic ranges for the six PhysLib libraries and a shared kit documentation taxonomy. No production rollout.

### V40 academic/modern typography refinement

Academic is now a restrained scholarly reading design rather than browser defaults. Modern uses the actual showcase light/dark palette and Optima/CMU Sans type roles. One shared documentation theme stylesheet covers compiled guides, the rich kit preview, and PhysLib; Classic, the canonical sources, chapter layout, math font, and code/declaration identities remain unchanged. The compiler includes the same licensed CMU Latin reading-font subsets and verifies asset hashes.
Inline code and fenced/Lean code blocks now have explicit shared monospaced treatments and isolated scroll/frames. The independent design pass tightened borderline control-border contrast and removed double code frames and duplicate Academic rail rules.

### V41: barebone Academic and accessibility preferences

Academic is intentionally close to the actual hand-authored home page, with plain document colours, link affordances, readable CMU text and no decorative panel fills. Modern is unchanged. Font-size and motion preferences now use validated explicit settings with legacy text-size migration. Preserve them across document navigation and forward motion only to explicitly compatible animation embeds. Address PhysLib stale route preferences on index navigation; see DOCUMENTATION.md §11.

### V42: whole-showcase quality gate

Four independent reviews reproduced zero-padding Academic documentation and lab rails, an opaque-header cascade defect, clipped nested navigation, a pressed-star contrast issue and missing static links/assets. Shared rail geometry, header/anchor and keyboard corrections are in the compiler. The private staging assembly separately repairs the native document/asset routes and restores the matching native QMKit docs and WebXR source-built static pages. The complete static stage checks 482 HTML pages and 26,554 local references with no missing targets or unresolved static fragments; a reusable fail-closed crawl is now included. Desktop Chromium exercised document roots, font scaling, section focus, panel scroll, saved controls and navigation. Physical Safari/WebKit, phone, zoom breakpoint and headset verification remain separate from this gate. No production deployment, physics solver or proof changes.

Exact compiler verification: 16/16 local tests passed at the existing immutable SR/GR documentation pins; fresh 63-page artifacts retain 577 MathML expressions and 95 code blocks. The staged manifest hashes were regenerated from that compiler output.
