# QMKit: labs that need work after the overhaul

For whoever looks after QMKit. The shared pages are live since 1 January 2027, so the work inside the labs can start.

- 51 points are open, in 54 labs. All were read again in the code at commit `8fddd4b`, which is what was live on 1 January 2027, and tried on no phone. So look before you mend.
- Files are under `demos/`. Line numbers belong to that commit.
- **Who:** "Lab" is work in the lab. "Page" waits for the shared code and needs nothing in the lab yet. "Page + lab" needs a small change in the lab once the shared part is there. 11 points wait for the page: hints on the picture, room for every row of buttons, the question before a choice on the picture, and settings that don't count just now (23 in [PLAN.md](../PLAN.md)).
- A finger that goes up or down scrolls the page past a picture, a tap sets a point and a stroke near a mark drags it. `kit/gentle.js` does that, and a lab takes it up with `gentle(hand, { takes, near })`.
- No physics changes.

Mended since the first list: `laser-amplifier` (both), `quantum-fluid` (touch), `superposed-bragg` (touch), `bowling` (touch), `collapse` (touch).

## Controls and touch, most needed first

| Lab | Weight | About | What is wrong | Where | Suggestion | Who |
| --- | --- | --- | --- | --- | --- | --- |
| `gate-noughts` | High | Touch | All seven buttons always stand there on a phone, in two or three rows, and room is kept for one row only, so they cover the strip and the gates | `gate-noughts.js`:669-674, 212-215; `kit/mount.js`:390 | "Agree" and "Play on" only while there is an offer. The page then keeps room for every row | Page + lab |
| `superposed-bragg` | Medium | Controls | The words say "or on the phases for another φ_m" on a phone, where that picture is not drawn | `superposed-bragg.js`:610, 680 | Say it only where that picture is drawn | Lab |
| `gravity-entanglement` | Medium | Touch | On a phone with little height (stage under about 420 points) the picture of the two masses is not drawn | `parts/gravity-view.js`:32, 40, 73 | Ask whether the picture is wider than high, and not how high it is | Lab |
| `gravity-entanglement` | Medium | Controls | Nothing says that the masses can be dragged. The scroll that changed mass and distance is mended | `parts/gravity-view.js`:135; `gravity-entanglement.js`:147 | A hint | Page + lab |
| `gate-noughts` | Medium | Touch | A finger sees what a gate would do only while it presses, and lifting plays the move | `gate-noughts.js`:349, 353, 359 | First tap shows, second tap plays | Lab |
| `gate-noughts` | Medium | Touch | Dragging a CNOT up or down is taken for a scroll, and the gates are about 24 points high on a low phone | `gate-noughts.js`:333, 219 | The finger takes hold in `down` (the top of `kit/pictures.js` says how), and gates at least 40 high | Lab |
| `noughts` | Medium | Touch | A drag up or down from one square to another scrolls the page, though the words offer it | `noughts.js`:285, 540 | The finger takes hold in `down` (the top of `kit/pictures.js` says how), held from an open square | Lab |
| `standard-model` | Medium | Touch | A tap on a joined line cuts it at once | `parts/standard-model-view.js`:862; `standard-model.js`:1147 | First tap picks the line and names it, a second one cuts | Lab |
| `standard-model` | Medium | Controls | "Restart" and another process to find throw the board and its undo away | `standard-model.js`:113-127, 1038; `kit/mount.js`:988; `kit/run.js`:38 | Keep the old board in the undo | Lab |
| `starlight` | Medium | Touch | The threads show only while a row is held, and lifting the finger picks it | `starlight.js`:247, 249, 406 | First tap shows the threads, second tap picks | Lab |
| `eigenstates` | Medium | Touch | There is no button to stretch the box, only the left arrow key | `eigenstates.js`:545-547, 838 | A button "Stretch" | Lab |
| `interferometer` | Medium | Touch | A single microsecond is for arrow keys only, and which clouds a pulse will join is named only under a mouse | `interferometer.js`:473, 506, 621 | Two buttons for a microsecond, and the label for the held pulse too | Lab |
| `catch` | Medium | Touch | The trap sits right under the finger, and squeezing needs a second hand to hold the button | `catch.js`:159, 167, 271 | The trap moves as the finger moves, from wherever it is. The button switches on and off | Lab |
| `golf` | Medium | Touch | A stray tap is a putt, and nothing says how to call one off | `golf.js`:199-206; `sandbox.js`:144-147 | A ring of 24 points, "let go here to cancel", and no putt under 8 points | Lab |
| `pool` | Medium | Touch | A stray tap is a shot, called off only very near the ball, and nothing says so | `pool.js`:441, 468-487 | As in golf | Lab |
| `density-matrix` | Medium | Touch | A mere tap on a cell changes the matrix, the cells are small with two qubits, and there is no undo | `density-matrix.js`:325-328, 336-349, 591 | Pull from where the finger started, with gain and after 5 points. Undo | Lab |
| `hofstadter` | Medium | Touch | There is no undo for a cut, and "Mend the lattice" starts the run again. The scroll that cut sites away is mended | `hofstadter.js`:280-284, 626 | An undo that brings the wave back | Lab |
| `perturbation` | Medium | Touch | A plain tap on the change replaces it by "Drawn by hand", and its panel is no larger on a phone. A scroll no longer does it | `perturbation.js`:54, 440-442 | Draw only by a sideways stroke, and a larger panel on a phone | Lab |
| `perturbation` | Medium | Controls | There is no button to undo a stroke or clear a drawing | `parts/perturbed.js`:307-314; `perturbation.js`:464 | Two buttons | Lab |
| `spdc` | Medium | Touch | "Drag to turn" is not written on a phone | `parts/spdc-view.js`:39, 150-153 | Always say it | Page + lab |
| `polarisers` | Medium | Controls | Nothing says that a filter can be dragged round, a name pressed or the ball turned, and a name acts on the press and not on lifting | `polarisers.js`:210, 219-220, 646, 365 | Outline the names always, a hint, and act on lifting | Page + lab |
| `stern-gerlach` | Medium | Touch | The angle is written only below the magnet, where the finger can cover it with three magnets | `stern-gerlach.js`:546-550 | Show the angle above the finger | Lab |
| `bragg` | Medium | Touch | The map is only about 61 points high on a phone. Dragging and scrolling on it are mended | `bragg.js`:494-503 | A higher map on a phone | Lab |
| `scars` | Medium | Touch | A finger that scrolls past the chart jumps to another level, and there are no buttons for one level up or down | `scars.js`:418, 513 | Pick on lifting, and buttons for one up and down | Page + lab |
| `symmetry` | Medium | Touch | On a phone the two pictures are small, and the hint to drag is left out when they are 170 points wide or less | `parts/pair-view.js`:203, 233; `parts/turned.js`:482 | Hint always, and the two pictures wider on a phone | Page + lab |
| `noether` | Medium | Touch | The hint is left out where the floor is 150 points high or less, and the moved copy goes when the finger lifts | `parts/noether-floor.js`:226; `parts/noether-ball.js`:147 | Hint always, and keep the copy until a tap | Page + lab |
| `interpretations` | Medium | Touch | In Many worlds a tap more than 22 points from a branch end goes back to all four panels, and the picture has no button for that | `interpretations.js`:328, 330 | Take the nearest end. Go back by a button | Lab |
| `fourier-flight` | Medium | Touch | The brush ring is drawn only for the keyboard brush, never for a finger, and the brush is no larger for a finger | `fourier-flight.js`:159-161, 238 | Draw its ring, larger for a finger | Lab |
| `fourier-flight` | Medium | Controls | Eight settings stand in the main list with the same names, and "Reload preset" empties the undo | `fourier-flight.js`:50, 264-271, 281 | Four of them under advanced, plain names, and keep the undo | Lab |
| `sandbox` | Medium | Controls | No button on the picture brings back the scene's own ground: there is only "Clear the wave" and Undo, and picking another scene drops the undo | `sandbox.js`:79, 306-309 | "Start over" on the page, and scenes in the undo | Page + lab |
| `universe` | Medium | Controls | "Start again" and "Start from" throw away a universe built by hand, with its undo | `universe.js`:43, 162; `kit/mount.js`:984 | Keep it in the undo | Lab |
| `number-states` | Medium | Controls | The comb can't be dragged outside "You ask", the lab opens in "Steady stream", and the two settings are called "Yes for every" and "Counted from" | `number-states.js`:210, 241, 404, 409-410 | A press on it changes over. Plain names for its two settings | Lab |
| `topological-conveyor` | Medium | Controls | "Start again" and "Run delivery" don't say which one counts, and δ, Δ and b have no notes | `topological-conveyor.js`:247-249, 265-267 | "Try it" and "Deliver", and notes | Lab |
| `stirap-courier` | Medium | Controls | "Reset contract" resets the time alone, and the slider reads "Pump after Stokes −18%" | `stirap-courier.js`:60, 118, 131 | Reset the pulses too. "Stokes 18% ahead" | Lab |
| `laser` | Medium | Both | A tap on a greyed part gives no reason, the cavity's length isn't shown on a phone, and names in the tray are 9 pixels there | `parts/laser-view.js`:313-315, 505, 630, 969 | Show the reason and the length, and larger names | Lab |
| `sculptor` | Medium | Controls | The eight sliders have only state names and show a share, so moving one changes the numbers of the others | `sculptor.js`:16, 160-161 | Plain names, and the slider's own amount | Lab |
| `hong-ou-mandel` | Medium | Controls | The delay is grey at the start, with no reason given | `hong-ou-mandel.js`:132, 134 | Moving it takes over from the sweep | Lab |
| `shor` | Medium | Controls | "Base a" runs to 89 whatever N is, and "drawn for each run" is no choice of its own | `shor.js`:118 | End at N − 2, and a choice of its own for "drawn" | Lab |
| `bell` | Medium | Controls | The detectors turn only by sliders | `bell.js`:25-28, 48 | Drag an arm round | Lab |
| `decoherence` | Medium | Controls | Ten settings stand in the main list at the start, ungrouped | `decoherence.js`:140-150 | Two of them under advanced, or groups | Lab |
| `cooling-arcade` | Low | Touch | A press on a slider away from its knob makes the value jump, and the five long round names are unchanged and stand in one row that has to scroll | `cooling-arcade.js`:20, 44; `parts/mot-view.js`:44; `parts/mot-rounds.js`:14-18 | Move from where the knob is. Shorter names | Lab |
| `path-integral` | Low | Controls | The detector can't be dragged | `path-integral.js`:24, 57 | Drag it up and down | Lab |
| `teleportation` | Low | Controls | Alice's arrow has only its two sliders | `teleportation.js`:188-189, 221 | The ring from `decoherence` | Lab |
| `periodic`, `epr` | Low | Controls | `periodic`: The buttons "Real / No repulsion / No exclusion" on the picture don't say that they are about the electrons. `epr`: The buttons "Position / Momentum / Either" on the picture don't say what they ask. | `periodic.js`:989, 994; `kit/mount.js`:979, 1015; `epr.js`:39, 52 | The page writes the question before it | Page |
| `carpet`, `jaynes-cummings` | Low | Controls | `carpet`: No visible word says that a press on the picture picks the time. `jaynes-cummings`: No visible word says that a press on the curve picks the time. | `carpet.js`:43, 49-52; `jaynes-cummings.js`:327, 339, 343-350 | A hint | Page |
| `bloch`, `condensate`, `zeno` | Low | Controls | `bloch`: "Wait between the pulses" is grey at the start, with no reason. `condensate`: "Temperature" is grey at the start, with no reason. `zeno`: The width of the band and the distance from its centre are grey at the start, with no reason. | `bloch.js`:37; `kit/controls.js`:231, 234; `condensate.js`:106; `zeno.js`:158-159 | Hidden until they count | Page |
| `qubit-decoherence` | Low | Controls | "Qubits in the state 1" runs to 40 whatever the number of qubits; its words stop at the right number, but the slider goes on | `qubit-decoherence.js`:155 | A limit that follows | Lab |
| `fermi-sea` | Low | Controls | The button says "Start again" and not "with other atoms" | `fermi-sea.js`:275; `kit/mount.js`:984 | `again: { label: … }` | Lab |
| `hydrogen`, `sculptor` | Low | Controls | `hydrogen`: The state names have no word on what they mean, and there are no presets. `sculptor`: The state names have no word beside them on what they mean; presets are there, as they were before. | `hydrogen.js`:11, 23-24; `sculptor.js`:16, 160-162 | A note and a few presets | Lab |
| `cat`, `eraser`, `ghost`, `hanbury-brown-twiss`, `ion-gate`, `squeezing` | Low | Controls | `cat`: Settings such as "Rate of two-body loss, κ₂" and "Phase diffusion" have no note. `eraser`: "Phase the partner is asked about" and "Entanglement of the pair" have no note. `ghost`: "Object and camera are in", "Less those by chance" and "Distance between a pair's two places" have no note. `hanbury-brown-twiss`: "How full the fullest helium-3 state is" has no note. `ion-gate`: "Loops" and "Error in the detuning" have no note. `squeezing`: "From Husimi to P, s" and the ways to squeeze have no note. | `cat.js`:171-176; `eraser.js`:29-30; `ghost.js`:38, 40, 42; `hanbury-brown-twiss.js`:289; `ion-gate.js`:66-67; `squeezing.js`:251-255 | A note each | Lab |
| `feedback-cooling` | Low | Controls | "Under the picture" and "Watch" stand among the eight main settings | `feedback-cooling.js`:291-292 | Under advanced | Lab |

Nothing found in: `tunnelling`, `aharonov-bohm`, `bloch-oscillations`, `quantum-field`, `reference-frames`, `grover`, `calm-condensate`, `galton`.

Drafted by Claude Duet for Tony
