# Local asset inventory · SAYO 2.0

All dimensions below are configurable study defaults in metres. No externally sourced mesh, image, material map, video, character, sound or model weight was added. Nothing in the product browser requires a network connection. These are original procedural models authored for this project. No separate third-party art permission or paid subscription is required for the local demo. No public license for the project itself is implied.

The machine-readable catalogue is the exported catalog array in apps/web/Library.tsx. It contains 30 product definitions with stable asset keys, categories, dimensions, colour defaults, element types and Lucide icons. The icons are category illustrations. The renderer in apps/web/meshes.ts constructs models when needed. Wall, opening, stair, roof and service geometry is in apps/web/building.ts.

| Collection | Contents |
|---|---|
| Living | Sofa, loveseat, armchair, television, coffee table |
| Bedroom | Queen and single beds, wardrobe |
| Kitchen and dining | Sink counter with hob, refrigerator, island, dining table, stool |
| Bathroom | Toilet, basin, glass shower |
| Pooja | Mandir and brass lamp |
| Gym | Treadmill, dumbbell rack and mat |
| Parking, garden, office and lighting | Generic car, plant, workstation, reading lamp |
| Architecture and custom | Stair, box, cylinder, sphere and cone. A separate free-profile tool extrudes user-drawn geometry. |
| Procedural finishes | Canvas-generated wood grain, tile grout, fabric weave, stone fleck, local SAYO screen card, solid metal and paint. |
| Exterior context | Procedural trees, terrain, eaves and trim for presentation. Excluded from project measurements. |

Three.js including RoundedBoxGeometry and OrbitControls inherits the installed MIT license. Lucide attribution and all existing dependencies remain listed in THIRD_PARTY_LICENSES.md. No rendering package was added. Review provenance before introducing any external meshes or textures.
