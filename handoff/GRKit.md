# GRKit: labs that need work after the overhaul

For whoever looks after GRKit. The shared pages are live since 1 January 2027, so the work inside the labs can start.

- 6 points are open, in 4 labs. All were read again in the code at commit `134440f`, which is what was live on 1 January 2027, and tried on no phone. So look before you mend.
- Files are under `labs/`. Line numbers belong to that commit.
- **Who:** "Lab" is work in the lab. "Page" waits for the shared code and needs nothing in the lab yet. "Page + lab" needs a small change in the lab once the shared part is there. No point here waits for the page.
- A finger that goes up or down scrolls the page past a picture, a tap sets a point and a stroke near a mark drags it. `kit/gentle.js` does that, and a lab takes it up with `gentle(hand, { takes, near })`.
- No physics changes.

Mended since the first list: `orbits` (touch), `lens` (touch).

## Controls and touch, most needed first

| Lab | Weight | About | What is wrong | Where | Suggestion | Who |
| --- | --- | --- | --- | --- | --- | --- |
| `orbits` | Medium | Touch | The arrow is about 24 points long, its speed is written beside the tip under the finger, and the finger moves it one to one | `orbits.js`:188, 202, 238, 332 | The speed above the finger, and movement with less gain | Lab |
| `message` | Medium | Touch | The source can be taken hold of while it is hidden behind the Earth, and it is labelled only "source" | `message.js`:272-278, 294-297, 453 | Skip it when it isn't drawn, and write "drag me" to it | Lab |
| `message` | Medium | Controls | The words say "The faster your hand goes, the stronger the wave" | `message.js`:198 | "Where your hand goes faster or turns sharply, the wave is stronger" | Lab |
| `message` | Medium | Controls | Eight settings stand at once with no groups, and a drawing that is too short goes without a word | `message.js`:162-169, 330-334 | Groups, and a word | Lab |
| `merger` | Medium | Controls | Ten settings stand at once with no groups, and "Distance from the Earth" and "How far away you are" keep their names | `merger.js`:178-187 | Groups, and "How near you hover" | Lab |
| `generator` | Low | Touch | While a game is on, a tap without movement throws a convoy | `generator.js`:59-62, 77-86, 125 | No throw without movement | Lab |

Nothing found in: `trip`.

Drafted by Claude Duet for Tony
