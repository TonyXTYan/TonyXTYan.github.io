# Plan: one shared base for the lab pages

Status: Tony authorized Stage 0 baseline preparation on isolated branches. No live-site switch or irreversible reconciliation is authorized by this status.

**Implementation order (27 December):** Start isolated, source-reviewable integration branches in SRKit and GRKit, rather than QMKit, using the tested V28 shared interface as the reference. Keep the native simulation, documentation and proof baselines intact; identify exactly which labs are migrated and test original routes as well as the pilot routes. Next verify each kit's optional custom introduction (GRKit's existing animated/interactive intro and a deliberately compact/static SRKit example), including responsive layout and reduced-motion lifecycle. After his V29 review, Tony approved completing all 22 SRKit and six GRKit lab routes and the complete shared catalogue feature set on their isolated review branches first. Parallel lab migration, shared catalogue, independent UX and science checks are in scope. Pause for Tony's review before adopting the interface in any other kits. This does not authorize merging a development branch into main or changing any production deployment.

It is for the lab pages and the documentation of SRKit, GRKit and QMKit, and all of it is to be built together, in the stages of [BUILD.md](BUILD.md). A session that knows nothing else can
build from these files:

- This page: what is wanted, and what each point starts from.
- [BUILD.md](BUILD.md): stages, who changes which file, tests, undo, and what is still to be decided.
- [LABS.md](LABS.md): the area, level, tags, theme and related labs proposed for every lab.
- [AUDIT.md](AUDIT.md): what was checked in the labs as they are, and what was found.
- [GRAPHICS.md](GRAPHICS.md): shared scientific diagram primitives, semantic tokens, export and tests.
- [CLAIMS.md](CLAIMS.md): links from scientific claims to implementation, documentation, formal proofs and numerical checks.
- [DOCUMENTATION.md](DOCUMENTATION.md): shared kit documentation navigation and visual style, with a separate proof-reference profile for PhysLib.
- [handoff/](handoff/QMKit.md): for each kit, the labs that need work inside after the overhaul.

What stands here without a mark is settled. "Leaning" marks what is likely, and "Suggestion" what is proposed and not confirmed by Tony. "To choose then" is for the session that builds.

## Participation and privacy

The three public kits are the initial source set. Additional kits may adopt the same pinned contracts, with an isolated kit-owned adapter for paired apparatus/chart views, local unit bases, phase or step clocks, existing deep links, standalone files and slide components. The coordinator keeps any private kit inventory, source and previews access-restricted, not in this public branch. Keep publication of each kit separately gated; an unlisted public URL is not private.

**Additional public adopter: EMKit.** Its existing workbench and machine-readable lab manifest are a useful input to Stage 1b, not a second shared runtime. Preserve its owned models, inline gameplay/experiment controls, native standalone and embed routes, and the explicit roles, placement, units, claim IDs and limits in its declarations. Audit existing independently developed interfaces before replacing any provisional adapters. Compare exact current kit baselines, then use a representative existing adopter page as an additional contract fixture before freezing; the original three-kit production migration remains separately staged. This does not authorize new deployments or private-kit disclosure.

## The scope: the pages, and not the labs

- This is an overhaul of the pages around the labs. The labs themselves are mostly left alone, and no physics changes.
- In the run: the shared page code and styles, and in a lab only its declaration, which is its fields, labels, notes and groups.
- Not in the run: what a lab draws, how it computes, and what a hand does in its picture. That goes on the list of its kit in `handoff/`, unless it is small.
- If the overhaul breaks a lab, the run makes one attempt to mend it, in the shared code or in the lab's declaration. If that fails, the lab goes on the list with what broke, how to
  see it, the commit and what was tried. Tony wants little effort spent there. That it is one attempt is a suggestion.
- Suggestion: a broken lab shows its still picture and a short note, "This lab is being fixed", until then. No old page is kept beside a new one, as there are few visitors yet.
- Old links and embeds go on working all the same.

What the shared code can do for all labs, and what is left for later in some of them:

| Point | In the run, for all labs | Later, inside a lab |
| --- | --- | --- |
| Settings (21) | The panel, its groups, hiding it, full screen | Settings on the picture, and the proposals in 21 |
| Units (16) | Sliders, readings, and what is typed | Axes and words that a lab draws into its picture. Until then the picture says which units it uses |
| Themes (13, 14) | Every colour that a lab takes from the shared code | Colours that a lab mixes for itself |
| HDR (15) | The last step that shows a frame brighter than white, and one lab as an example: `laser` | Saying what glows, in every other lab that has something |
| Slow computers (5, 22) | Fewer pixels, simpler drawing, the grids and ways to calculate that a lab has already, the quick test | Coarser grids and further ways to calculate |
| Touch (23) | Scrolling, hints, tipping and zooming, room for the buttons | What a finger does in the picture |
| Keyboard (14) | Every control of the page | Keys for the pictures that have none |

## 1. Shared styles and page code

- The styles, and the code that every lab page needs, live on this branch, and every kit takes them from here.
- The start is what QMKit has already, in its `demos/kit`: it is the furthest along.
- Each kit pins a version, so a change here reaches a kit only when that kit moves its pin.
- Each kit keeps its own physics and numerics.

## 2. Labs declare, the page builds

- A lab declares what it simulates and which parameters can be changed.
- The controls are built from that declaration, the same way in every kit, so no lab has to build an interface of its own. A lab that has a better way to present
  its settings says so (21).
- Leaning: the picture follows live while a parameter changes.

## 3. Getting around

- No row of tabs on a lab's page.
- One way back, to all the labs.
- Every address of a lab and every embedded lab that works today goes on working.
- Related labs are linked at the very bottom of the page, in every kit. The double slit, for example, links to tunnelling and to the Aharonov–Bohm effect,
  the decoherence of qubits to the other labs about qubits, and the quantum field to the Standard Model.
- Such links also lead from one kit to another where that is relevant.

## 4. Little scrolling

- Controls are laid out so that they can be used with as little scrolling as possible: beside the picture on wide screens and under it on phones.

## 5. Speed

- Oldest computer to support: a fourth-generation Intel processor with no graphics card. 15 frames a second at low quality is enough there.
- Every lab runs on it, but for three that may say that the computer is too weak: `merger` and `trip` in GRKit, and `quantum-fluid` in QMKit.
- On a slow computer the quality goes down by itself, and a small note says so (22).
- Modern laptops, phones and tablets: 120 frames a second at the screen's full resolution, where the screen can show that many, unless
  the simulation is very heavy.
- To be tested on real devices: Apple silicon laptops, a phone and tablets.

## 6. An explanation page for each lab

- What the lab is for, which algorithms it uses, what it assumes and where its limits are.
- Links to the documentation, and to other helpful explanations.
- The lab's own page keeps one line of text above the lab. Everything else that explains it moves here.

## 7. An audit of the labs

- For every lab: whether its controls make sense, and whether anything behaves strangely and needs fixing.
- It has been done: [AUDIT.md](AUDIT.md), with a list for each kit in `handoff/`. Every lab was also read for how clear its controls are and for touch.
- What the shared page or a declaration can mend is mended in the run. The rest waits for the kits' own sessions, after the overhaul.

## 8. Tags for QMKit's labs, and filters for every kit

- There are many labs now, so each gets tags, and visitors can filter by them.
- The list goes by areas of physics unless a visitor chooses otherwise.
- Tags may overlap. One lab can be educational, a game, a sandbox, research, a utility and WebXR in any combination.
- Game and sandbox are two tags. A game has a goal or a score, and in a sandbox a visitor does whatever they like. So `universe`, `eigenstates` and `sculptor`, which
  are listed among the games today, are sandboxes.
- A tag for the level of the physics as well.
- A filter in a page's address picks labs, so that a view can be shared as a link. The setting is the same on every kit's lab pages: `?filter=…`.
- Course labels belong to one repository each: the filter itself is shared, and every kit holds the course labels of its own labs, if it has any.
- QMKit has two, `course_QM1` and `course_QM2`, for a first and a second course in quantum mechanics. They are hidden: no menu offers them, and
  only a link has them, such as `?filter=course_QM1`. SRKit and GRKit have none for now.
- A second setting, `?group=…`, says how the list is arranged: by areas of physics if it is left out.

## 9. The page that lists the labs

- **Kit-owned introduction.** The shared catalogue shell provides an optional, bounded introductory region above the common search/filter/list controls. Each kit owns its title, short explanatory copy and optional featured experiment, interactive illustration or animation. Existing distinctive landing artwork (such as GRKit's introductory animation) can be retained; no kit is required to use another kit's hero or to have animated artwork at all. Declare the slot through the shared page contract, with a static accessible fallback, pausable/reduced-motion behavior, theme-aware surrounding UI, offscreen suspension, keyboard/touch support and a responsive height budget so the catalogue stays discoverable. The kit owns the content and scientific rendering; the shared shell owns layout, navigation, appearance, controls, and lifecycle. The overarching Physics Kits catalogue may have its own introduction without overriding individual kit pages.
- A search box.
- Visitors choose how the labs are shown: as a list, or as thumbnails, with a choice of size. It opens with medium thumbnails, grouped by physics area.
- Leaning: the page remembers the choice, and the address can set it, as with `filter` and `group`.

## 10. Documentation in the same design

- The kits' documentation pages share one design, from this branch, as the lab pages do.
- Pages are generated, without a writer or an AI for each. What explains a thing stands beside it, in the comments of the code or the proof and in what a lab
  declares, and a build script makes the pages from that.
- Where something needs careful guidance, a companion file written by hand can stand beside it, and the generator takes it in. A page without one is still complete.

**The Lean libraries, `physlib_*`, have their own page builder, and the shared design doesn't bring another.** Read in `physlib_ColdAtoms` at commit `e744c66`, and run there:

- `scripts/topic_pages.py` writes a page for each topic from `docs/` and the README, with no AI and without running Lean. It made 28 pages for 12 topics in two seconds.
- `companions/<topic>/` is optional. `guide.md` has text, formulas, links to theorems and files to put in, such as a chart, and `parts.toml` splits a long topic into pages. A formula that can't be set and a theorem that doesn't
  exist stop the build, and CI tries that on every push.
- What this branch supplies is a stylesheet: one in place of `scripts/topic_pages.css`, and a few lines for the Lean reference, whose look is doc-gen4's own with additions in `scripts/docs_site.py`.
- What a stylesheet can't do there:
  - Links to the other kits and a switch for dark, light and contrast are in the page's frame, which `shell()` in the script writes. The pages follow the device today. That is a small change in that library.
  - Charts in companions use the names of the stylesheet's colours: `--ink`, `--soft`, `--line`, `--fill`, `--back` and `--link`. The shared stylesheet has to define these.
  - Only formulas in companions are set. In the comments of the Lean files there are none in LaTeX so far, and the script would show them as they are typed.
- Its gaps, for that library to close: 2,239 of 5,078 theorems have no description in words, and 10 key results name theorems that don't exist any more. Nobody has looked at the layout in a real browser.
- The other libraries, `physlib_QuantumMechanics`, `physlib_QuantumOptics`, `physlib_Relativity` and `physlib_StatisticalMechanics`, don't have the script yet. Giving it to them is a later step and not part of this run.

**Suggestion: formulas by Temml in the kits, and by KaTeX in the Lean libraries, as each has it now.** Both set LaTeX while the site is built, so no page needs a script. All 3,398 formulas of QMKit's documentation and of the one
Lean companion went through both without an error. The difference is what comes out:

| | Temml | KaTeX |
| --- | --- | --- |
| Gives | MathML, set by the browser | HTML, with a stylesheet of its own |
| Size of one formula, on average | 0.2 kB | 1.4 to 2 kB |
| Fonts | Those of the device | Its own, about 0.3 MB, of which a page loads what it uses |
| Needs | A browser that draws MathML: Chrome and Edge from 109 on, Firefox, Safari | Any browser |
| Looks | A little different in each browser. QMKit's stylesheet mends what Safari does differently | The same everywhere |

- Labs and the kits' pages gain more from Temml: they work offline, inside other pages and on old computers.
- A Lean page has long derivations and few formulas for its size, and its builder and CI work with KaTeX already. Nothing is won by changing it.
- The shared stylesheet covers both, `math` and `.katex`, with the same size, colour and sideways scrolling.

**Suggestion: the explanation pages of the labs (6) take companions too, and the kits' guides don't.**

- The page of a lab is made from its declaration, and `companions/<lab>/guide.md` adds a derivation or a figure where one is needed. It has the layout of the Lean companions, so that whoever writes one can write the other.
- A lab that has a page in the kit's documentation already, as about twenty of QMKit's have, uses that page as its companion and gets no second file.
- The guides, such as QMKit's on units or grids, are written by hand from beginning to end. There is nothing generated for a companion to stand beside.
- The builders stay two, since one reads Lean and the other JavaScript. What they share is the layout of a companion, the stylesheet, and that a formula or a link that is wrong stops the build.
- In the kits formulas are written as QMKit does it, with `$` and backticks or a block of `math`, because GitHub spoils some of those between plain dollar signs.

## 11. A page called Physics Kits

- A page on https://tonyxtyan.github.io/ that lists the public physics repositories with a summary of each, beginning with SRKit, GRKit and QMKit.
- Every kit's front page links to the other kits, at the very bottom.
- Leaning: the same place links to the Physics Kits page, and one list of the kits on this branch serves both.
- To choose then: if a kit takes that list with the version that it pins, a new kit shows on its front page only once its pin has moved. If the
  page reads the list live from the site, a new kit shows everywhere at once, but the front pages then depend on one more file at run time.

## 12. A link to exactly this

- A lab's settings can stand in the address of its page, so that a shared link opens the lab exactly as it was set up.
- The part of a lab that saves a picture or a film also offers such a link.

## 13. Physics colour themes

- This branch holds a collection of colour themes, each for one kind of physics, and a lab only names the one that it uses.
- To begin with, from what the kits have already:
  - **Phase:** a choice of phase maps for wavefunctions. The first is QMKit's wheel, in `demos/kit/colour.js`.
  - **Particles and forces:** by particle, by force, by electric charge and by generation, for the Standard Model, Feynman diagrams and other
    quantum field theory. They are in QMKit's `demos/parts/diagram-colours.js` and `universe-colours.js`, with the hues in `demos/kit/style.js`.
  - **Atomic lines:** the colours of an atom's own absorption lines. QMKit's `demos/parts/spectra.js` has the lines of nine elements.
  - **Heat:** a heat map, and the colour of a black body. QMKit's quantum fluid lab has two heat maps, Lipari and Heat.
  - **Stars:** the colours of the stars, or their absorption lines. `spectra.js` has a start for both this and the black body, and GRKit has
    the colour of a black body as redshift changes it.
- Leaning: a theme for spacetime, from redshift to blueshift. SRKit has one in `labs/parts/doppler.js`.
- Leaning: black-body colour only for what is hot enough to glow, and the heat map for the rest. The heat map is a single scale that gets steadily
  lighter, such as cividis.
- The standard themes are safe for the colour-blind wherever that is possible, so that few people need the switch in 14. Where it isn't possible, a theme has a safe
  version beside it. Every theme comes in dark and light, so that no lab has to see to any of this itself.
- To choose then: which colour stands for an atom with several lines, and what stands in for lines outside the visible.
- These are apart from the page's style, which is dark or light and more or less contrast. The kits' code and their addresses already call that `theme`,
  so a physics theme needs another name there.
- All kits share one design, and each has an accent colour of its own. The accent is for the page, such as the kit's name and what is selected, and never
  goes into a picture, where a hue means something in the physics. The page is otherwise in greys, as QMKit's is now.
- The accents are violet for QMKit, blue for SRKit and amber for GRKit. SRKit's pictures use blue for blueshift, which is one more reason to keep the accent
  out of them.

## 14. Accessibility

- Dark or light, contrast and reduced motion follow the visitor's device, and each has a switch that overrides it.
- Today's phase wheel stays the default, and the safe one comes with the switch.
- Browsers don't report colour blindness, so the versions made safe for the colour-blind have a switch that starts off.
- Every control works from the keyboard.
- What there is today: the sliders are the browser's own, so the arrow keys move them. A lab starts paused, and the thumbnails on the front pages stay
  still, where the device asks for less motion. Dark is the default whatever the device says. There is no high-contrast style.
- What is missing for the keyboard: some pictures can be dragged but do nothing with keys. Each needs either keys of its own or a control that does
  the same.
- Colours to change, from a simulation of the common kinds of colour blindness: charged leptons against the Higgs, and in the light style neutrinos
  against gluons. On the phase wheel some phases nearly a quarter turn apart look the same, because all of them are equally bright, so the safe version
  has to vary in brightness too.
- **A lab inside another page has the same switches** as the full page: dark or light, high contrast, reduced motion, animation on or off, and units.
  - A small button in the footer of the frame opens them, and the link of the frame can set each one. Such a link can also hide the button.
  - Frames that are on other pages today look as they do now: dark unless their link says light, and playing unless it says not to or the device asks for less motion. A link can say that
    the frame follows the device.
  - What a visitor switches there holds for that visit, since many browsers don't let a frame on another site keep anything.

## 15. HDR

- On by default where the screen and the browser can show it, with a switch to turn it off.
- The extra brightness is only for what glows, such as a laser or a spectral line, and never for words or controls.
- What works in a browser today is a WebGPU canvas in the format `rgba16float` with the tone mapping mode `extended`. A WebGL canvas has no way of its
  own that browsers have shipped.
- No lab draws with WebGPU. They draw with WebGL 2 or a 2D canvas, and the few that use WebGPU only calculate with it. So a last step is needed that
  shows a finished frame on a WebGPU canvas laid over the first one. Leaning: it is in the shared page code, where every WebGL lab can use it.
- Two ways to do that last step have been tried in Tony's other relativity demos:
  - Copy the canvas straight to a WebGPU texture. Nothing passes through the processor and no frame is late, but the copy has 8 bits a channel for
    the whole range from black to the brightest highlight, so dark gradients can show bands.
  - Draw into a floating-point target and read it back. That keeps the precision, but every pixel passes through the processor and the picture is
    about a frame late.
- Support is found by trying and not from the browser's name: ask for extended output, read back what the canvas was given, and fall back
  to normal colours with the reason shown. A browser may accept the setting without showing it, and tables of browser support differ from what
  has been seen on real devices, so a test ramp from black to several times white belongs in it too, as those demos have.
- A lab has to say what in its picture glows, or everything would get brighter. That is work inside the lab, so the run does it for `laser` alone.
- Labs on a 2D canvas need a check of their own.
- The extra copy costs time in every frame. It is to be measured against the targets in 5, and left out where HDR is off.

## 16. Units and conventions

- A switch for the units, such as SI, atomic and natural units, and one for the conventions. Both are shared by all labs: chosen once, they hold in every lab.
- The units switch is in plain sight in each lab. Natural units are one of its choices in the labs on quantum mechanics and on relativity.
- It changes the sliders and the readings on the spot, in time also the axes, and never what is being simulated.
- "Natural" is not one system: ħ = m = 1 for a particle, ħ = c = 1 for fields, c = 1 for special relativity, G = c = 1 for black holes. So the switch
  says what is set to 1.
- The kits have the conversions already, and labs use those and no new code:
  - QMKit has `units.convert` and `conventions.convert`, in `docs/units.md`.
  - SRKit has `systems` for units and `conventions` for the signature of the metric, in its crate `srkit-core`.
  - GRKit has `Conventions` in its crate `grkit-metric`, for the three signs that textbooks choose differently, and `docs/measured.md` for units.
- What stands in the way today: a lab writes a unit into the words beside its slider, so the page can't tell what kind of quantity it is. Most of QMKit's
  labs count in units of their own, with no size in metres. SRKit measures speed in c, and GRKit lengths in GM/c².
- So a lab's declaration (2) also says, for every parameter and every reading, what kind of quantity it is and in which system the lab computes. The
  shared page then converts what is shown and what is typed. The physics goes on in the lab's own system.
- Some choices are more than another factor: where a well starts moves the axis and changes signs, and where the 2π of a Fourier transform stands
  changes the function. The kits translate those too, and a lab that offers such a choice has to draw it.
- A lab opens in the usual units of its field, geometric units in GRKit for example, and the page remembers what a visitor chooses instead.
- **Every lab has the units switch.** Natural units are offered only with a declared meaningful conversion for that lab. Distinguish total, molar and specific quantities, physical dimensions and dimensionless/phase clocks. It is never hidden merely for want of a scale. A lab whose numbers have no size of their own lets a visitor choose one, such as an electron in a box of 1 nm, and
  its values in SI follow from that. QMKit's `scaled` in `docs/units.md` does this from a mass and a length.
- The declaration of such a lab offers a few scales that make sense for it. To choose then: which ones. Until a visitor picks one, the first of them stands beside the values.
- Units can also be left off altogether.
- Leaning: of the conventions, a lab shows only those that matter to it.
- The link to exactly this (12) has the units, the scale and the conventions.

## 17. Cite this

- Every lab has a line for citing it: a link to its kit's repository, with the commit that the page was built from.
- That commit says everything about the page, because it also has the pin on the shared code.

## 18. Tests

- Every lab is tested on its own for three things: that its page loads and draws, that its controls do something and break nothing, and how much work a
  frame takes.
- What there is today:
  - QMKit runs its labs and pages in Node on a stand-in for a page. Every control is checked to do something and to hold at its ends, and every choice
    and preset is drawn. No real browser opens the labs.
  - SRKit does the same with a stand-in for its pages, and checks every lab against its table of reference numbers.
  - GRKit also opens its built site in Chromium and WebKit, as wide as a desktop and as a phone, and fails on any error or empty picture.
  - No kit tests speed.
- So the browser test starts from GRKit's `labs/tests/browser.mjs`, and the test of the controls from QMKit's `tests/js/sliders.test.mjs`. Both belong in
  the shared code, so that each kit only hands over its list of labs.
- Speed: a rented machine has no graphics card and is not equally fast from run to run. So the test doesn't measure frames a second. It measures the time
  that a lab takes to work out a frame, against a fixed piece of arithmetic timed in the same run, and fails when a lab goes past its limit.
- Leaning: a lab declares that it is heavy, and only then may it go past the limit for the oldest computer.
- Tests like these catch most errors. Devices are for the rest: graphics cards and real speed.
- The limit leaves out the drawing. A browser slowed down on purpose can show that a page has become much slower than it was, but whether a lab reaches 15
  or 120 frames a second is measured on real devices.
- The tests also cover what is new here: every lab has its tags, its related labs lead somewhere, a shared link opens the same settings again,
  every theme can be told apart by the colour-blind, and the keyboard reaches every control.
- **On real devices too, one command does it all**, so that a Claude Code session on a Mac can run it and read what comes out.
  - It opens every lab on every device and browser that it finds, one after another, lets each run for some seconds on automatic and on each level, moves its controls, and goes on after a lab fails.
  - Chrome is driven the way GRKit's browser test drives its browsers, and Safari by Apple's own `safaridriver`. An iPhone or iPad is driven from the Mac by the same `safaridriver`.
    [Apple asks](https://webkit.org/blog/9395/webdriver-is-coming-to-safari-in-ios-13/) that it hangs on a cable, trusts the Mac, has Remote Automation switched on and is unlocked at the start.
  - It writes one file, a line for each lab, device, browser and level: the way it calculates and draws, the pixels, the screen's rate, the times between frames (middle and slowest twentieth), the
    work per frame, errors, and the name of a still. The program ends with an error if a line misses its limit.
  - The limits: 15 frames a second on the oldest computer. On a fast one, the rate that the browser allows, in 95 of 100 frames, but for labs that say they are heavy.
  - Safari [holds pages near 60 frames a second](https://www.idownloadblog.com/2026/05/04/120fps-browsing-safari/) unless somebody switches off its flag "Prefer Page Rendering Updates near 60fps". So 120 is for Chrome on
    a Mac with such a screen, and in Safari only for those who switched it off. The test first measures the rate on an empty page and records it.
  - The results come back through the driver, to the Mac. Nothing is published, and the file stays out of the repositories.
  - A Mac serves the labs to itself. A phone needs a secure address for WebGPU, so phones and tablets open the preview.
  - Where nothing can drive a device, such as a headset or a computer too old for this, one page of the preview runs all labs by itself and offers the same file to save.
  - None of this has been tried yet. The trial labs are the first to go through it, on every device, so that what doesn't work shows early.
  - Built on 1 January 2027: `tools/devices.mjs` is the command, and the button "Test all labs on this device" at the bottom of a kit's front page the page that runs by itself. It keeps no stills
    yet, and it hasn't run on a real device yet.
  - Also built: `pages/pace.mjs` for the work of a frame, and `pages/reach.mjs` for the keyboard. Each kit's checks run both on every lab.
- What a program can't judge: whether HDR looks right, how a finger feels on a control, and a headset.
- Runs stay light: a change to one lab tests that lab in browsers, and a change to the shared code tests them all.

## 19. Offline

- A lab that has been opened once works again without a network, for a lecture hall with poor Wi-Fi for example.
- The start is what Tony's timetable for the AIP congress does, in the public repository `Better-Timetable-for-AIP-2026`, file `src/service-worker.js`:
  - It keeps a complete snapshot of one release. A new release takes over only once every part of it has arrived, so old and new files never mix.
  - Files with a hash in their name are kept from one release to the next and not fetched again.
  - It deletes only stores with its own prefix, because all sites on https://tonyxtyan.github.io/ share one storage.
- For the kits: one worker for each kit, registered in the kit's own folder, so that it answers for that folder alone, with a prefix of its own.
- What is saved: the shared code and the labs that have been opened, and a button saves the whole kit. The code of all labs of
  a kit is small. QMKit's recorded thumbnails are about 40 MB, so they stay out and the still pictures stand in for them.
- A lab inside another page, and a kit's headset scenes, are left out at first.
- The commit in the line for citing (17) also says which version is being shown offline.

## 20. LaTeX and TeXCast

- Formulas are written in LaTeX in the documentation, on the explanation pages and in the notes and words of the labs.
- QMKit's documentation has the way already: `tools/docs/build.mjs` turns LaTeX into MathML with Temml when the site is built, so a page needs no script and
  no font for it. Suggestion (10): that renderer goes into the shared code, for the documentation of all kits and for the pages of the labs. No lab uses LaTeX today.
- Formulas that change with a slider can't be made ahead. Leaning: the formula is built once with places for its numbers, and only those change. Formulas
  drawn inside a picture stay as they are.
- TeXCast is Tony's program for slides, papers and pages from LaTeX. QMKit's labs are already components for its slides, by `demos/texcast.js`, with a button that
  copies the line for a slide. SRKit and GRKit leave both out. With the shared code all three have them.
- On a slide a lab follows the slide: its style, its size and its steps. The slide gives settings, units, conventions and theme the same names as the shared link (12),
  so that one text does for both.
- A slide that is printed gets the still picture, as now.

## Where it starts: the kits on 26 December 2026

What a session that builds this needs to know, from reading the code of all three kits. Check it again then, because the kits move on.

- **How many:** QMKit has 67 labs, a page that compares processors, and 3 scenes for headsets. SRKit has 22 labs and GRKit 6.
- **A shared kit is there already.** QMKit's `demos/kit`, with `page.js`, `open.js`, `main.js`, `embed.js`, `apart.js`, `style.css` and a few tools, is copied into
  `labs/` of SRKit and GRKit by their `labs/tools/from_qmkit.mjs`. That script also changes some lines, writes `labs/qmkit.json` with the commit and a hash
  of every file, and their CI checks the hashes. Both have QMKit's commit `661d0044`. QMKit has moved on in nine of those files since.
- **New in QMKit since then:** `claude/last-six` was merged into `main` that evening, as `e9b1542`. Its kit can now show a choice as small pictures (`preview`), put choices under headings (`chapters`), offer one of a few for each of several
  things (`letters`), and stack buttons on the picture in two rows (`shelves`). The contract in [BUILD.md](BUILD.md) has to keep all four.
- **What differs from kit to kit on purpose:** `kit/brand.js` (the name and the address), `kit/backends.js`, `tools/pages.mjs`, which writes the pages and exists in
  three versions, and the build scripts. In GRKit also `kit/advanced.js` and `kit/mount.js`, by a few lines that make a still picture finer.
- **A lab is a declaration already:** `define()` in `kit/define.js` takes its name, words, settings, presets, readings, clock and pictures. `kit/controls.js` builds the
  controls from the settings, and they work live. It has no place yet for tags, level, related labs, assumptions, limits, the kind of a
  quantity, or a colour theme. `kind` holds one kind only, and games and sandboxes are one kind.
- **What the declaration doesn't cover:** controls that a lab builds itself through `tools()`, in five labs of QMKit (`universe`, `cooling-arcade`, `periodic`, `standard-model`,
  `superposed-bragg`), and pictures that a hand draws, throws or drags on, in about half of all labs.
- **Tabs:** the row of links is written by `page()` in each `tools/pages.mjs`, styled by `.tabs` in `style.css`, and scrolled into place at the end of `page.js`.
- **Scrolling:** from 1,000 px wide the picture stays and the settings scroll beside it, below that the picture stays on top. In labs with `modes` the same choice stands on the
  picture and among the settings. In labs with `groups` the settings of a group scroll in a box of their own, which gets low on a laptop's screen.
- **The address:** `kit/given.js` reads settings from it, but only `embed.js` uses that. The pages of the labs keep their settings in `sessionStorage` and don't look at
  the address. An address should win over what is kept. `kit/advanced.js` writes such a list of settings for its copy buttons.
- **Names that are taken in the address:** `theme`, `time`, `seed`, `picture`, `play`, `points`, `yaw` and `pitch` by the kit, and by single labs `filter`, `view`, `size`, `layout` and
  `colours`. `filter` and `group` are only for the list of labs, so they don't clash.
- **Speed:** `kit/mount.js` draws at whatever rate the screen has, with no more than 2 pixels to a point, so a phone with 3 doesn't get its full resolution. Nothing
  measures the rate, lowers the quality of an ordinary lab or says that a computer is too weak. Labs marked `heavy` run in a worker.
  Working out a frame takes less than 8 ms for all but six labs on one core of a server, which leaves the drawing out.
- **Explanations:** every lab has `words` and `notes` on its page, and many of the notes name their limits. QMKit and SRKit link each lab to their documentation on the site,
  GRKit to Markdown on GitHub.
- **Documentation:** QMKit builds it with `tools/docs/build.mjs` and a style of its own, SRKit with `tools/build_docs.py` and another, and GRKit has none on its site.
- **Pins:** `main` of this repository pins its pictures with `assets-only.lock` and `tools/site_assets.py`. GRKit has the same way for its own. That is the model for
  `labs-shared.lock`.
- **This branch's own check** lets in only `.md`, `.py` and `.yml` files. It needs `.js`, `.mjs` and `.css` once there is code.

An order that lets each kit go on working: first move the shared files here as they are and let QMKit pin them, then SRKit and GRKit in place of their copies, then
change things here, one point at a time, with each kit moving its pin when its own tests pass.

## 21. Presenting the settings, and full screen

- There is no fixed number of settings on show. Each lab decides how its settings are presented, as intuitively and fittingly as it can, the games above all.
- The shared code gives a default: a panel made from the declaration, with its groups. A lab can rearrange it, or put settings elsewhere:
  - on the picture, where the thing is that they change
  - only while they matter, in one mode or after a part has been picked
  - in a drawer, for what is needed rarely
- However a setting is presented, it is still the declared one. So its units, the shared link, the keyboard, the words for a screen reader and the limits work without
  the lab doing anything. A setting that is hidden just now can always be reached in the full list.
- A button hides the panel and gives the picture its place, and a second one goes to full screen. Both stay in a corner of the picture, and fade while nothing moves.
- With the panel hidden, one small button brings it back, and so does the key `S`. `F` goes to full screen, and `Esc` leaves it and then brings the panel back. No key is
  taken from a lab that uses it. A game shows its goal and its score on the picture, since it is played without the panel.
- On an iPhone browsers have kept full screen to films, and tables of support still call it partial in December 2026. So the button asks the browser, and where that
  fails the lab fills the window instead, up to the edges that the phone leaves free. From the home screen (19) it opens without the bars of the browser.
- The shared link can open a lab with its panel hidden. It can't start full screen, because browsers want a press for that.
- "Pop out", which moves the panel to a window of its own, stays.

Proposals for the labs with the most settings. In the run they get groups that open and close, and the rest of each proposal goes to `handoff/`:

| Lab | Settings | How |
| --- | --- | --- |
| `quantum-fluid` | 46 | Starts from a list of experiments. Stirring and pushing are done on the picture. The full panel in groups is a drawer, as a research lab needs all of it |
| `laser` | 29 | On the bench: a press on a part shows the settings of that part beside it. The panel keeps the readings |
| `perturbation` | 28 | First the system, then only its settings. Levels and couplings are dragged on the chart |
| `symmetry` | 25 | One chapter at a time, with the settings of that chapter under the picture |
| `standard-model` | 23 | The board and its palette on the picture, the goal above it, and in each view only what belongs to it |
| `reference-frames` | 22 | Two labs in one page: the choice between them first, then the settings of one |
| `noether` | 19 | As `symmetry` |
| `polarisers` | 18 | A press on a filter, the lamp or the detector shows its settings there. Turning a filter stays a drag |
| `spdc` | 18 | As a bench: pump, crystal and camera each have their settings where they stand |

## 22. One graphics setting for all labs

- One setting holds for all labs of all kits. It stays on automatic while people play, and that is the default. There is also a benchmark that people start themselves.
- What wins: a level that somebody has chosen, then what automatic has learned about this lab, then what the benchmark found, then a guess from the first frames.

| Level | Pixels | Drawing | Simulation |
| --- | --- | --- | --- |
| Lowest | 0.5 to a point | No glow and no smooth edges, half the points | Coarsest grid that still gives the right numbers, steps shared over two frames |
| Low | 1 | No glow | Coarse grid |
| Medium | up to 2 | All | The lab's usual grid |
| High | the screen's own, 3 on many phones | All, HDR | The lab's usual grid, the screen's own rate |

- A level never changes what the physics says. The readings agree on all levels within what the lab states, and the tests check that. A lab that can't be made coarser without
  changing its numbers keeps its grid and saves on the drawing.
- **Automatic** watches the time that a frame's work takes and the time between frames, over a second or two.
  - It goes down one level when frames have been late for a while, and up only after a long time with much to spare. After it has gone down twice from the same level, it stays below
    it until the lab is opened again. So it settles and doesn't flicker.
  - It doesn't count a page in the background, the first second, a change of settings or a window being resized.
  - A steady low rate while the work is short means that the browser holds the rate back, as when a phone saves its battery. The quality then stays.
  - What it settles on is kept for each lab.
- **The benchmark** takes some seconds and measures drawing and calculating apart, on a small fixed scene and a small fixed simulation, without and with WebGPU where there is one. It proposes a level that can be
  overridden. QMKit's page that compares processors is a start for it.
- The benchmark that was built is that button: it opens every lab for a moment, and automatic keeps for each what it finds, which says more about a lab than a small scene of its own would. The bar
  with its line of physics is `pages/loading.js`. The tries of a heavy lab below are not built: automatic finds the level while the lab plays.
- **A heavy lab tests itself when it is first opened**, behind a progress bar, while its files load.
  - It tries the ways that it has to calculate and to draw, such as WebGPU, WebGL and the processor, for a quarter to half a second each, and keeps the best one and its level.
  - Each try skips its first frames, because shaders are compiled and things warm up then. All tries together take two seconds at most, the likeliest first, and what hasn't been tried by then is left out.
  - A line of physics goes with the bar and changes every two seconds or so: "Crunching the physics", "Deriving the equations", "Crossing out terms by hand", "Assuming a spherical cow", "Losing a minus
    sign, finding it again". The shared list holds what suits all kits, and each kit adds its own, such as "Synchronising clocks" in SRKit, "Asking the cat" in QMKit and "Parallel transporting a vector" in GRKit.
  - The lines are only for fun. What is really happening stands beside the bar in small type. A screen reader gets the progress and not the lines, and with less motion one line stays.
  - The bar moves with real steps: files loaded, shaders ready, each try done. A press skips the rest. A try that hangs is given up after one second, and the lab opens with the safest way.
  - The result is kept, so later visits go straight in. Automatic goes on adjusting from there.
  - Heavy are the labs that have more than one way to calculate or need more than half of a frame at 120 a second for it: in QMKit `tunnelling`, `double-slit`, `aharonov-bohm`, `quantum-field`,
    `spdc`, `quantum-fluid`, `catch`, `interferometer`, `bowling`, `fourier-flight`, `condensate` and `fermi-sea`, and in GRKit `merger` and `trip`. All others open straight away.
- The three labs that may refuse ask the benchmark's result, or measure themselves for a moment, before they say that a computer is too weak. They always offer to try anyway.
- The setting is kept in the browser's storage. All kits share it, because their sites have the same origin, https://tonyxtyan.github.io/. Kept with it are the browser's version and the
  name of the graphics card where the browser gives one. If one of them has changed, what was learned is thrown away and the benchmark is offered again.
- Where storage is blocked, and in a lab inside a page of another site, nothing is kept and nothing fails: automatic starts from its guess each time. The setting is not in the shared link, because it is
  about the computer and not about the lab.

## 23. Touch

Reading every lab for touch showed that much of what is wrong is the same everywhere and is mended here once:

- **Scrolling:** a picture that takes a finger blocks the scrolling of the page over all of it, unless the lab says `scroll`. The default becomes `scroll: "free"`, where the page scrolls until the lab has taken hold.
- **Holding near a mark:** a helper for pictures where a press sets a point. A finger near the point drags it, a tap elsewhere sets it, and a stroke elsewhere scrolls. Labs take it up one by one.
- **Buttons on the picture:** room is kept for one row, and on a phone there are often two or three, which cover the picture. The page keeps the room that they really take.
- **Hints:** a lab names what can be dragged or pressed, and the page writes it on the picture until it has been done once.
- **Pictures with depth:** one finger turns them, and can't tip them, because up and down scrolls the page. Two fingers tip and zoom.
- **Time:** in a picture where a press picks the time, a finger can also drag along it sideways.
- **Choices on the picture** have their question before them, as "The electrons: real, no repulsion, no exclusion".
- **Starting over:** a button brings all settings and the scene back, and choosing the same preset again works.
- **Steps:** a slider for whole numbers has a button for one up and one down.
- **Settings that don't count just now** are hidden and not grey, and "Stay at" moves under the advanced ones.
- What is held is shown beside the finger and not under it, by a helper that labs can use.

## 24. Browsers

- Today, from the code and not tried: the pages need WebGL 2 for pictures with depth, worker scripts that are modules, and units such as `svh` in the styles, and the documentation needs MathML, so about Chrome and Edge 109, Firefox 121 and Safari 15.4 or
  later. Without WebGL 2 a lab with depth says that its graphics didn't start.
- WebGPU is only ever an extra. It is in Safari from version 26 on macOS 26, iOS 26 and iPadOS 26 on, and `tunnelling`, `double-slit`, `aharonov-bohm`, `quantum-field`, `spdc`, `quantum-fluid` and GRKit's `merger` can use it.
- Films are made with the browser's own encoder, or recorded where it has none.
- Suggestion: the last two versions of Chrome, Edge, Firefox and Safari are tested, on a desktop, a phone and a tablet, and older ones are not turned away but told what is missing.
- Only GRKit is tried in real browsers by its CI today, in Chromium and WebKit. The shared browser test does it for all.

## 25. Scientific graphics and evidence

[GRAPHICS.md](GRAPHICS.md) defines the shared graphics vocabulary and regression gate before pilot migration. [CLAIMS.md](CLAIMS.md) defines a version-pinned mapping between lab, solver/API, documentation, formal theorem and numerical tests, preserving the scope and assumptions of each. These are additive contracts: retain the existing rendering and documentation builders and do not change physics or proofs in the UI run.

## Later

- A DOI for every release, so that papers have a lasting reference.
- Simple statistics without cookies, to see which labs are used. GoatCounter is one example, and nothing is chosen. It needs an account and a script on the pages, so it is not part of this run.

Drafted by Claude Duet for Tony
