# Scientific graphics: shared visual contract

**Status:** Stage 0/1 design contract. Freeze the API and tokens only after the independent pilot review. This applies to the scientific diagrams, charts, interaction markers and still images of current and future physics kits. It is not a new physics engine, a requirement to replace Canvas/WebGL with SVG, or a wholesale redesign of the lab's drawings.

## Ownership and starting point

Reuse QMKit's existing semantic palette, Canvas/Recorder drawing helpers and common live/still state (`demos/kit/style.js`, `draw.js`, `pictures.js`); extract SRKit's reusable arrow, dial, label and world/screen transform; use GRKit's existing separation of physical state from view. Preserve current drawing and still-export contracts at extraction. Do not introduce a rival scene graph, SVG recorder or plotting framework. The Drawing owner manages the shared library and its primitives; the Colour owner owns the semantic palette; a separate test owner maintains fixtures. One owner changes a shared file at once.

Physics and interaction semantics stay in each kit. Graphics takes a state and declared coordinates, does not calculate new physical quantities or alter simulation state. Local helpers remain local until they have two genuine consumers. New shared primitives require a semantic definition, gallery example, fixture and compatibility test before consumers update their pin.

## Coordinates and rendering

- Declare axes, units, origin, handedness, projection and angular/sign convention. Use a single explicit world-to-logical transform, with its inverse for input where meaningful. Screen y increases downward; do not silently invert physical y twice. Unequal scales are fine for charts, but label them and do not pretend slopes or angles are Euclidean.
- Geometry is in world or logical coordinates, never undocumented mixtures. DPR affects raster resolution, not physical scale or pointer coordinates. A fixed-aspect SVG uses a positive finite viewBox and preserves aspect ratio; responsive charts recalculate their logical width, label margins and clip bounds. Clip data, not ordinary axes or labels. Maintain anchors across projected views; annotate non-scale schematics. Never stretch measurements or vectors for visual convenience.
- For isometric/axonometric illustrations declare projection, origin, depth ordering and anchors. Do not describe foreshortened lengths as measurements. Keep existing 3D renderers and projection semantics.
- Handle zero vectors, degenerate ranges, missing readings, empty series and invalid log-domain values explicitly. Plot unavailable data as gaps, not fabricated zeros.

## Semantic style tokens

Extend the existing shared style module; no parallel palette. Provisional logical-point defaults to verify in the pilots: grid 1, secondary 1.5, primary 2, selected/result 3; primary text 13, ticks 12, axes 14; padding 8 and label gap 8–12; tick 5, marker radius 4, selected halo 7, arrowhead 9 with bounded scaling for short arrows. These are starting metrics, not scientific dimensions or an instruction to restyle all existing lab pictures.

Use named roles for static geometry, grid, guide, reference, measured data, field/phase values, quantitative vectors, direction-only indicators, selection, focus and warning. Use consistent joins/caps, reference and uncertainty dashes, and semantic point/marker shapes. Draw quantitative strokes in logical screen coordinates so world zoom does not unintentionally change their weight. Use non-scaling SVG strokes only where export compatibility is verified.

Page accents identify the kits and controls, never physical quantities. Sequential, diverging, cyclic and categorical maps declare meaning, scale and units. Physical colors keep their quantitative meaning; use labels, marker/dash/pattern and other redundant cues rather than silently recoloring scientific data. Dark/light and high-contrast variants preserve roles. Target at least 4.5:1 for ordinary text and 3:1 for needed graphical/UI marks; test actual backgrounds and color-vision accessibility. Literal colors/fonts/weights are allowed only for a scientific or licensed value or a documented local exception.

## Minimal reusable vocabulary

Extend existing Canvas/Recorder-compatible helpers, not a new solver. Names below are provisional.

| Primitive | Contract |
| --- | --- |
| arrow / vector | Tip exactly at destination; no misleading arrow for zero magnitude. Quantitative vector has world transform and declared reference scale. Direction-only or illustrative flow uses a different semantic role and legend. |
| dimension / angle / leader | Measurement with explicit unit, end ticks and anchors; angle sign in physical coordinates. Calls out geometry without impersonating an applied vector. |
| marker / label / legend | Named selection, reference and reading roles; deterministic label priority, candidate placements, margin and optional leader; use an accessible text/list fallback instead of overlaps. |
| axes / series / clip | Named units, scale, ticks, bounds, continuous/step/point/band modes; never connect missing data; discern model, references and uncertainty. |
| schematic components | Incremental educational symbols (mass, support, spring, pivot, circuit terminal, connections and junctions) with documented idealization, orientation and anchors. Crossings are distinct from junctions. Add only genuine pilot/kit consumers. |

Layer frame/grid, static geometry, dynamic physical paths/markers, guides/uncertainty, selection and interaction, then labels/legend/readings. Isolate Canvas context state (save/restore, clip, dashes). Labels and values are also available as text; provide descriptive picture names and keyboard alternatives to manipulation. Keep practical touch targets and visible focus; pointer mapping must match resize, zoom and DPR. Reduced motion stops decorative animation, not navigable numerical states.

## Export and identity

Use the same frozen scene routine for live and still with identical frame, parameters, viewport, seed, unit system, theme and projection. Keep raster/GPU data where appropriate, with vector annotations where meaningful. SVG is well-formed, self-contained, with finite dimensions and no external font, stylesheet, script or image dependencies. Inline resolved export palette values. Headless and printed slides must not depend on DOM-only behavior.

Every clip, gradient, marker and accessible label reference has a deterministic per-mount prefix and local sequence. Repeated instances must not share IDs or reference each other's definitions; standalone export can use a stable fixed prefix. No random/time-based ID in a reference artifact. Normalize only documented differences when comparing snapshots.

## Acceptance and migration

1. Stage 0 records exact commits, URLs, settings, seed, three explicit frame times/readings, theme, viewport, SVG/still and render cost. Preserve baseline artifacts.
2. Stage 1 extracts existing helpers unchanged, freezes initial token/API shapes after pilots and adds a versioned canonical gallery. Pilot a spacetime diagram, representative quantum plot, basic neutral vector/field diagram and a paired apparatus/chart view. Do not overhaul other internal lab drawings in the same run.
3. Unit tests: transform/inverse and physical signs, zero vector, non-square viewport, axis ticks and gaps, arrow tip/reference scale, junction semantics, clipping/labels, finite geometry, isolated context state.
4. SVG parse checks: valid dimensions, unique IDs, local references, no nonfinite coordinates or unsupported external dependency. Test two mounts, repeated stills and slide components. Lint new unauthorized local literals and duplicated helpers; allow documented legacy or scientific exceptions.
5. Snapshot key geometry/normalized SVG and deterministic raster references at recorded sizes, with reviewed tolerance for browser/font differences. Check dark/light/high contrast, keyboard focus, screen-readable text, colour-vision alternatives, 390/820/1440 widths, touch, resize, offline standalone, embedded and TeXCast still/live.
6. Compare physical readings against Stage 0; never update golden values to mask a regression. Changed expected output requires independent review. Physical GPU/device performance is a separate check, not established by headless render tests. Leave unresolved internal drawing changes on kit handoff rather than hiding failures.

Local exceptions must specify purpose, affected files, owner and migration rationale. The coordinator owns shared version pins; no parallel incompatible changes.

## Agent instruction

Keep AGENTS.md to a concise link to this spec. Before changing a diagram, inspect the canonical gallery, reuse the pinned primitives and tokens, document any justified local exception and run the stated checks.
