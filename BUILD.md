# Building it: stages, batches and tests

How [PLAN.md](PLAN.md) gets built in stages. Stage 0 baseline preparation is authorized; implementation stays isolated and live publication separate. PLAN.md says what is wanted, this page
says in which order, who changes which file, how each stage is tested and how it is undone.

Tony looks once, at the end, at what only an eye or a hand can judge. Every other test is done by a session, also those on real devices.

## The rules of the run

- **No live site changes before the switch.** Work goes on side branches named `labs-shared-build`, one in each kit, and never on a branch that a kit publishes.
  GRKit publishes both `main` and `claude/dev`, and QMKit and SRKit publish `main`.
- **One owner for each file at a time.** The tables below say who. Someone who needs a change in a file of somebody else asks the owner for it and doesn't make it.
- **Pages, and not labs.** In a lab's own file only its declaration changes: fields, labels, notes and groups. What it draws, computes and does with a hand stays. No formula, number or method
  changes. If one looks wrong, write it down and go on.
- **One attempt.** A lab that breaks gets one attempt, by one session, in the shared code or in its declaration. If that fails, its declaration says `fixing: "why"`, the page shows its still picture with a short note,
  and it goes on the list of its kit in `handoff/`: what broke, how to see it, the commit, what was tried. The run goes on.
  - Broken means: an error, an empty picture, a control that does nothing or a reading that has changed. Ugly or awkward isn't broken, and is only written on the list.
  - If the same thing breaks three labs or more, the shared code is at fault, and that is mended before anything goes on.
- **One session coordinates.** It alone merges into `labs-shared` and moves the pins of the kits. It keeps `PROGRESS.md` on this branch: the stage, what each batch
  has done, what is open. A session that has to take over starts there.
- **A stage begins when the one before it has passed its test.** Where a test fails, the same stage goes on. Tony is asked only if something can't be
  settled from the plan and is hard to undo.

## Stage 0: a firm start

One session.

- In each kit, everything that touches the shared files is merged or closed first, and until the switch nobody else changes them. The files are `demos/kit`, `demos/page.js`,
  `demos/open.js`, `demos/embed.js`, `demos/apart.js`, `demos/style.css` and `tools/pages.mjs` in QMKit, and `labs/` in SRKit and GRKit. To find such branches, compare every
  branch with `main`. QMKit's `claude/last-six` was one, and was merged on 26 December.
- GRKit's `claude/dev` was 81 commits ahead of its `main` that day, and the last push to either is what the site shows. It is merged into `main` first, and from the switch
  on only `main` publishes.
- New labs may still be added meanwhile, in files of their own. They join in the last batch.
- Record how things are, for comparison later: a still or normalized SVG of every picture in both styles, every reading at three explicit times with a fixed seed, units, viewport, work per frame, and the list of all addresses that work. Record exact source, dependency pins, test results and verification limits. Include eligible additional kits in their own access-controlled baseline and preview.

**Test:** the tests of each kit pass on the commit that the run starts from, and a second recording is the same as the first.
**Undo:** nothing to undo.

## Stage 1: the shared code

**1a. Move it, change nothing.** One session. QMKit's kit comes here as it is, with the few lines that SRKit and GRKit change turned into settings of the kit. Then QMKit, SRKit
and GRKit take it from here by `labs-shared.lock`, one after the other, and their copies go. `tools/check.py` learns to let `.js`, `.mjs` and `.css` in.

**Test:** every still and reading is the same as in stage 0. The pages differ in nothing but the addresses of their scripts.

**1b. The contract.** One session writes down, as types with a comment for each, what a lab declares from now on: tags, level, related labs, what it is for, algorithms, assumptions,
limits, links, the kind of quantity of each setting and reading, the system it computes in, its colour theme, and how heavy it is. Every field may be missing at first, so all labs
go on working. After that the contract only grows.

**1c. The parts.** In parallel, each on the files of its own:

| Part | Files that it owns | Points of the plan |
| --- | --- | --- |
| Page | `page.js`, `open.js`, `apart.js`, `style.css`, the one `pages.mjs` that replaces three, the list of labs, hiding the panel, full screen, the note for a lab that is being fixed | 3, 4, 8, 9, 11, 21, 23 |
| Controls | `define.js`, `controls.js`, `panel.js`, units and conventions, how a lab rearranges its settings, starting over, steps | 2, 16, 21, 23 |
| Address | `given.js`, `advanced.js`, `saving.js`, `embed.js` with its switches, the slide component | 12, 14, 17, 20 |
| Colour | `style.js`, `colour.js`, `maps.js`, the physics themes, high contrast | 13, 14 |
| Drawing | `mount.js`, `pictures.js`, `run.js`, `draw.js`, the last step for HDR, the graphics setting, its benchmark and the loading bar, scrolling and hints on pictures, two fingers | 5, 15, 22, 23, 24 |
| Documentation | the builder for the kits' documentation and the explanation pages, with companions and LaTeX, and the stylesheet that the Lean libraries take too | 6, 10, 20 |
| Tests | the browser test, the test of the controls, the test of the work per frame, the test on real devices, comparison with stage 0 | 18 |

Scientific Graphics and claim evidence are part of Stage 1: the Drawing owner implements [GRAPHICS.md](GRAPHICS.md) without a parallel renderer; Documentation owns [CLAIMS.md](CLAIMS.md), and the Tests owner independently checks both. A source migration does not prove the backend. No new physics or proofs here.

Controls, Colour and Drawing meet in the contract, and Page and Address in the names of the settings in an address, which are fixed in 1b too.

**Test:** the tests of the parts, and all labs of all three kits still open, draw and compute the numbers of stage 0, though none has been changed yet. New stills are compared by a session
that did none of the work, which accepts a difference only if the plan asks for it.
**Undo:** the pin of a kit goes back by one commit. Published sites never saw any of it.

## Stage 2: four labs on trial

One session for each, in parallel. Only their declarations change. Together they need nearly everything that is new:

| Lab | Why this one |
| --- | --- |
| SRKit `twins` | The plain case: a 2D picture, a few settings, presets, sound, a thing to drag, real units, the spacetime theme |
| QMKit `quantum-fluid` | WebGPU, a worker, the quick test, heat maps and phase, 46 settings in groups, a research lab with limits to state |
| QMKit `standard-model` | Tools of its own that a declaration doesn't cover, played full screen, the particle themes, formulas |
| GRKit `merger` | Pictures of its own with WebGL and WebGPU, the heaviest lab of all, natural and real units, its own way of getting finer |

Each gets every field of the contract, its explanation page and its related labs.

Additional pilot: paired apparatus/chart view with per-lab layout, phase timeline, meaningful coordinate/units mapping, and the standalone/slide adapter. Include the scientific graphics gallery and representative claim mapping fixture. Expand the public/shared inputs only after the tests in GRAPHICS.md and CLAIMS.md pass.

**Test:** by tests and by a review session that built none of it: each lab in dark, light and high contrast, at 390, 820 and 1,440 pixels wide, with every control moved, by keyboard alone, with the panel hidden, in full screen, with reduced motion,
through a shared link and back, in natural units and in SI, offline, on every graphics level, and against its limit of work per frame. The readings are those of stage 0.
A session on a Mac then runs the device test on the four, on every device that is to hand.
**If the contract has to change,** it changes now. After this stage it is frozen.
One small piece of work inside a lab is done here too, as the example for all others: QMKit's `laser` says that its beam glows, so that the last step for HDR has something to show.
**Undo:** the lab's files go back to stage 0. The shared code runs labs without the new fields.

## Stage 3: all the rest, in parallel

**The labs, in ten batches.** A batch changes the declarations of its labs and no other file: the fields of the contract with the values of [LABS.md](LABS.md), the kind of quantity of every setting and reading, the notes sorted
into what the explanation page needs, groups where there are more than eight settings, and the labels and notes that `handoff/` asks for.

| Batch | Labs |
| --- | --- |
| Q1 | tunnelling, carpet, cat, feedback-cooling, jaynes-cummings, qubit-decoherence, squeezing, decoherence, gate-noughts, noughts |
| Q2 | sandbox, catch, golf, bowling, pool, galton, collapse, scars, eigenstates |
| Q3 | double-slit, aharonov-bohm, interpretations, path-integral, eraser, hofstadter, bloch-oscillations, topological-conveyor, fourier-flight |
| Q4 | noether, symmetry, perturbation, universe, quantum-field |
| Q5 | hydrogen, sculptor, periodic, starlight, cooling-arcade, spdc, laser, laser-amplifier, ghost, hong-ou-mandel, hanbury-brown-twiss |
| Q6 | bragg, superposed-bragg, interferometer, reference-frames, gravity-entanglement, condensate, fermi-sea, calm-condensate |
| Q7 | bloch, stern-gerlach, zeno, polarisers, epr, bell, teleportation, grover, shor, ion-gate, stirap-courier, density-matrix, number-states |
| S1 | SRKit without gravity: flyby, barn, train, clock, bell, diagram, speeds, turn, horizon, sky, jets, muons, ring, billiards, hail |
| S2 | SRKit with gravity: bend, lens, radar, orbiter, orbit, laplace |
| G1 | GRKit: orbits, lens, trip, message, generator |

**Beside them, in parallel:**

| Work | Where |
| --- | --- |
| Documentation of each kit in the shared design | `docs` and the docs builder of that kit, one session for each |
| A trial of the stylesheet on the Lean pages | the pages of `physlib_ColdAtoms`, made on the session's own computer and looked at in a browser. Nothing changes in that library |
| The page Physics Kits, and the links between the kits | `main` of this repository on a side branch, and the list of kits here |
| Offline | the worker, here, and one line in the build of each kit |
| The processor page and the headset scenes of QMKit | they get the shared style, tags and links, and no declaration |
| Tests of the whole | every lab has its fields, every link leads somewhere, every theme is safe for the colour-blind |

**Test for each batch:** what stage 2 asks of a lab, by the automated tests for all, and by a review session for every lab at one width of each kind. The readings are those of stage 0.
**Lists:** each batch strikes from `handoff/` what is mended and adds what broke. That is how the lists are ready at the end.
**Test for the stage:** each kit's site is built whole from its side branch, and the browser test goes through all of it.
**Undo:** batch by batch, since no two share a file.

## Stage 4: the look and the switch

1. The kit sites and the Physics Kits page are built from isolated side branches and previewed at commit-pinned private staging locations. Additional kits may stay owner-private; an unlisted public preview is never used for private code or data. Preserve standalone/offline exports.
2. A review session goes through all sites once more as a visitor, old addresses included.
3. A session on a Mac runs the device test (18 in the plan) over all labs, on that Mac and on the phones and tablets connected to it. What the shared code can mend is mended, and a lab that still misses goes on its list.
   The computers that nothing can drive open the page that runs all labs by itself.
4. Tony tries these, his one check:

| Try | On | Look at |
| --- | --- | --- |
| QMKit `laser` | a phone and a tablet with HDR | The beam is brighter than the white of the page. In full screen the panel hides and comes back |
| QMKit `hydrogen` | a phone | One finger turns the cloud, and two tip it and zoom |
| QMKit's headset scene `sculptor` | a headset | It opens, and a hand takes hold of the cloud |

5. On his explicit yes the coordinating session merges each approved side branch into its release branch in a coordinated switch and checks every live site. Private kits require a separate publication decision.

**Test:** the browser test against the live addresses, and every address of stage 0 still leads somewhere.
**Undo:** one revert of one merge in each repository, and the old site is published again. The pins point to fixed commits, so nothing that happens on this branch later can change a site.

## Stage 5: the lists go out

The lists in `handoff/` are brought up to date: what the overhaul has mended goes, what it broke comes first. One goes to whoever looks after QMKit, and those of SRKit and GRKit go together. Sending them waits for Tony's word, and
the labs are then mended kit by kit, outside this run.

## What waits for what

- 1a waits for stage 0, 1b for 1a, and the seven parts of 1c for 1b.
- The trial waits for all parts of 1c but the documentation of the kits and offline.
- The batches wait for the trial. They don't wait for each other.
- The documentation design can start with 1b, and Physics Kits any time after the Page part.
- The switch waits for everything but the labs that are on a list.

## Before the start

Stage 0 preparation is authorized. Until explicit release approval, nothing on a live site changes. These still need him:

- **A word on one merge**, since stage 0 can't end without it: GRKit's `claude/dev` into its `main`. That GRKit then publishes from `main` only is settled as a plan, and is no yes to the merge.
- **Each device prepared once:**
  - On each Mac: `safaridriver --enable` in a terminal, with the password of an administrator.
  - On each phone and tablet: Remote Automation switched on in Safari's advanced settings, a cable to the Mac, and "Trust". It has to be unlocked when a test starts.
  - To see 120 frames a second in Safari: its flag "Prefer Page Rendering Updates near 60fps" switched off.

These have a default, which is taken if he says nothing else:

1. **Areas, levels, tags and related labs:** as in [LABS.md](LABS.md).
2. **One attempt for a lab that breaks,** then the note "This lab is being fixed".
3. **The list of the other kits:** pinned with the shared code, so that a front page needs nothing from another site.
4. **The Lean libraries' documentation:** it keeps its own builder and takes the shared stylesheet after the switch, `physlib_ColdAtoms` first. The other four get the builder later (10 in the plan).
5. **Formulas:** Temml in the kits, KaTeX in the Lean libraries.
6. **Companions:** for the explanation pages of the labs, and not for the kits' guides.
7. **The preview:** commit-pinned, private HTTPS staging for review. Test browsers/devices separately where hosting restrictions differ. Never expose private sources using an unlisted public address.

Drafted by Claude Duet for Tony
