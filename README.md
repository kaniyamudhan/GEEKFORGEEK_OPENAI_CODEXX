# SAYO · Land to Living

**Walk through a home. Move the kitchen. See what has to be redone.**

SAYO connects the house a family can explore with the work a contractor has already completed. In one test case, a kitchen swap that looks **₹509 cheaper** on paper actually **adds ₹1,371 and two days** to the preliminary estimate.

**[Download the challenge ZIP](https://github.com/kaniyamudhan/GEEKFORGEEK_OPENAI_CODEXX/archive/refs/tags/sayo-4-challenge.zip)** · [Setup](#run-sayo) · [Three-minute demo](#three-minute-demo) · [Challenge evidence](docs/CHALLENGE.md) · [Passing release run](https://github.com/kaniyamudhan/GEEKFORGEEK_OPENAI_CODEXX/actions/runs/51740620402)

## Inside the courtyard duplex

| 01 · See the finished exterior | 02 · Walk into the living room |
|---|---|
| [![Two-storey courtyard duplex with a clay roof, covered entrance and window planters](docs/exterior.png)](docs/exterior.png) | [![First-person living room view with an open door, active TV, mini-map and interaction prompts](docs/walk.png)](docs/walk.png) |
| **03 · Inspect the kitchen counter** | **04 · Check the bedroom layout** |
| [![Kitchen sink, hob and cabinets viewed from inside the room](docs/counter.png)](docs/counter.png) | [![Bedroom view showing the space between the bed and door](docs/bedroom.png)](docs/bedroom.png) |
| **05 · Sit on the sofa** | **06 · Climb to the first floor** |
| [![Seated view across the coffee table toward the television and closed doors](docs/seated.png)](docs/seated.png) | [![View from the foot of the oak stair up to the first-floor landing](docs/staircase.png)](docs/staircase.png) |

These are browser captures of one editable demo home. Select an image to enlarge it. To try it yourself, open **Try demo → Walk** after [setup](#run-sayo). Move with **WASD**, drag to look around and press **E** for the nearby action. Choose **Teleport to room → Ground · Oak stair** and hold **W** to go upstairs.

*The roof, entrance details and landscape are illustrative and excluded from the bill of quantities.*

## What does SAYO add to a house tour?

A walkthrough answers **“Will this layout work for us?”** Once construction starts, the family has a second question. **“Can we still afford to change it?”** SAYO uses the same room and service records for both decisions.

| Who is looking? | What they can check |
|---|---|
| Homeowner | Compare the plan with the space at eye level. Open a door, sit down and check the view. |
| Designer | Inspect the same rooms in 2D and 3D. Locate overlapping rooms and see when a proposed pipe crosses a protected column. |
| Site engineer | Compare new quantities with completed work and procured items. Show the owner the extra cost and time before saving a revision. |

![Synchronized floor plan and furnished cutaway of the courtyard duplex](docs/split.png)

## The kitchen move that reverses the estimate

A new drawing can show a shorter pipe. The homeowner has already paid for the longer one. **SAYO keeps the construction status of the old design in the calculation.**

In the fictional **Marina House** example, moving the kitchen to the living room changes the estimate as follows.

| What the homeowner sees | Effect on the estimate |
|---|---:|
| Change in model quantities alone | −₹509.44 |
| Rework on three completed items | +₹750.00 |
| Installed pipe under the no-reuse assumption | +₹1,130.03 |
| **Preliminary net change** | **+₹1,370.59** |
| Schedule allowance | **+2 days** |

The same comparison flags a service crossing at a protected column for the **Pooja** option and blocks approval. The owner can compare another location, inspect the affected work and save a revision with a PDF.

![Marina House impact inspector ranking eight kitchen destinations with Living selected and the preliminary change displayed](docs/impact.png)

These figures use fictional construction states and illustrative rates. They show how the calculation works. Actual costs, timing and safe routing require qualified review. [Calculation assumptions](ENGINEERING_ASSUMPTIONS.md) · [Review logic](apps/api/engine.py) · [Browser test](tests/app.spec.ts)

## From survey to construction review

| Start with a survey | Furnish a room |
|---|---|
| [![Survey boundary and field area comparison](docs/survey.png)](docs/survey.png) | [![Kitchen catalogue beside the editable plan](docs/kitchen.png)](docs/kitchen.png) |
| **Design → Land** compares the original survey with the draft boundary. Inspect bearings and export GeoJSON. | **Plan → Kitchen** groups cabinets, sinks, taps and openings. Place products and edit their dimensions. |
| **Find a drafting error** | **Inspect services through walls** |
| [![Two overlapping bedrooms highlighted in red with an area warning and controls to locate either room](docs/overlap.png)](docs/overlap.png) | [![Transparent walls exposing the proposed water and power routes in X-ray view](docs/xray.png)](docs/xray.png) |
| The overlap check names both bedrooms, measures the intersection and offers **Locate** and **Undo**. | **3D → X-ray** makes walls transparent. Toggle Water and Power to trace proposed runs. |

### Separate the storeys

![Exploded duplex with the ground and first floor separated and both elevations labelled](docs/exploded.png)

**3D → Exploded** lets a reviewer inspect rooms floor by floor. Adjusting the gap changes only the display. The saved floor elevations stay fixed.

### Try changing one assumption

Open **Plan → Rainwater**. The example starts with 100 m² of catchment, 800 mm of rain, a runoff coefficient of 0.80 and collection efficiency of 0.90. The result is **57,600 litres per year**. Halve the rainfall to 400 mm and the estimate falls to **28,800 litres**. These are editable examples, independent of local weather records.

![Rainwater catalogue and annual collection calculation beside the floor plan](docs/rainwater.png)

## Run SAYO

The submission is a **runnable local release**. The studio URL opens on your own machine after startup. No paid AI key, cloud account or hosted database is required.

1. Use **Ubuntu or Ubuntu in WSL2** with Git, curl, Python 3.12, uv, Node.js 22 and npm 10. Use a WebGL 2 browser for 3D. On WSL, keep the project in the Linux filesystem.
2. [Download and extract the ZIP](https://github.com/kaniyamudhan/GEEKFORGEEK_OPENAI_CODEXX/archive/refs/tags/sayo-4-challenge.zip) and open a terminal in the directory containing `AGENTS.md`. Alternatively, clone the exact submission.

   ```bash
   git clone --branch sayo-4-challenge https://github.com/kaniyamudhan/GEEKFORGEEK_OPENAI_CODEXX.git SAYO
   cd SAYO
   ```

3. Install the locked dependencies and launch the server. First setup needs internet access. Core design work runs offline afterward.

   ```bash
   chmod +x scripts/*.sh
   scripts/setup.sh
   scripts/start.sh
   ```

4. Open **[SAYO on localhost](http://127.0.0.1:8173)** and select **Try demo**. For persistent work, use **Get started** to register a local account. Demo access ends on logout.
5. Stop the server with `scripts/stop.sh`. To reopen it later, use `scripts/start.sh`.

If the page does not open, check [server health](http://127.0.0.1:8173/api/v1/health), run `scripts/doctor.sh` and inspect `evidence/server.log`. [Troubleshooting, backups and recovery](docs/OPERATIONS.md)

## Three-minute demo

### 1. Explore the courtyard duplex · first minute

1. Choose **Try demo → Split**. Select a room and compare its plan with the furnished cutaway.
2. Choose **3D → Exterior**. Orbit the building and compare Clay, Slate and Flat roof styles.
3. Switch to **Exploded**. Adjust the gap to separate the storeys without altering the saved elevations.
4. Choose **Walk**. Drag to look, move with WASD, open a door and sit on the sofa. Return to **Plan**.

### 2. Reproduce the kitchen comparison · next two minutes

The courtyard duplex and the cost example use **different layouts**. Use a fresh project for the figures above.

1. Open **Projects → New project**. Name it **Marina House**. Keep the default 30 × 50 ft three-bay layout and rates, then choose **Create project**.
2. Open **Kalavai** to inspect the bill of quantities. Choose **Review changes → Compare moves · Kitchen**.
3. Select **Pooja**. Find the service and column conflict. Then select **Living** and compare the rework allowance, pipe and schedule.
4. Toggle **View saved design** to compare the proposal with the previous revision. Return to the candidate and choose **Approve revision**.
5. Download **Saved R2 · PDF**. Reopen the project and check that revision 2 persists.

Approval records the owner's choice. All designs and estimates remain preliminary. [Extended demo guide](DEMO_GUIDE.md)

## Build with Codex · One-Month Challenge

**Solo project by KANIYAMUDHAN Y** · 4.0 preview · [Eight lifecycle stages and judging criteria](docs/CHALLENGE.md)

[![Verify SAYO](https://github.com/kaniyamudhan/GEEKFORGEEK_OPENAI_CODEXX/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/kaniyamudhan/GEEKFORGEEK_OPENAI_CODEXX/actions/workflows/verify.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-13675f)](LICENSE)

The [judging guide](docs/CHALLENGE.md#reproduce-the-decision-in-under-a-minute) includes a short script that reproduces the kitchen comparison from the calculation engine. It runs locally without opening the browser.

## How it works

| Layer | Responsibility | Source |
|---|---|---|
| React, TypeScript and Konva | Edit rooms, walls, hosted openings and products in plan | [Plan](apps/web/Plan.tsx) · [Studio](apps/web/Studio.tsx) |
| Three.js | Build floor geometry, procedural furnishings and walkable scenes | [Building](apps/web/building.ts) · [Walk](apps/web/walk.ts) |
| Python, Shapely and Pydantic | Validate geometry, evaluate revisions and inspect service connectivity | [Engine](apps/api/engine.py) · [Networks](apps/api/network.py) |
| FastAPI and SQLite | Store local accounts, project revisions and site records | [API](apps/api/main.py) · [Site journal](apps/api/site.py) |

Codex assisted development and testing. At runtime, local rules interpret supported briefs and compare candidates. The calculations work without a language model. See [architecture](ARCHITECTURE.md) and [the eight-stage development record](docs/CHALLENGE.md).

## Verify the release

The challenge revision [ecfca52](https://github.com/kaniyamudhan/GEEKFORGEEK_OPENAI_CODEXX/commit/ecfca525430ddc31b117c992133455aecf622733) passed **14 Python tests, 10 Playwright tests and a process restart check** locally. [GitHub Actions also passed](https://github.com/kaniyamudhan/GEEKFORGEEK_OPENAI_CODEXX/actions/runs/51740620402).

```bash
scripts/setup.sh --test
# On a fresh Ubuntu host, install missing Chromium system libraries if needed.
npx playwright install-deps chromium
scripts/test.sh
```

The browser dependency step may require administrator access. Tests use separate local databases and ports 8174 and 8175. Keep generated traces private.

## Scope and responsible use

- **Working today** — editable plans, shared 3D views, alternative kitchen placements, preliminary quantities and costs, revision approval, PDF export and a site journal.
- **Partial** — survey entry is offline, service connectivity covers same-floor segment endpoints and the construction player shows visibility stages. Software-rendered walkthroughs can be slow.
- **Future work** — online maps, terrain, detailed fixture ports, professional role workflows and broader CAD/BIM interchange.

Use fictional data for demonstrations. Obtain qualified review before making safety-critical decisions. Keep databases, credentials, certificates and precise property coordinates private.

[Implementation status](IMPLEMENTATION_STATUS.md) · [Test report](TEST_REPORT.md) · [Security](SECURITY.md) · [Asset credits](ASSET_LICENSES.md) · [Map data](MAP_DATA_LICENSES.md) · [Third-party licenses](THIRD_PARTY_LICENSES.md) · [MIT license](LICENSE)
