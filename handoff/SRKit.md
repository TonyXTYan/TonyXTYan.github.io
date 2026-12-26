# SRKit: labs that need work after the overhaul

For whoever looks after SRKit. **Not to be started yet:** the shared pages come first ([PLAN.md](../PLAN.md)), or controls would be mended that are about to be replaced.

- 17 of 22 labs are here. 17 need work inside the lab, and for the others the shared page is enough. 13 have something about touch and 15 about clear controls.
- Everything here was read in the code at commit `5b8fd46`, and tried on no phone. Sizes are reckoned for a screen 390 points wide, so look before you mend.
- Files are under `labs/`. Line numbers belong to that commit.
- **Who:** "Page" is mended by the shared code in the overhaul (23 in the plan), "Lab" is work in the lab, and "Page + lab" needs a small change in the lab once the shared part is there.
- No physics changes. Faults in the layout are in [AUDIT.md](../AUDIT.md).

## Broken by the overhaul

Nothing yet. The run fills this in: what broke, how to see it, the commit, and what was tried.

## Controls and touch, most needed first

| Lab | Weight | About | What is wrong | Where | Suggestion | Who |
| --- | --- | --- | --- | --- | --- | --- |
| `hail` | High | Controls | The game can't be played from the keyboard: nothing but a press on the picture aims or sends | `hail.js`:226 | Arrows turn an aim and the space bar sends, as in GRKit's `generator` | Lab |
| `hail` | Medium | Touch | The line of aim ends under the finger, and the direction is read as the finger lifts, when it rolls | `hail.js`:231, 346 | Draw it to the rim, use the place just before lifting, and cancel within 24 points of the middle | Lab |
| `barn`, `train`, `bell`, `clock`, `diagram`, `sky` | Medium | Touch | The handle on the rail lies about 11 points above the buttons, so a finger a little low presses Pause | `parts/slice.js`:111, 178; `clock.js`:70; `diagram.js`:47; `sky.js`:58 | The rail 24 points or more above them | Lab (one helper) |
| `barn`, `train`, `bell`, `clock`, `diagram`, `sky` | Medium | Controls | Nothing on the picture says that the rail, their main control, can be dragged | `parts/slice.js`:160 | A hint | Page |
| `sky` | Medium | Touch | Time runs on under a finger that holds the rail, so the handle slides away | `sky.js`:88 | Hold the clock while it is held | Lab |
| `lens` | Medium | Touch | The same for the galaxy. Any stroke on the picture moves it, so the page can't be scrolled there | `lens.js`:142, 185 | Hold the clock, and take hold near the galaxy only | Page + lab |
| `twins` | Medium | Touch | The star lags behind the finger, because the scale changes while it is dragged | `twins.js`:100, 150 | Keep the scale until it is let go | Lab |
| `speeds` | Medium | Both | A press anywhere on the disc aims the ball, so a scroll does too. The direction has no control of its own | `speeds.js`:64, 80 | Take hold near the ball only, and a slider "Direction of the throw" | Page + lab |
| `bend` | Medium | Touch | Any touch on the picture moves the ray. On a phone the key to the three rays is left out | `bend.js`:138, 215 | Take hold near the ray, and a short key | Page + lab |
| `orbiter` | Medium | Touch | A scroll that starts on the graph changes the orbit, and nothing says that the graph can be pressed | `orbiter.js`:103, 153 | Take hold near the line, a tap elsewhere, and a hint | Page + lab |
| `diagram` | Medium | Touch | On a phone the words "drag me" are left out. A touch stops the swing without a word | `diagram.js`:52, 207 | Keep them, and say it | Lab |
| `radar` | Low | Controls | The day has no slider, and the picture takes no keys | `radar.js`:83 | A slider "Day" | Lab |
| `orbit`, `lens`, `bend` | Low | Controls | Settings such as GM/(Rc²) and a(1 − e²) with no word for a newcomer | `orbit.js`:181; `lens.js`:118; `bend.js`:121 | Notes with an example each | Lab |
| `jets`, `barn`, `flyby`, `twins` | Low | Controls | One setting each whose name is hard to read, such as "Under it" | `jets.js`:59; `barn.js`:42; `flyby.js`:71; `twins.js`:123 | Plain names | Lab |
| `laplace` | Low | Touch | On a phone the graph of the energy has no name | `laplace.js`:168 | A short one | Lab |
| `bell` | Low | Controls | Six settings, two of which mostly change the scale | `bell.js`:64 | Those two under advanced | Lab |

Nothing found in: `turn`, `horizon`, `muons`, `ring`, `billiards`.

Drafted by Claude Duet for Tony
