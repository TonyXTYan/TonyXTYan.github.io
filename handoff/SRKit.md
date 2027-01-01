# SRKit: labs that need work after the overhaul

For whoever looks after SRKit. The shared pages are live since 1 January 2027, so the work inside the labs can start.

- 16 points are open, in 17 labs. All were read again in the code at commit `23471d8`, which is what was live on 1 January 2027, and tried on no phone. So look before you mend.
- Files are under `labs/`. Line numbers belong to that commit.
- **Who:** "Lab" is work in the lab. "Page" waits for the shared code and needs nothing in the lab yet. "Page + lab" needs a small change in the lab once the shared part is there. 2 points wait for the page: hints on the picture, room for every row of buttons, the question before a choice on the picture, and settings that don't count just now (23 in [PLAN.md](../PLAN.md)).
- A finger that goes up or down scrolls the page past a picture, a tap sets a point and a stroke near a mark drags it. `kit/gentle.js` does that, and a lab takes it up with `gentle(hand, { takes, near })`.
- No physics changes.

## Controls and touch, most needed first

| Lab | Weight | About | What is wrong | Where | Suggestion | Who |
| --- | --- | --- | --- | --- | --- | --- |
| `hail` | High | Controls | The game can't be aimed or sent from the keyboard | `hail.js`:229-241 | Arrows turn an aim and the space bar sends, as in GRKit's `generator` | Lab |
| `hail` | Medium | Touch | The line of aim ends under the finger, the direction is read as the finger lifts, and letting go near the middle does not cancel. An up or down stroke now scrolls the page | `hail.js`:234-237, 350-353 | Draw it to the rim, use the place just before lifting, and cancel within 24 points of the middle | Lab |
| `barn`, `train`, `bell`, `clock`, `diagram`, `sky` | Medium | Touch | On a phone the handle on the rail is about 11 points above the buttons | `parts/slice.js`:111, 116; `barn.js`:59, 135; `train.js`:75, 166; `bell.js`:90, 175; `clock.js`:71-72; `diagram.js`:48, 51; `sky.js`:59, 61 | The rail 24 points or more above them | Lab (one helper) |
| `barn`, `train`, `bell`, `clock`, `diagram`, `sky` | Medium | Controls | `barn`: Nothing on the picture says that the rail can be dragged. `train`: Nothing on the picture says that the rail can be dragged. `bell`: Nothing on the picture says that the rail can be dragged. `clock`: Nothing on the picture says that the rail can be dragged; only the text beside it does, and only while the clocks are at rest. `diagram`: Nothing on the picture says that the rail can be dragged; only the notes mention the handle. `sky`: Nothing on the picture says that the rail can be dragged. | `parts/slice.js`:160-173; `barn.js`:135; `train.js`:166; `bell.js`:175; `clock.js`:198, 116; `diagram.js`:216, 145; `sky.js`:159 | A hint | Page |
| `sky` | Medium | Touch | Time runs on while a finger holds the rail, so the handle slides away | `sky.js`:90; `parts/slice.js`:194-201 | Hold the clock while it is held | Lab |
| `lens` | Medium | Touch | Time runs on while the galaxy is held. Scrolling past the picture is mended; a tap or a sideways stroke elsewhere brings the galaxy there | `lens.js`:144-147, 194-199 | Hold the clock while it is held | Lab |
| `twins` | Medium | Touch | The star lags behind the finger, because the picture's scale changes while it is dragged | `twins.js`:107, 149-157, 206-208, 259 | Keep the scale until it is let go | Lab |
| `speeds` | Medium | Both | The direction of the throw has no slider; it can only be typed as the time to stay at, in degrees. Scrolling past the disc is mended | `speeds.js`:55-60, 75-94 | A slider "Direction of the throw" | Lab |
| `bend` | Medium | Touch | On a phone the key to the rays is left out. Scrolling past the picture is mended, except within 24 points of the ray's height | `bend.js`:222, 225-231 | A short key | Lab |
| `orbiter` | Medium | Touch | Nothing says that the graph can be pressed. Scrolling past the graph is mended | `orbiter.js`:99-101, 200, 217-219 | A hint | Page |
| `diagram` | Medium | Touch | On a phone the words "drag me" are left out, and a touch on an event or the rail stops the swing without a word | `diagram.js`:212, 95-98, 53 | Keep them, and say it | Lab |
| `radar` | Low | Controls | The day has no slider and the picture takes no keys; a day can only be typed as the time to stay at | `radar.js`:73-77, 91 | A slider "Day" | Lab |
| `orbit`, `lens`, `bend` | Low | Controls | `orbit`: The settings a(1 − e²) and e have no note for a newcomer. `lens`: The setting GM/(Rc²) has no note for a newcomer. `bend`: The setting GM/(Rc²) has no note for a newcomer. | `orbit.js`:181-182; `lens.js`:120; `bend.js`:122 | Notes with an example each | Lab |
| `jets`, `barn`, `flyby`, `twins` | Low | Controls | `jets`: The setting is called "Its way, off the way to us". `barn`: The setting is called "Under it". `flyby`: The setting is called "Drawn over it, in grey". `twins`: The setting is called "Between the two". | `jets.js`:60; `barn.js`:43; `flyby.js`:72; `twins.js`:124 | Plain names | Lab |
| `laplace` | Low | Touch | On a phone the graph of the energy has no name | `laplace.js`:170-174 | A short one | Lab |
| `bell` | Low | Controls | All six settings stand together, with none under advanced | `bell.js`:66-71 | Those two under advanced | Lab |

Nothing found in: `turn`, `horizon`, `muons`, `ring`, `billiards`.

Drafted by Claude Duet for Tony
