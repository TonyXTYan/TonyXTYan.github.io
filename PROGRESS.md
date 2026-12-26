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
