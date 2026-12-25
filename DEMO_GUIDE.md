# SAYO 2.0 · Design it. Engineer it. Build it. Experience it.

Use a fresh fictional account or Try demo. The new demo opens Courtyard duplex, an L-shaped design. The prior release's financial comparison below uses the three-bay rule on a 30 × 50 ft site. It gives different results from the new design.

## Three-minute tour

| Time | Screen actions and narration |
|---|---|
| 0–25 | Register or use Try demo. Choose Projects → New project → Courtyard duplex. “Every thumbnail comes from editable room geometry. We can change site dimensions and floor count before creation.” |
| 25–55 | Create. Open Floors and inspect elevation and slab data. Select Living to inspect dimensions. Drag from Products into a clear area. Set its material and undo. “The draft is separate from the saved design.” |
| 55–85 | Choose 3D, Exterior, Dollhouse and Exploded. Move Gap, then switch to X-ray. “All floors use real elevations. The extra separation exists only in the viewer.” |
| 85–120 | Review changes → Compare moves · Kitchen. Choose a candidate and toggle View saved design. Show Kalavai and Impact. “This preliminary allowance includes installed work. Approval records the owner's design decision.” Approve a valid option and export the PDF. |
| 120–135 | Play build. “These are visibility stages for the modeled elements.” Stop at Roof. |
| 135–180 | Click Walk. Drag to look, click the door action, sit, turn on the TV, stand, then switch the lamp. Choose Teleport to room → Ground · Oak stair. Hold W or the upper movement pad to walk up the stair. “The tour uses the design we just reviewed.” |

## Five-minute version

Add 30 seconds to show Projects → … → Mark completed and reopen the property. The status is entered by the owner. Add 30 seconds to show soft deletion and restoration on a separate duplicate. Add 30 seconds to draw a six-corner plot in a blank design, close it, inspect perimeter and use Measure. Add 30 seconds to show Products → Custom → Draw custom profile, close a non-crossing shape, adjust height and preview in 3D.

Controls include WASD, Shift, E, mouse drag, optional pointer lock, on-screen direction buttons and Escape. The room list explicitly teleports to a valid free point. Walk controls apply collision checks. An unoccupied room is needed to start. A manually drawn stair needs a room on both levels and clear landing space. Use the fully modelled duplex for the stair demonstration. Select a room and expand Furnish this room to preview deterministic local suggestions. Undo before previewing another option.

Record locally using the instructions below. No video is bundled.

## Earlier release walkthrough

# Demonstration and submission

## SAYO 3.0 room-first slice

Open a project in Plan mode. The left dock now groups Kitchen, Bedroom, Bathroom, Living, Water, Rainwater, Drainage and Electrical products. Selecting a room on the canvas opens a contextual room kit; selecting a service category switches to its components. Choose Rainwater to enter catchment area and rainfall assumptions and review the preliminary annual collection estimate. Select a route product to enter drawing mode and draw it as a plan segment. The route graph currently models same-floor service-segment endpoints only; visible fixtures and tanks are not yet typed graph ports.

The collection estimate uses the values shown in the panel, initially 100 m², 800 mm, 0.80 runoff coefficient and 0.90 efficiency. Those are editable demonstration defaults, not location data. Catalogue meshes are original procedural models and should be presented as editable study geometry, not as photoreal manufacturer assets or approved installation plans.

**Problem.** Moving a kitchen after installation can look cheaper on a new drawing. A homeowner needs to see the work already paid for, the service conflicts and the rework behind that change.

**Submission description.** SAYO is a local construction change-review studio. One editable model feeds 2D, 3D, quantity calculations and candidate revisions. A deterministic search compares kitchen locations against installed elements, highlights column crossings and estimates a preliminary change allowance. Owners review a candidate before saving a new revision and PDF. The demo runs without a hosted database or inference account.

## Three-minute narration and actions

| Time | Screen action | Narration |
|---|---|---|
| 0–20 | Landing page, explode villa | “The sink supply is in. The homeowner wants the kitchen moved. A shorter pipe looks like a saving. What happens to the pipe already installed?” |
| 20–40 | Sign in as seeded engineer, show Profile | “SAYO starts with a professional profile and past work. These are fictional projects. Supporting documents stay private.” |
| 40–75 | Projects → New project, name Marina House. Apply “30 by 50 feet G+1 three bedrooms 35 lakh”. Create. Drag sofa and undo. Toggle 3D. | “Local rules turn a small brief into editable room bays. The floor plan and model use the same objects. We can move furniture and inspect the floor from any angle.” |
| 75–100 | Toggle Water and Power, move stage slider and restore Furniture. Open Kalavai. | “Every model change updates the estimate. We deduct wall openings and show nominal ingredient volumes for the sample columns. These rates are illustrative.” |
| 100–145 | Review changes → Compare moves · Kitchen → Pooja. Scroll to conflict. Select Living. | “The first proposal intersects a protected column. Approval is blocked. Here is another option. The room, counter and pipe are recorded as completed. The wire has already been procured.” |
| 145–165 | Show Living change and affected elements | “The quantity-only estimate drops by about 509 rupees. With three rework items and no reuse of the installed pipe, the preliminary change adds about 1,371 rupees and two days under our assumptions.” |
| 165–180 | Approve, download R2 PDF, reopen project | “The owner can record this choice and keep the report. The model remains local. Engineering review is still required.” |

## Five-minute version

Use the same first 40 seconds. At 0:40–1:30 create a project, open the inspector and show the 100 mm grid. Say “Generated examples include simulated construction states. A blank site starts empty.” At 1:30–2:10 demonstrate orbit, full height, floor isolation and service switches. At 2:10–2:45 explain the nominal mix and rate library. At 2:45–3:45 show the blocked swap, inspect a service, then compare Living and Bedroom 1. At 3:45–4:15 approve Living, download the report and inspect saved history. At 4:15–4:40 record a fictional expense under Site. Say “The journal records actual amounts separately from the preliminary model estimate.” Finish with the architecture diagram and measured benchmark by 5:00. Explain that the deterministic grid and rework rules are limited and pending professional review.

## Recording

Use scripts/seed-demo.sh and scripts/start.sh --demo after stopping the regular server. Keep access.txt, the terminal and passwords off screen. Alternatively use Try demo for a direct start. Record a browser window at 1440 × 900 or higher, use OBS Studio if already available, disable notifications and rehearse with a fresh project. Capture a clean second take for the PDF. Evidence screenshots live under evidence/ as home.png, studio.png, three.png, impact.png and mobile.png. The sample PDF is evidence/report.pdf. Traces under evidence/results are private. No video has been recorded.

## 4.0 preview · fictional courtyard

Open Try demo. Expand Design → Land and enter 80,13 as a fictional anchor, source “Training example” and 176 m² as a simulated field reading. Apply survey and compare the difference. Export the private polygon. For a separate blank project try CSV rows 80,13 / 80.00012,13 / 80.00012,12.99985 / 80,12.99985 on separate lines. Review changes before saving.
Choose Split to select across views, then 3D → Exterior. Compare Clay, Slate and Flat, orbit to the entry and toggle lighting. Use Exploded and Walk as described above. The duplex is an existing template. No ownership, site verification or generated structural design is implied.
