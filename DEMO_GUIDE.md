# Demonstration and submission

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
