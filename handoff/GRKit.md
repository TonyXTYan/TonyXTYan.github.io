# GRKit: labs that need work after the overhaul

For whoever looks after GRKit. **Not to be started yet:** the shared pages come first ([PLAN.md](../PLAN.md)), or controls would be mended that are about to be replaced.

- 5 of 6 labs are here. 5 need work inside the lab, and for the others the shared page is enough. 4 have something about touch and 2 about clear controls.
- Everything here was read in the code at commit `75f9584`, and tried on no phone. Sizes are reckoned for a screen 390 points wide, so look before you mend.
- Files are under `labs/`. Line numbers belong to that commit.
- **Who:** "Page" is mended by the shared code in the overhaul (23 in the plan), "Lab" is work in the lab, and "Page + lab" needs a small change in the lab once the shared part is there.
- No physics changes. Faults in the layout are in [AUDIT.md](../AUDIT.md).

## Broken by the overhaul

Nothing yet. The run fills this in: what broke, how to see it, the commit, and what was tried.

## Controls and touch, most needed first

| Lab | Weight | About | What is wrong | Where | Suggestion | Who |
| --- | --- | --- | --- | --- | --- | --- |
| `orbits` | Medium | Touch | The starting arrow is about 24 points long, so the finger covers it and its speed. Fine throws aren't possible | `orbits.js`:186, 320 | The speed above the finger, and movement with less gain | Lab |
| `orbits` | Medium | Touch | Any tap moves the ship and throws anew, and the page can't be scrolled there | `orbits.js`:138, 209 | Take hold near the ship or the tip | Page + lab |
| `message` | Medium | Touch | A finger that turns the globe can take hold of the source while that is hidden behind the Earth | `message.js`:277 | Skip it when it isn't drawn, and write "drag me" to it | Lab |
| `message` | Medium | Controls | "The faster your hand goes, the stronger the wave" doesn't hold for the drawing as a whole, which is scaled to the sliders | `message.js`:189 | "Where your hand goes faster or turns sharply, the wave is stronger" | Lab |
| `message` | Medium | Controls | Eight settings at once. A drawing that is too short goes without a word | `message.js`:47, 153 | Groups, and a word | Lab |
| `merger` | Medium | Controls | Ten settings at once. "Distance from the Earth" and "How far away you are" are easily mixed up | `merger.js`:176 | Groups, and "How near you hover" | Lab |
| `lens` | Low | Touch | A stroke anywhere brings the hole to the finger, and the page can't be scrolled there | `lens.js`:90, 140 | Take hold of the ring only | Page + lab |
| `generator` | Low | Touch | A stray tap throws, and only three convoys can be lost | `generator.js`:60, 76 | No throw without movement | Lab |

Nothing found in: `trip`.

Drafted by Claude Duet for Tony
