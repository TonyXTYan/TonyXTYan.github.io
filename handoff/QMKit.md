# QMKit: labs that need work after the overhaul

For whoever looks after QMKit. **Not to be started yet:** the shared pages come first ([PLAN.md](../PLAN.md)), or controls would be mended that are about to be replaced.

- 59 of 67 labs are here. 52 need work inside the lab, and for the others the shared page is enough. 28 have something about touch and 38 about clear controls.
- Everything here was read in the code at commit `a5d5b83`, and tried on no phone. Sizes are reckoned for a screen 390 points wide, so look before you mend.
- Files are under `demos/`. Line numbers belong to that commit. `standard-model` and `universe` have changed since, so look there first.
- **Who:** "Page" is mended by the shared code in the overhaul (23 in the plan), "Lab" is work in the lab, and "Page + lab" needs a small change in the lab once the shared part is there.
- No physics changes. Faults in the layout are in [AUDIT.md](../AUDIT.md).

## Broken by the overhaul

Nothing yet. The run fills this in: what broke, how to see it, the commit, and what was tried.

## Controls and touch, most needed first

| Lab | Weight | About | What is wrong | Where | Suggestion | Who |
| --- | --- | --- | --- | --- | --- | --- |
| `gate-noughts` | High | Touch | On a phone its seven buttons take two or three rows, and room is kept for one. They cover the strip that explains the gate in hand, and then the gates | `gate-noughts.js`:212, 669 | "Agree" and "Play on" only while there is an offer. The page then keeps room for every row | Page + lab |
| `laser-amplifier` | High | Both | The graphs run to the bottom edge, so the buttons lie on their lower part and their axis, at every width | `laser-amplifier.js`:114 | Take `room` off the height in `layout` | Lab |
| `quantum-fluid` | High | Touch | `scroll: "free"` stands beside `hand` and not in it, where the page looks for it. So a finger can't scroll the page anywhere on the picture | `quantum-fluid.js`:125 | Move it into `hand`. One line | Lab |
| `superposed-bragg` | Medium | Touch | The map is set up and down only, and vertical strokes go to the page. So a finger can't drag it, and a scroll that starts there changes ω_m | `superposed-bragg.js`:593, 692 | `scroll: "free"`, hold near the line, set by a tap elsewhere | Page + lab |
| `superposed-bragg` | Medium | Controls | The words tell of dragging on the phases, a picture that a phone doesn't get | `superposed-bragg.js`:610, 678 | Say it only where that picture is drawn | Lab |
| `gravity-entanglement` | Medium | Touch | On a phone held upright the picture of the two masses, the thing to drag, isn't drawn | `parts/gravity-view.js`:46 | Ask whether the picture is wider than high, and not how high it is | Lab |
| `gravity-entanglement` | Medium | Controls | Nothing says that the masses can be dragged. In "Where it could work" a scroll that starts anywhere changes mass and distance | `parts/gravity-view.js`:119, 122 | A hint, and hold only near the point | Page + lab |
| `gate-noughts` | Medium | Touch | What a gate would do shows only under a mouse. A finger sees it while pressing, and lifting plays the move | `gate-noughts.js`:334, 431 | First tap shows, second tap plays | Lab |
| `gate-noughts` | Medium | Touch | Dragging a CNOT up or down is taken for a scroll. Two taps work. The gates are about 24 points high on a low phone | `gate-noughts.js`:220, 333 | `scroll: "free"`, and gates at least 40 high | Lab |
| `noughts` | Medium | Touch | "Or drag from one to the other" fails up and down, for the same reason | `noughts.js`:285 | `scroll: "free"`, held from an open square | Lab |
| `standard-model` | Medium | Touch | A tap on a joined line cuts it at once. With a mouse one can look first | `parts/standard-model-view.js`:830 | First tap picks the line and names it, a second one cuts | Lab |
| `standard-model` | Medium | Controls | "Restart", and another process to find, throw the board and its undo away | `standard-model.js`:933 | Keep the old board in the undo | Lab |
| `starlight` | Medium | Touch | The threads that show which lines match appear only while a row is held, and lifting the finger picks it. A wrong pick costs seconds | `starlight.js`:246, 388 | First tap shows the threads, second tap picks | Lab |
| `eigenstates` | Medium | Touch | The box can be stretched only with the left arrow key. There is a button for squeezing alone | `eigenstates.js`:543, 838 | A button "Stretch" | Lab |
| `interferometer` | Medium | Touch | A pulse moves by a microsecond only with the arrow keys. A finger's point is about 8. Which clouds a pulse will join shows only under a mouse | `interferometer.js`:500, 619 | Two buttons for a microsecond, and the label for the held pulse too | Lab |
| `catch` | Medium | Touch | The finger hides the trap and the electron, and squeezing needs a second hand on the button | `catch.js`:152, 270 | The trap moves as the finger moves, from wherever it is. The button switches on and off | Lab |
| `golf` | Medium | Touch | A stray tap is a putt. It is called off only within about 5 points of the ball, and nothing says so | `golf.js`:187 | A ring of 24 points, "let go here to cancel", and no putt under 8 points | Lab |
| `pool` | Medium | Touch | As in golf, within about 15 points | `pool.js`:440 | As in golf | Lab |
| `bowling` | Medium | Touch | A scroll that starts on the lane aims the ball anew | `bowling.js`:333 | Put the old aim back when the browser takes the stroke | Lab |
| `density-matrix` | Medium | Touch | With two qubits a cell is about 38 points and its arrow's whole range 17, less than a fingertip. A mere tap changes the matrix, with no undo | `density-matrix.js`:283, 337 | Pull from where the finger started, with gain and after 5 points. Undo | Lab |
| `hofstadter` | Medium | Touch | A finger that means to scroll cuts away sites, and mending starts the run again | `hofstadter.js`:263, 521 | Cut only by a tap or a sideways stroke, and an undo that brings the wave back | Lab |
| `perturbation` | Medium | Touch | A touch on the change replaces it by "Drawn by hand" at once, on a panel of 163 × 68 points | `perturbation.js`:41, 431 | Draw only by a sideways stroke, and larger on a phone | Lab |
| `perturbation` | Medium | Controls | A drawing can't be undone or cleared | `parts/perturbed.js`:298 | Two buttons | Lab |
| `spdc` | Medium | Touch | "Drag to turn" is written only on a crystal wider than 220 points. On a phone it has 217 | `parts/spdc-view.js`:149 | Always say it | Page + lab |
| `polarisers` | Medium | Controls | Nothing says that a filter can be dragged round, that its name can be pressed, or that the ball turns | `polarisers.js`:221, 259, 354 | Outline the names always, a hint, and act on lifting | Page + lab |
| `stern-gerlach` | Medium | Touch | With three magnets the finger covers magnet, knob and angle | `stern-gerlach.js`:227, 440 | Show the angle above the finger | Lab |
| `collapse` | Medium | Touch | A map with two directions gives the vertical one to the page, so λ can only be tapped, and a scroll changes both | `collapse.js`:199, 270 | As superposed-bragg | Page + lab |
| `bragg` | Medium | Touch | As collapse, on a map about 61 points high | `bragg.js`:426, 491 | As superposed-bragg, and a higher map on a phone | Page + lab |
| `scars` | Medium | Touch | A finger that scrolls past the chart jumps to another level. 500 levels stand on about 300 points, with no step of one | `scars.js`:416, 485 | Pick on lifting, and buttons for one up and down | Page + lab |
| `symmetry` | Medium | Touch | The pictures that are turned are about 90 points on a phone. The hint is left out there, and the finger hides what it turns | `parts/pair-view.js`:192, 233; `parts/turned.js`:482 | Hint always, and the two pictures wider on a phone | Page + lab |
| `noether` | Medium | Touch | "Drag the floor round" is left out on a phone. The moved copy goes when the finger lifts | `parts/noether-floor.js`:226; `parts/noether-ball.js`:148 | Hint always, and keep the copy until a tap | Page + lab |
| `interpretations` | Medium | Touch | In "Many worlds" a tap beside a branch goes back to all four panels. Branches end about 18 points apart | `interpretations.js`:329 | Take the nearest end. Go back by a button | Lab |
| `fourier-flight` | Medium | Touch | A finger never sees the brush, about 8 points wide | `fourier-flight.js`:155, 236 | Draw its ring, larger for a finger | Lab |
| `fourier-flight` | Medium | Controls | Eight settings, with names like "Density display exponent". "Reload preset" empties the undo | `fourier-flight.js`:49, 264 | Four of them under advanced, plain names, and keep the undo | Lab |
| `sandbox` | Medium | Controls | After painting, the scene's own ground can't be had back | `sandbox.js`:291 | "Start over" on the page, and scenes in the undo | Page + lab |
| `universe` | Medium | Controls | "Start again" and "Start from" throw away a universe built by hand, with its undo | `universe.js`:167 | Keep it in the undo | Lab |
| `number-states` | Medium | Controls | The comb can be dragged only in "You ask", and the lab opens in "Steady stream" | `number-states.js`:210, 409 | A press on it changes over. Plain names for its two settings | Lab |
| `topological-conveyor` | Medium | Controls | "Start again" and "Run delivery" look the same, and only the second counts. δ, Δ and b have no notes | `topological-conveyor.js`:246, 263 | "Try it" and "Deliver", and notes | Lab |
| `stirap-courier` | Medium | Controls | "Reset contract" resets the time alone. "Pump after Stokes −18%" is a double negative | `stirap-courier.js`:60, 115 | Reset the pulses too. "Stokes 18% ahead" | Lab |
| `laser` | Medium | Both | A tap on a greyed part gives no reason. On a phone the length of the cavity isn't shown while the mirror is dragged, and names in the tray are 9 pixels | `parts/laser-view.js`:475, 600, 917 | Show the reason and the length, and larger names | Lab |
| `sculptor` | Medium | Controls | Eight sliders called "2s, 2p₀, 2p₊₁…" that show a share, so moving one changes the numbers of the others | `sculptor.js`:14, 160 | Plain names, and the slider's own amount | Lab |
| `hong-ou-mandel` | Medium | Controls | The delay, the main control, is grey at the start and doesn't say why | `hong-ou-mandel.js`:132 | Moving it takes over from the sweep | Lab |
| `shor` | Medium | Controls | "Base a" runs to 89 whatever N is. At 21 most of the slider does nothing | `shor.js`:118 | End at N − 2, and a choice of its own for "drawn" | Lab |
| `bell` | Medium | Controls | The detectors look like dials and turn only by sliders | `bell.js`:20, 104 | Drag an arm round | Lab |
| `decoherence` | Medium | Controls | Ten settings at the start | `decoherence.js`:160 | Two of them under advanced, or groups | Lab |
| `cooling-arcade` | Low | Touch | A press beside the knobs makes a value jump. Five round names don't fit a phone | `parts/mot-view.js`:22; `parts/mot-rounds.js`:15 | Move from where the knob is. Shorter names | Lab |
| `path-integral` | Low | Controls | The detector can't be dragged | `path-integral.js`:24 | Drag it up and down | Lab |
| `teleportation` | Low | Controls | Alice's arrow has two sliders and can't be dragged | `teleportation.js`:188 | The ring from `decoherence` | Lab |
| `periodic`, `epr` | Low | Controls | The choice on the picture, "Real / No repulsion / No exclusion" or "Either", doesn't say of what | `periodic.js`:985; `epr.js`:37 | The page writes the question before it | Page |
| `carpet`, `jaynes-cummings` | Low | Controls | No visible word says that a press picks the time | `carpet.js`:42; `jaynes-cummings.js`:337 | A hint | Page |
| `bloch`, `condensate`, `zeno` | Low | Controls | Settings that are grey at the start, with no reason | `bloch.js`:36; `condensate.js`:106; `zeno.js`:158 | Hidden until they count | Page |
| `qubit-decoherence` | Low | Controls | "Qubits in the state 1" runs to 40 whatever the number of qubits | `qubit-decoherence.js`:155 | A limit that follows | Lab |
| `fermi-sea` | Low | Controls | The button says "Start again" and not "with other atoms", because `again` is a text where the page wants an object | `fermi-sea.js`:275 | `again: { label: … }` | Lab |
| `hydrogen`, `sculptor` | Low | Controls | Names of states with no word on what they mean | `hydrogen.js`:11 | A note and a few presets | Lab |
| `cat`, `double-slit`, `eraser`, `ghost`, `hanbury-brown-twiss`, `ion-gate`, `squeezing` | Low | Controls | A setting whose name can't be understood without a note | `params` of each | A note each | Lab |
| `feedback-cooling` | Low | Controls | Two of eight settings only change what is shown | `feedback-cooling.js`:288 | Under advanced | Lab |

Nothing found in: `tunnelling`, `aharonov-bohm`, `bloch-oscillations`, `quantum-field`, `reference-frames`, `grover`, `calm-condensate`, `galton`.

Drafted by Claude Duet for Tony
