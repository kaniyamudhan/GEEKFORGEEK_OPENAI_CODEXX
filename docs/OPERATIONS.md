# Local operations

- `scripts/doctor.sh`, `scripts/build.sh`, `scripts/test.sh`. Tests use separate databases, ports 8174 and 8175 and the gitignored evidence directory. Chromium traces contain test data. Restart after changing Python code. Rebuild after changing the web client.
- `scripts/seed-demo.sh`, then `scripts/start.sh --demo` with the main server stopped. Read access.txt in the folder printed by the seed script. `scripts/reset-demo.sh` creates a fresh isolated dataset, retaining the previous one. Restart with --demo. Office and retail samples are blank sites.
- `scripts/backup.sh` copies the default native database. `scripts/restore.sh local-data/backup-....db` checks integrity, restores separately, clears sessions and prints a launch command. For custom or demo directories back up the corresponding sayo.db separately while stopped. Keep backups private.
- Development recovery only, run `.venv/bin/python -m scripts.recover` on the trusted host. It changes a local password and invalidates sessions. No email recovery endpoint.
- [API schema](http://127.0.0.1:8173/openapi.json), [health](http://127.0.0.1:8173/api/v1/health) and [Swagger UI](http://127.0.0.1:8173/docs). Swagger UI itself needs external assets and write requests need X-Sayo set to 1. The app uses local bundles.
- Optional, unverified Docker Engine profile via `docker compose up --build` on the same port with a separate named volume. No public deployment configuration.
- [Status and roadmap](../IMPLEMENTATION_STATUS.md) · [Architecture](../ARCHITECTURE.md) · [Safety](../ENGINEERING_ASSUMPTIONS.md) · [Security](../SECURITY.md) · [Demo](../DEMO_GUIDE.md) · [Benchmark](../BENCHMARK.md) · [Licenses](../THIRD_PARTY_LICENSES.md)

No regulatory compliance, structural adequacy, installation safety or professional validation is asserted.

## Troubleshooting

| Symptom | Check |
|---|---|
| Script permission denied after ZIP extraction | Run `chmod +x scripts/*.sh` from the extracted project root. |
| Browser cannot connect | Check `evidence/server.log` and the health link above. Confirm that port 8173 is free before starting. |
| 3D unavailable or slow | Check WebGL 2 support. Select Performance quality or use Plan for drafting. |
| Draft disappears after clearing browser storage | Reopen the last approved revision. Unapproved drafts live in the browser. |
| Browser test cannot find Chromium | Run `scripts/setup.sh --test` and install the required browser libraries as described in the [README](../README.md). |
