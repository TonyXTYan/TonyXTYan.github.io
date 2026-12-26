# Building it: stages, batches and tests

How [PLAN.md](PLAN.md) gets built in one run. On hold like the plan: nothing here starts before Tony says so. PLAN.md says what is wanted, this page
says in which order, who changes which file, how each stage is tested and how it is undone.

Tony looks once, at the end, at what only an eye or a hand can judge. Every other test is done by a session, also those on real devices.

## The rules of the run

- **No live site changes before the switch.** Work goes on side branches named `labs-shared-build`, one in each kit, and never on a branch that a kit publishes.
  GRKit publishes both `main` and `claude/dev`, and QMKit and SRKit publish `main`.
- **One owner for each file at a time.** The tables below say who. Someone who needs a change in a file of somebody else asks the owner for it and doesn't make it.
- **Physics stays.** No formula, number or method of a lab changes in this run. If one looks wrong, write it down and go on.
- **One session coordinates.** It alone merges into `labs-shared` and moves the pins of the kits. It keeps `PROGRESS.md` on this branch: the stage, what each batch
  has done, what is open. A session that has to take over starts there.
- **A stage begins when the one before it has passed its test.** Where a test fails, the same stage goes on. Tony is asked only if something can't be
  settled from the plan and is hard to undo.

## Stage 0: a firm start

One session.

- In each kit, everything that touches the shared files is merged or closed first, and until the switch nobody else changes them. The files are `demos/kit`, `demos/page.js`,
  `demos/open.js`, `demos/embed.js`, `demos/apart.js`, `demos/style.css` and `tools/pages.mjs` in QMKit, and `labs/` in SRKit and GRKit. To find such branches, compare every
  branch with `main`. On 26 December QMKit's `claude/last-six` was one, with changes in four files of the kit.
- GRKit's `claude/dev` was 81 commits ahead of its `main` that day, and the last push to either is what the site shows. It is merged into `main` first, and from the switch
  on only `main` publishes.
- New labs may still be added meanwhile, in files of their own. They join in the last batch.
- Record how things are, for comparison later: a still of every picture of every lab in both styles, every reading at three times with a fixed seed, the work per frame, and
  the list of all addresses that work.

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
| Page | `page.js`, `open.js`, `apart.js`, `style.css`, the one `pages.mjs` that replaces three, the list of labs, hiding the panel, full screen | 3, 4, 8, 9, 11, 21 |
| Controls | `define.js`, `controls.js`, `panel.js`, units and conventions, how a lab rearranges its settings | 2, 16, 21 |
| Address | `given.js`, `advanced.js`, `saving.js`, `embed.js`, the slide component | 12, 17, 20 |
| Colour | `style.js`, `colour.js`, `maps.js`, the physics themes, high contrast | 13, 14 |
| Drawing | `mount.js`, `pictures.js`, `run.js`, `draw.js`, the last step for HDR, the graphics setting and its benchmark | 5, 14, 15, 22 |
| Documentation | the builder for documentation and explanation pages, LaTeX | 6, 10, 20 |
| Tests | the browser test, the test of the controls, the test of the work per frame, the test on real devices, comparison with stage 0 | 18 |

Controls, Colour and Drawing meet in the contract, and Page and Address in the names of the settings in an address, which are fixed in 1b too.

**Test:** the tests of the parts, and all labs of all three kits still open, draw and compute the numbers of stage 0, though none has been changed yet. New stills are compared by a session
that did none of the work, which accepts a difference only if the plan asks for it.
**Undo:** the pin of a kit goes back by one commit. Published sites never saw any of it.

## Stage 2: four labs on trial

One session for each, in parallel. Together they need nearly everything that is new:

| Lab | Why this one |
| --- | --- |
| SRKit `twins` | The plain case: a 2D picture, a few settings, presets, sound, a thing to drag, real units, the spacetime theme |
| QMKit `quantum-fluid` | WebGPU, a worker, heat maps and phase, 46 settings in groups, a research lab with limits to state |
| QMKit `standard-model` | Tools of its own that a declaration doesn't cover, settings that it presents itself, played full screen, the particle themes, formulas |
| GRKit `merger` | Pictures of its own with WebGL and WebGPU, the heaviest lab of all, natural and real units, its own way of getting finer |

Each gets every field of the contract, its explanation page and its related labs, and loses what the page now does for it.

**Test:** by tests and by a review session that built none of it: each lab in dark, light and high contrast, at 390, 820 and 1,440 pixels wide, with every control moved, by keyboard alone, with the panel hidden, in full screen, with reduced motion,
through a shared link and back, in natural units and in SI, offline, on every graphics level, and against its limit of work per frame. The readings are those of stage 0.
A session on a Mac then runs the device test on the four, on every device that is to hand.
**If the contract has to change,** it changes now. After this stage it is frozen.
**Undo:** the lab's files go back to stage 0. The shared code runs labs without the new fields.

## Stage 3: all the rest, in parallel

**The labs, in ten batches.** A batch changes the files of its labs and the parts that it owns, and no others. Batches were cut so that labs with parts in common are together. What
more than one batch uses is not changed in this stage: `parts/sim.js` in QMKit, and `parts/draw.js` in SRKit.

| Batch | Labs | Shared parts it owns |
| --- | --- | --- |
| Q1 | tunnelling, carpet, cat, feedback-cooling, jaynes-cummings, qubit-decoherence, squeezing, decoherence, gate-noughts, noughts | phase-space, decay, spin-ball, noughts-rules |
| Q2 | sandbox, catch, golf, bowling, pool, galton, collapse, scars, eigenstates | table, billiard, shapes |
| Q3 | double-slit, aharonov-bohm, interpretations, path-integral, eraser, hofstadter, bloch-oscillations, topological-conveyor, fourier-flight | slits |
| Q4 | noether, symmetry, perturbation, universe, quantum-field | phase-field, phase-law, glide, law-sheet, lift, pair-view, steps, and what `standard-model` left |
| Q5 | hydrogen, sculptor, periodic, starlight, cooling-arcade, spdc, laser, laser-amplifier, ghost, hong-ou-mandel, hanbury-brown-twiss | spectra, laser, laser-view, lasing |
| Q6 | bragg, superposed-bragg, interferometer, reference-frames, gravity-entanglement, condensate, fermi-sea, calm-condensate | helium |
| Q7 | bloch, stern-gerlach, zeno, polarisers, epr, bell, teleportation, grover, shor, ion-gate, stirap-courier, density-matrix, number-states | |
| S1 | SRKit without gravity: flyby, barn, train, clock, bell, diagram, speeds, turn, horizon, sky, jets, muons, ring, billiards, hail | slice, doppler |
| S2 | SRKit with gravity: bend, lens, radar, orbiter, orbit, laplace | trust, exact, gravity |
| G1 | GRKit: orbits, lens, trip, message, generator | lens-view, sky, shades, card |

Some labs take code from another lab's file, `bowling` from `tunnelling` for example. They read it and leave it as it is.

**Beside them, in parallel:**

| Work | Where |
| --- | --- |
| Documentation of each kit in the shared design | `docs` and the docs builder of that kit, one session for each |
| The page Physics Kits, and the links between the kits | `main` of this repository on a side branch, and the list of kits here |
| Offline | the worker, here, and one line in the build of each kit |
| The processor page and the headset scenes of QMKit | they get the shared style, tags and links, and no declaration |
| Tests of the whole | every lab has its fields, every link leads somewhere, every theme is safe for the colour-blind |

**Test for each batch:** what stage 2 asks of a lab, by the automated tests for all, and by a review session for every lab at one width of each kind. The readings are those of stage 0.
**Test for the stage:** each kit's site is built whole from its side branch, and the browser test goes through all of it.
**Undo:** batch by batch, since no two share a file.

## Stage 4: the look and the switch

1. The three sites and the Physics Kits page are built from the side branches and put where only someone with the address finds them, beside the live ones.
2. A review session goes through all sites once more as a visitor, old addresses included.
3. A session on a Mac runs the device test (18 in the plan) over all labs, on that Mac and on the phones and tablets connected to it, and faults are fixed until it passes. The computers that nothing can drive
   open the page that runs all labs by itself.
4. Tony tries these, and nothing else:

| Try | On | Look at |
| --- | --- | --- |
| QMKit `laser` | a phone and a tablet with HDR | The beam is brighter than the white of the page. In full screen, parts drag with a finger, and the panel comes back |
| QMKit `hydrogen` | a phone | The cloud turns easily under a finger |
| QMKit's headset scene `sculptor` | a headset | It opens, and a hand takes hold of the cloud |

5. On his yes the coordinating session merges the side branches into `main`, all three kits and this repository in one go, and checks every live site.

**Test:** the browser test against the live addresses, and every address of stage 0 still leads somewhere.
**Undo:** one revert of one merge in each repository, and the old site is published again. The pins point to fixed commits, so nothing that happens on this branch later can change a site.

## What waits for what

- 1a waits for stage 0, 1b for 1a, and the seven parts of 1c for 1b.
- The trial waits for all parts of 1c but the documentation of the kits and offline.
- The batches wait for the trial. They don't wait for each other.
- The documentation design can start with 1b, and Physics Kits any time after the Page part.
- The switch waits for everything.

## To be decided before the start

Tony prepares each device once, before the run:

- On each Mac: `safaridriver --enable` in a terminal, with the password of an administrator.
- On each phone and tablet: Remote Automation switched on in Safari's advanced settings, a cable to the Mac, and "Trust". It has to be unlocked when a test starts.
- To see 120 frames a second in Safari: its flag "Prefer Page Rendering Updates near 60fps" switched off.

These need an answer, so that the run needn't stop. Each has what is done if nobody says otherwise.

1. **Areas, levels and related labs:** the proposed table is taken as it is, with Tony's corrections.
2. **Units where a lab has no scale of its own:** natural units only. SI is offered where the lab has a mass and a length.
3. **Labs inside other pages:** they stay dark unless the page says otherwise.
4. **The list of the other kits:** pinned with the shared code, so that a front page needs nothing from another site.
5. **The Lean libraries' documentation:** the shared design is made to fit it, and it moves over after the switch.
6. **A preview at an address that nobody links to:** yes. Phones and tablets need it, because WebGPU works only at a secure address.
7. **GRKit publishes from `main` only, once `claude/dev` is merged:** yes.

Drafted by Claude Duet for Tony
