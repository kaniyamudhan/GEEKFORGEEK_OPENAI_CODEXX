# Local asset inventory · SAYO 3.0

All dimensions below are configurable study defaults in metres. No externally sourced mesh, image, material map, video, character, sound or model weight was added. Nothing in the product browser requires a network connection. These are original procedural models authored for this project. No separate third-party art permission or paid subscription is required for the local demo. No public license for the project itself is implied.

The machine-readable catalogue is the exported catalog array in apps/web/Library.tsx. It now contains more than 70 local product definitions with stable asset keys, categories, dimensions, colour defaults, element types and Lucide icons. The icons are category illustrations, not product renders. The renderer in apps/web/meshes.ts constructs procedural study models when needed. Wall, opening, stair, roof and service geometry is in apps/web/building.ts.

| Collection | Contents |
|---|---|
| Living | Sofa, loveseat, armchair, television, coffee table, main door, lights, fan and electrical points |
| Bedroom | Queen and single beds, wardrobe, bedside table, curtains, split AC, lights, fan and electrical points |
| Kitchen | Sink/counter, granite slab, modular cabinet sets, mixer tap, cooktop, chimney, microwave, refrigerator, ventilator, window and water/drainage points |
| Bathroom | Toilet, basin, glass shower, bathtub, mixer tap, health faucet, floor drain, heater, mirror and ventilator |
| Water and rainwater | Municipal inlet, sump, tank, pump, cold/hot water route, gutter, downpipe, leaf filter, first-flush diverter, filter chamber, collection tank, recharge pit and inspection chamber |
| Drainage and electrical | Wastewater routes, preliminary septic tank, outlets, ceiling lights and fans |
| Pooja | Mandir and brass lamp |
| Gym | Treadmill, dumbbell rack and mat |
| Parking, garden, office and lighting | Generic car, plant, workstation, reading lamp |
| Architecture and custom | Stair, box, cylinder, sphere and cone. A separate free-profile tool extrudes user-drawn geometry. |
| Procedural finishes | Canvas-generated wood grain, tile grout, fabric weave, stone fleck, local SAYO screen card, solid metal and paint. |
| Exterior context | Procedural trees, terrain, eaves and trim for presentation. Excluded from project measurements. |

Three.js including RoundedBoxGeometry and OrbitControls inherits the installed MIT license. Lucide attribution and all existing dependencies remain listed in THIRD_PARTY_LICENSES.md. No rendering package was added. Review provenance before introducing any external meshes or textures.

The exterior roof surfaces, shingle pattern, entry and planter geometry are generated locally from project code. No third-party imagery, models or textures added.
