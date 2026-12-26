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
