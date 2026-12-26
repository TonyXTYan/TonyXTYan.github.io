# The audit: the labs on 26 December 2026

Read only: nothing was changed. It covers 67 labs of QMKit at commit `a5d5b83`, 22 of SRKit at `5b8fd46` and 6 of GRKit at `75f9584`.

**No lab was found to compute wrong physics.** The faults are in how pages are laid out, in controls that aren't clear, and in touch.

| Kit | Labs | With something to improve in controls or touch | Of these, need work inside the lab | Touch | Controls |
| --- | --- | --- | --- | --- | --- |
| [QMKit](handoff/QMKit.md) | 67 | 59 | 52 | 28 | 38 |
| [SRKit](handoff/SRKit.md) | 22 | 17 | 17 | 13 | 15 |
| [GRKit](handoff/GRKit.md) | 6 | 5 | 5 | 4 | 2 |

Many are small, such as a missing note beside a setting. The lists put the worst first.

## What was done, and what wasn't

- **Controls:** every choice and both ends of every slider were run for 92 labs. None failed, and none did nothing without being greyed out. About 15 heavy labs were cut off before all of their settings had been tried.
- **Pictures:** the picture that each of 92 labs opens with was drawn and looked at.
- **In a browser:** only eight labs were opened live, at 1,440 or 500 pixels wide: `symmetry`, `reference-frames`, `laser`, `polarisers` and `universe` in QMKit, `twins` in SRKit, `orbits` and `merger` in GRKit. The others may have
  faults in their layout that nobody has seen.
- **Touch and clear controls:** read in the code of every lab, and tried on no phone. Sizes are reckoned for a screen 390 points wide.
- **Not looked at:** the headset scenes, and what QMKit's `claude/last-six` brought when it was merged that evening. It changed `standard-model`, `universe` and five files of the kit, so line numbers there have moved since.

## Faults in the layout

"Seen" is on a live page, "still" in a rendered picture of 560 × 380, and the rest is from the code. The last column says who mends it: the shared page in the run, or the lab later.

| Lab | What happens | Better | Weight | Found | Mended by |
| --- | --- | --- | --- | --- | --- |
| `laser` | On a laptop the settings of a group sit in a box about 100 pixels high with its own scroll bar | All settings of a group in view | High | Seen | Page |
| `quantum-fluid`, `spdc`, `gravity-entanglement`, `perturbation` | The same box | The same | Medium | Code | Page |
| 22 labs of QMKit with modes, such as `symmetry` | The same choice stands on the picture and among the settings | Once, on the picture | Medium | Seen in two | Page |
| 8 labs of QMKit and 13 of SRKit | The picture can be dragged and does nothing with keys | Keys, or a control that does the same | Medium | Code | Lab |
| All labs that show phase | Phases about 75° apart look the same to a red-green colour-blind eye | A second map that varies in brightness | Medium | Simulated | Page |
| `standard-model`, `universe` | Charged leptons and the Higgs look alike to the colour-blind, and neutrinos and gluons in the light style | Colours that stay apart | Medium | Simulated | Page |
| `universe` | Two lists in a row are both called "Our universe" | Two names | Medium | Seen | Declaration |
| `reference-frames` | Two labs in one, 22 settings, and a time in "jumps or seconds" | The choice between the two first, each with its own unit | Medium | Seen | Declaration, then lab |
| 26 labs of QMKit | Settings that don't count just now stay in grey | Hidden | Low | Code | Page |
| 11 labs of QMKit | The link to the documentation leads to the closest section only | A section of their own | Low | Code | Documentation |
| All 6 of GRKit | "Documentation" opens Markdown on GitHub, on `claude/dev` | A page on the site | Low | Seen | Documentation |
| `orbits` | The direction reads "sideways, with the spin" when the hole has none | "Sideways, anticlockwise" | Low | Seen | Lab |
| `laser` on a phone | Parts in the tray are about 50 × 34 pixels, and a line runs through "no light yet" | 44 pixels or more | Low | Seen | Lab |
| `twins`, `hail`, `orbits`, `ion-gate`, `starlight` | Labels run into each other in small pictures | Labels that move or go | Low | Still | Lab |
| `reference-frames`, `orbits`, `polarisers` | A third or more of a wide picture is empty | The picture fills its place | Low | Seen | Lab |
| QMKit's front page | The browser reports a warning or an error, whose text wasn't read | None | Unknown | Seen | Page |

The 11 labs without a section of their own: `sandbox`, `bowling`, `golf`, `catch`, `galton`, `sculptor`, `periodic`, `starlight`, `interferometer`, `noughts` and `scars`.

## Physics against known values

| Lab | It gives | Expected |
| --- | --- | --- |
| Clock in orbit | −7.2 + 45.7 = 38.5 µs a day | 38.5 |
| Open orbit, Mercury | 43.0″ a century | 43.0 |
| Starlight past the Sun | 1.751″, half of it by Newton | 1.75 |
| Twin paradox, 0.8 c over 4 light-years | 10 and 6 years | 10 and 6 |
| Muons, 0.998 c over 15 km | 23.6% arrive | 23.6% |
| Black hole lens, from 40 GM/c² | shadow radius 7.274° | 7.274 |
| Hydrogen, 2p and 3d | 2.189 fs beat, 2.45 a₀ swing | the same |
| Jaynes–Cummings, 9 photons | revival at 19.87 | 2π√10 = 19.87 |
| Bragg pulses, helium at 90° | 65.08 mm/s and 21.24 kHz | the same |
| Cooling arcade, rubidium | Doppler limit 145.6 µK | 145.6 |
| Grover, 256 items | 12 steps, 99.995% | the same |
| Three polarisers | 12.5% | 1/8 |

## Work for one frame

On one core of a server's Xeon at 2.1 GHz, without the drawing. 120 frames a second leave 8.3 ms, and 15 leave 67.

| Lab | Milliseconds |
| --- | --- |
| GRKit `merger`, without its way through the graphics card | 76 |
| GRKit `trip` | 37 |
| QMKit `aharonov-bohm` | 20 |
| QMKit `quantum-fluid` | 15 |
| QMKit `catch` | 11 |
| QMKit `interferometer` | 11 |
| All others | under 8 |

By its numbers alone only `merger` is past the limit for the oldest computer. That such a processor does about as much per core is inferred, and the drawing comes on top.

Drafted by Claude Duet for Tony
