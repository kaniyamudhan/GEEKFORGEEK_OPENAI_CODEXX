# 2.0 additions

Migration 003 adds project lifecycle metadata to SQLite. The API keeps the v1 endpoint namespace, validates backwards-compatible design fields with defaults, and builds templates from apps/api/templates.py. Projects.tsx handles the catalogue of designs and project actions. Library.tsx holds product definitions and floor controls. Furnish.tsx evaluates placements. Plan.tsx uses the helpers in design.ts. Three.tsx owns WebGL resources, camera and HUD. building.ts constructs storey groups with view-only separation, meshes.ts builds procedural products and shared materials, and walk.ts runs the camera and interactions. The application still uses the original frameworks and lockfiles.

# Architecture

```mermaid
flowchart TD
  Browser[React + TypeScript shell] --> Draft[Local candidate and undo history]
  Draft --> Plan[Konva plan]
  Draft --> Scene[Lazy Three.js scene]
  Draft --> API[Same-origin FastAPI v1]
  API --> Auth[Session and owner checks]
  Auth --> SQL[SQLAlchemy Core + SQLite]
  API --> Model[Pydantic model v1]
  Model --> Geometry[Shapely footprints and paths]
  Geometry --> Cost[BOQ and Kalavai]
  Geometry --> Graph[Service graph and dependencies]
  Graph --> Review[Ranked move review]
  Cost --> Review
  Review --> Decision[Explicit owner approval]
  Decision --> SQL
  SQL --> PDF[ReportLab saved report]
```

The monorepo has two apps and a single native runtime. The Python module apps/api/engine.py defines canonical metre geometry and rules. apps/api/network.py handles service graphs. apps/api/site.py handles the journal. The independent TypeScript interfaces in apps/web/model.ts mirror API fields. Strict Pydantic validation runs before draft analysis. The server compares submitted candidates with its own baseline and derives costs and blocking conditions anew. A conditional revision update and insertion of model plus report use the same transaction. Browser history and suspended drafts are separate from accepted database revisions.

Users own sessions, profile JSON including completed property text, certificate BLOBs and projects. A project points to its latest revision. Each immutable snapshot contains the whole design, rates and report. Journal entries reference a specific revision. SQL files run in ascending PRAGMA user_version order on startup. Back up before upgrades. Unknown future database versions fail closed. Model schemaVersion currently accepts 1. Future schema changes require explicit converters and historical fixtures.

The native stack uses SQLAlchemy Core with SQLite-specific SQL migrations, custom CSS, React state, Fetch, Konva and direct Three.js. No external microservice. Postgres, Alembic, R3F, the broader UI library stack, CP-SAT and Ollama remain integration work. Bounded search enumerates room pairs. No trained model or external prompt execution. One worker and on-demand WebGL reduce idle load. Geometry is rebuilt on changes. Measured timings are in BENCHMARK.md.

## Survey and presentation

An optional survey object travels in the existing version-one model JSON and revision validator. Survey.tsx projects imported vertices and retains their geographic source. Split filters the shared item set to the active plan floor and uses the existing Three scene and selection callback. Scene reconstruction on edit is still a performance limitation. exterior.ts merges adjoining rectangular rooms into roof wings, registers face buffers for disposal and builds local details in opening coordinates.
