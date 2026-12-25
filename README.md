# SAYO · Land to Living · 4.0 preview

**What will a late kitchen move cost?** Explore a fictional duplex, compare the service and quantity changes, and review the revision before committing it. This solo project runs locally with no paid API. All engineering results are preliminary.

![SAYO exterior preview](docs/exterior.png)

## Run the challenge release

On Ubuntu with Python 3.12, uv, Git, curl, Node 22 and npm 10, extract the source ZIP and open a terminal in the extracted directory. Run `bash scripts/setup.sh` then `bash scripts/start.sh`. If your ZIP tool strips permissions, run `chmod +x scripts/*.sh` first. Open http://127.0.0.1:8173 and choose **Try demo → Split**, then **3D → Exterior**. For tests and the change review walkthrough see below. [Test results](TEST_REPORT.md) · [Demo guide](DEMO_GUIDE.md)

## Contextual home systems

Open [the studio](http://127.0.0.1:8173) after startup below. **Try demo** opens a fictional L-shaped duplex. Choose **3D → Exploded** to separate the storeys, or **Walk** to interact. Use **Projects → … → Move to Trash** for reversible deletion. **New project** includes 22 previews as well as legacy local rules. In Plan, use Products to place furnishings, Plot to draw a boundary and Measure to pick two points. Changes require **Review changes → Approve revision** for durable project persistence.

In Plan mode, choose Kitchen, Bedroom, Bathroom or Living for room kits, or Water, Rainwater, Drainage and Electrical for home systems. Selecting a room opens its contextual catalogue. Rainwater includes an editable, assumption-driven preliminary collection estimate. The original CAD commands are grouped under **Draw tools**. See [updated demo](DEMO_GUIDE.md), [asset inventory](ASSET_LICENSES.md) and [scope and limitations](IMPLEMENTATION_STATUS.md). The example below uses a new project with the default 30 × 50 ft three-bay rule.

# SAYO · Land to Living.

A local construction design and change-review prototype. Imagine. Engineer. Build.

## Launch

Use Ubuntu or Ubuntu in WSL2, Python 3.12, uv, Node 22.24, npm 10, curl and Git. Keep the repository on the Linux filesystem. Run from the project root.

```bash
scripts/setup.sh --test
scripts/start.sh
```

Open [SAYO](http://127.0.0.1:8173). Choose **Try demo** for a fictional G+1 study or **Get started** to register a persistent account. Demo accounts have random credentials and become inaccessible on logout. Use fictional data only. Stop with `scripts/stop.sh`. On WSL open the same URL in Windows. The primary profile uses one process serving compiled React and FastAPI. WebGL 2 is required for 3D. After setup, runtime needs the local server and no internet, AI key or external service. Setup runs npm ci and uv sync, creates private directories, compiles the frontend and applies SQLite migrations. Omit --test to skip Chromium. Browser libraries must already be installed. No privileged package installation.

## Try a design change

1. Open a generated project. Use the ground floor, choose **3D**, drag to orbit, switch to **Kalavai** to inspect illustrative rates. Leave rates unchanged for this example.
2. Open **Review changes** and **Compare moves · Kitchen**. Preview Pooja to see a blocked service crossing. Compare Living. Inspect the rework, consumed pipe and schedule allowance. Choose **Approve revision** to record your decision. Export **Saved R2 · PDF**.
3. For manual drafting choose **New project** and the blank layout. Open **Draw tools** to place a room and wall; the room kit opens on selecting a room. Place catalogue doors/windows against a host wall. Water-system pipe route entries switch to route drawing mode. Use the inspector for exact metres, Ctrl+Z/Y for history and the wheel to zoom. Join service runs at endpoints. Choose a service to propose a route around columns. Floor and layer controls affect visibility. Review a draft before approval. Browser drafts use local storage and can be lost when clearing site data.
4. The Site tab records events immediately against the saved revision. For inventory use a consistent name including unit. Record a purchase once as Receipt, then consumption or waste. Totals treat labour and purchases as costs.

## Local operations

- `scripts/doctor.sh`, `scripts/build.sh`, `scripts/test.sh`. Tests use separate databases, ports 8174 and 8175 and the gitignored evidence directory. Chromium traces contain test data. Restart after changing Python code. Rebuild after changing the web client.
- `scripts/seed-demo.sh`, then `scripts/start.sh --demo` with the main server stopped. Read access.txt in the folder printed by the seed script. `scripts/reset-demo.sh` creates a fresh isolated dataset, retaining the previous one. Restart with --demo. Office and retail samples are blank sites.
- `scripts/backup.sh` copies the default native database. `scripts/restore.sh local-data/backup-....db` checks integrity, restores separately, clears sessions and prints a launch command. For custom or demo directories back up the corresponding sayo.db separately while stopped. Keep backups private.
- Development recovery only, run `.venv/bin/python -m scripts.recover` on the trusted host. It changes a local password and invalidates sessions. No email recovery endpoint.
- [API schema](http://127.0.0.1:8173/openapi.json), [health](http://127.0.0.1:8173/api/v1/health) and [Swagger UI](http://127.0.0.1:8173/docs). Swagger UI itself needs external assets and write requests need X-Sayo set to 1. The app uses local bundles.
- Optional, unverified Docker Engine profile via `docker compose up --build` on the same port with a separate named volume. No public deployment configuration.
- [Status and roadmap](IMPLEMENTATION_STATUS.md) · [Architecture](ARCHITECTURE.md) · [Safety](ENGINEERING_ASSUMPTIONS.md) · [Security](SECURITY.md) · [Demo](DEMO_GUIDE.md) · [Benchmark](BENCHMARK.md) · [Licenses](THIRD_PARTY_LICENSES.md)

No regulatory compliance, structural adequacy, installation safety or professional validation is asserted.

## SAYO 4.0 preview

Run `scripts/build.sh`, then `scripts/start.sh`. Open Try demo and choose Split for the current floor or 3D → Exterior for the illustrated duplex. Design → Land accepts private geographic coordinates offline. See DEMO_GUIDE.md and IMPLEMENTATION_STATUS.md for scope.
