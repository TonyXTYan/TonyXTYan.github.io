# Plan: one shared base for the lab pages

Status: a plan, on hold. Nothing here is built, and building starts when Tony says so.

It is for the lab pages and the documentation of SRKit, GRKit and QMKit, and all of it is to be built together. "Leaning" marks what is likely but not settled.

## 1. Shared styles and page code

- The styles, and the code that every lab page needs, live on this branch, and every kit takes them from here.
- The start is what QMKit has already, in its `demos/kit`: it is the furthest along.
- Each kit pins a version, so a change here reaches a kit only when that kit moves its pin.
- Each kit keeps its own physics and numerics.

## 2. Labs declare, the page builds

- A lab declares what it simulates and which parameters can be changed.
- The controls are built from that declaration, the same way in every kit, so no lab builds an interface of its own.
- Leaning: the picture follows live while a parameter changes.

## 3. Getting around

- No row of tabs on a lab's page.
- One way back, to all the labs.
- Related labs are linked at the very bottom of the page, in every kit. The double slit, for example, links to tunnelling and to the Aharonov–Bohm effect,
  the decoherence of qubits to the other labs about qubits, and the quantum field to the Standard Model.
- Such links also lead from one kit to another where that is relevant.

## 4. Little scrolling

- Controls are laid out so that they can be used with as little scrolling as possible.

## 5. Speed

- Oldest computer to support: a fourth-generation Intel processor with no graphics card. 15 frames a second at low quality is enough there.
- Every simple lab should run on it. A lab with a very heavy simulation may say instead that the computer is too weak.
- Modern laptops, phones and tablets: 120 frames a second at the screen's full resolution, where the screen can show that many, unless
  the simulation is very heavy.
- To be tested on real devices: Apple silicon laptops, a phone and tablets.

## 6. An explanation page for each lab

- What the lab is for, which algorithms it uses, what it assumes and where its limits are.
- Links to the documentation, and to other helpful explanations.

## 7. An audit of the labs

- For every lab: whether its controls make sense, and whether anything behaves strangely and needs fixing.

## 8. Tags for QMKit's labs, and filters for every kit

- There are many labs now, so each gets tags, and visitors can filter by them.
- The list goes by areas of physics unless a visitor chooses otherwise.
- Tags may overlap. One lab can be educational, a game, a sandbox, research, a utility and WebXR in any combination.
- Game and sandbox are two tags. A game is guided, and in a sandbox a visitor does whatever they like.
- A tag for the level of the physics as well.
- A filter in a page's address picks labs, so that a view can be shared as a link. The setting is the same on every kit's lab pages: `?filter=…`.
- Course labels belong to one repository each: the filter itself is shared, and every kit holds the course labels of its own labs, if it has any.
- QMKit has two, `course_QM1` and `course_QM2`, for a first and a second course in quantum mechanics. They are hidden: no menu offers them, and
  only a link has them, such as `?filter=course_QM1`. SRKit and GRKit have none for now.
- A second setting, `?group=…`, says how the list is arranged: by areas of physics if it is left out.

## 9. The page that lists the labs

- A search box.
- Visitors choose how the labs are shown: as a list, or as thumbnails, with a choice of size.
- Leaning: the page remembers the choice, and the address can set it, as with `filter` and `group`.

## 10. Documentation in the same design

- The kits' documentation pages share one design, from this branch, as the lab pages do.
- So do those of the public Lean libraries, `physlib_*`, whose documentation is also to become easier to read for people.

## 11. A page called Physics Kits

- A page on https://tonyxtyan.github.io/ that lists the public physics repositories with a summary of each, beginning with SRKit, GRKit and QMKit.
- Every kit's front page links to the other kits, at the very bottom.
- Leaning: the same place links to the Physics Kits page, and one list of the kits on this branch serves both.
- To choose then: if a kit takes that list with the version that it pins, a new kit shows on its front page only once its pin has moved. If the
  page reads the list live from the site, a new kit shows everywhere at once, but the front pages then depend on one more file at run time.

## 12. A link to exactly this

- A lab's settings can stand in the address of its page, so that a shared link opens the lab exactly as it was set up.
- The part of a lab that saves a picture or a film also offers such a link.

Drafted by Claude Duet for Tony
