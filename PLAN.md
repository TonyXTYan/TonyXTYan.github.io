# Plan: one shared base for the lab pages

Status: a plan, on hold. Nothing here is built, and building starts when Tony says so.

It is for the lab pages of SRKit, GRKit and QMKit. "Leaning" marks what is likely but not settled.

## 1. Shared styles and page code

- The styles, and the code that every lab page needs, live on this branch, and every kit takes them from here.
- Each kit pins a version, so a change here reaches a kit only when that kit moves its pin.
- Each kit keeps its own physics and numerics.

## 2. Labs declare, the page builds

- A lab declares what it simulates and which parameters can be changed.
- The controls are built from that declaration, the same way in every kit, so no lab builds an interface of its own.
- Leaning: the picture follows live while a parameter changes.

## 3. Getting around

- No row of tabs on a lab's page.
- One way back, to all the labs.
- Leaning: a few related labs at the very bottom of the page.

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

Drafted by Claude Duet for Tony
