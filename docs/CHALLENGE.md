# SAYO · Build with Codex One-Month Challenge

**Solo developer** KANIYAMUDHAN Y · [Project and setup](../README.md) · [Challenge release](https://github.com/kaniyamudhan/GEEKFORGEEK_OPENAI_CODEXX/archive/refs/tags/sayo-4-challenge.zip) · [Commit history](https://github.com/kaniyamudhan/GEEKFORGEEK_OPENAI_CODEXX/commits/main/)

## The question behind the project

A family asks to swap the kitchen and living room. Some work is already complete. A new material list can make the swap look cheaper, yet the family still has to deal with installed pipe and rework. How can the owner see those consequences **before** agreeing to the move?

SAYO lets an owner inspect a proposed change in the house they are editing. The comparison preserves the previous design, checks conflicts, accounts for completed work and records the owner's decision. A designer can point to the affected elements and explain where the estimate came from.

## Judging guide

The weights below come from the challenge brief. Each row points to evidence a reviewer can inspect.

| Criterion | Weight | What to check |
|---|---:|---|
| Lifecycle coverage and depth | 30% | Follow the eight stages below from the original problem to automated verification. |
| Codex capability use and fit | 25% | Compare the [browser scenarios](../tests/immersive.spec.ts), [draw-and-drag regression](../tests/app.spec.ts) and [resulting canvas fix](https://github.com/kaniyamudhan/GEEKFORGEEK_OPENAI_CODEXX/commit/ecfca525430ddc31b117c992133455aecf622733). |
| Model and reasoning-effort discipline | 20% | See the recorded settings and verification choices below. The separately submitted evidence PDF contains timestamped usage records. |
| Working result and engineering craft | 15% | [Run the demo](../README.md#three-minute-demo), reproduce the calculation below and inspect the [passing CI run](https://github.com/kaniyamudhan/GEEKFORGEEK_OPENAI_CODEXX/actions/runs/51740620402). |
| Problem worth solving and originality | 10% | Compare the quantity-only and installed-work estimates. Try the blocked option and confirm that the program prevents approval. |

## Reproduce the decision in under a minute

After [setup](../README.md#run-sayo), run this from the project root. It builds a fictional study in memory and uses the same candidate search as the API. It does not write a project or require a running server.

```bash
.venv/bin/python - <<'PY'
from decimal import Decimal
from apps.api.engine import generate, options

house = generate(30 * 0.3048, 50 * 0.3048, 2, 0, 3)
kitchen = next(item for item in house.items if item.name == "Kitchen")
moves = options(house, kitchen.id)
print("Candidates:", len(moves))
for move in moves:
    if move["name"] not in {"Living", "Pooja"}:
        continue
    report = move["report"]
    if report["blocked"]:
        print(move["name"], "blocked", len(report["conflicts"]), "conflict(s)")
        continue
    total, rework, pipe = (Decimal(report[k]) for k in ("cost", "rework", "replacement"))
    print(move["name"], "quantity change:", total - rework - pipe,
          "rework:", rework, "replacement:", pipe,
          "net INR:", total, "days:", report["days"])
PY
```

**Expected with the release defaults** — eight candidates. Living shows −₹509.44 in quantities, ₹750.00 in rework and ₹1,130.03 in replacement costs. The resulting estimate is **+₹1,370.59 and two days**. Pooja is blocked. This is a reproducible fictional scenario, with no claim of field savings or guaranteed timing.

[Inspect the formula](../apps/api/engine.py) · [Read the assumptions](../ENGINEERING_ASSUMPTIONS.md) · [See the comparison screen](impact.png)

## Eight lifecycle stages

| Stage | Decision or output | Evidence |
|---|---|---|
| 1. Understand | Identify the risk of making a late design decision from a fresh drawing alone. | [Product brief](../PRODUCT_SPEC.md) |
| 2. Plan | Keep coordinates, item identities and construction states in one model. Separate draft review from approved revisions. | [Architecture](../ARCHITECTURE.md) · [Repository guidance](../AGENTS.md) |
| 3. Build | Connect a plan editor, procedural 3D scene, service graph, quantity engine and local storage. | [Studio](../apps/web/Studio.tsx) · [Services](../apps/api/network.py) · [API](../apps/api/main.py) |
| 4. Test | Exercise model validation, account isolation, room changes, PDF downloads and persistence after restart. | [API tests](../tests/test_api.py) · [Browser tests](../tests/app.spec.ts) · [Restart check](../scripts/restart_check.py) |
| 5. Review | Inspect screenshots and CI failures. Correct split-view framing and drawing coordinates after tool switches. | [Split capture](split.png) · [Fix and regression test](https://github.com/kaniyamudhan/GEEKFORGEEK_OPENAI_CODEXX/commit/ecfca52) |
| 6. Document | Explain assumptions, known limitations, source attribution and demo actions. | [Status](../IMPLEMENTATION_STATUS.md) · [Assets](../ASSET_LICENSES.md) · [Demo](../DEMO_GUIDE.md) |
| 7. Ship | Publish a pinned, runnable source ZIP with locked dependencies and local launch instructions. | [Release tree](https://github.com/kaniyamudhan/GEEKFORGEEK_OPENAI_CODEXX/tree/sayo-4-challenge) · [Setup script](../scripts/setup.sh) |
| 8. Automate | Run native checks on pushes, pull requests and manual dispatch. Keep browser traces and databases out of Git. | [GitHub Actions workflow](../.github/workflows/verify.yml) · [Native suite](../scripts/test.sh) |

## How Codex contributed

The project sessions recorded these settings. They describe development activity, not runtime dependencies.

| Recorded model | Effort | Work recorded in the session |
|---|---|---|
| `gpt-6.3-astra` | Low | Initial implementation, duplex iteration, survey projections, exterior geometry, browser checks and release preparation |
| `gpt-6-luna` | Medium | Room-specific product navigation and home-service catalogue iteration |

**Where verification mattered.** Codex used repository inspection and shell commands to trace how an edit reaches the estimate. Screenshots exposed clipping that a numeric assertion missed. In turn, a visual check could not establish that a revision survived a server restart, so a process-level test checks it separately.

**A failure worth reviewing.** The local suite passed while the hosted runner missed a door placement. The [diagnostic run](https://github.com/kaniyamudhan/GEEKFORGEEK_OPENAI_CODEXX/actions/runs/51740193333) recorded three selector entries where four were expected. The editor now measures the pane before paint, and the browser test waits for the actual canvas dimensions after tool changes. The [next branch run passed](https://github.com/kaniyamudhan/GEEKFORGEEK_OPENAI_CODEXX/actions/runs/51740620402).

The private evidence pack records visible exchanges, usage counters and timestamps through its export cutoff. It excludes credentials and internal reasoning. Session settings alone cannot establish which model performed better.

## Limits and next tests

The strongest evidence is the end-to-end change review on fictional data. Field validation of rates, routing and rework assumptions remains open. Other priorities include better walkthrough performance, typed service connections and independent geographical interoperability tests. [Full implementation matrix](../IMPLEMENTATION_STATUS.md)
