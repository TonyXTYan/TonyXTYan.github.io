# Scientific claims and documentation contract

**Status:** Stage 0/1 proposal. Source, proofs and numerical validation remain in their owning repositories. This is an additive evidence mapping and presentation contract, not a new proof effort or another documentation builder.

## Reuse existing systems

QMKit has `lean/coverage.md`, `docs/proofs.md`, bridge numerical comparison, syntactic coverage checks and generated documentation. The PhysLib Lean repositories retain their proof sources, compiled statement/assumption metadata, documentation generator and generated reference pages (including the current PhysLib custom `scripts/AgentDocs.lean` outputs). Adopt shared style/navigation and additive backlinks without replacing their builder. A declaration or proof link is not evidence that the shipping numerical implementation is formally verified.

## Minimal machine-readable claim map

One `docs/claims.json` per kit, validated by a shared versioned schema. A claim has:

- Stable ID `kit/lab-or-module/id`, precise statement, declared model, assumptions, limits and provenance.
- `labs[]`: existing stable lab IDs; `implementation[]`: module/export/API symbol and relevant backend; `docs[]`: exact Markdown source and heading/anchor.
- `formal[]`: allowlisted repository alias, fully qualified theorem name, module/source, relationship (`formula`, `algorithm`, `bound`, `supporting`), theorem-specific assumptions and arithmetic/model scope. A supporting theorem is not proof of a different model.
- `validation[]`: existing case ID/selector and test path, independent reference/model/settings or tolerance reference, applicable backend.
- An explicit reason for empty formal or numerical evidence. No requirement to formally prove every claim or lab.

Formal and numerical validation are independent dimensions. Never assign a whole-lab “proved” badge based on one theorem. A proof of an exact-arithmetic identity does not imply floating-point implementation equivalence; a bound on expectation does not constrain every finite sample. Keep existing manually written limitations.

Pin external public evidence via a small `claims.lock.json` (full immutable commit SHA, declaration digest). Obtain local commit provenance from the build rather than introducing a self-referential SHA. Generated links must resolve at exact commits; generated output records kit commit, shared version and external pins. Private claims, paths and links remain private and never enter public metadata.

## Generated documentation

Render a concise “Model and evidence” section beside a lab's explanation and cross-link API docs, numerical checks and theorem/topic indexes. Use existing declarations, code/proof docstrings and optional Markdown companions; preserve richer explanations instead of replacing them with badges. Keep each existing Lean documentation builder and its actual generated links, compiled theorem names/signatures and hypotheses; the current six PhysLib siblings use `AgentDocs.lean` for compiled metadata/Markdown and a pinned external doc-gen4 site builder followed by `docs_site.py` (ColdAtoms also generates topic pages). The full signature is authoritative for structure-carried assumptions. The shared layer consumes and styles its metadata, with explicit backlink hooks.

Validate a fully qualified theorem against a pinned compiled declarations index and emitted statement/hypothesis metadata; a syntactic regex is not semantic proof. If compiler/runtime is unavailable, show “reference checked, proof compile not rerun” rather than assert proof verification. Existing bridge comparisons and Lean checks retain separate provenance. Numerical equivalence requires appropriate independent reference and error/tolerance checks; no new proof claims on the basis of UI migration.

Offline builds use pinned locally available metadata; no network fetch at runtime. A separate explicit lock refresh validates new theorem declarations and their statement/assumption scope. Public builds must reject private references.

## Stages and checks

- Stage 0: inventory existing API/lab docs, proof coverage, theorem names, tests and gaps.
- Stage 1: shared schema/validator/renderer, an existing evidence-bearing fixture, small additive backlink path, no physics or proof changes.
- Stage 2: migrate a representative claim subset in each pilot; verify rendering, exact source/theorem references, assumptions and numerical case identity.
- Stage 3: broaden incrementally; new or changed model/documentation claims require updated mapping and tests. Do not invent missing evidence.
- CI checks stable unique IDs, existence of lab/implementation/doc/theorem/test references, exact public pin and theorem identity, stale anchors, reason for missing evidence and generated diff. Negative fixtures reject wrong namespace, missing test or theorem, private/public leakage, theorem-only implementation-verified badge and misleading finite-sample use of expectation bounds. Offline and long statement text, keyboard and responsive layout are checked.
- Formal proofs and solver validation remain separate workstreams beyond the interface overhaul.
