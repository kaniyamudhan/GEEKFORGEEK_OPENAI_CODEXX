from time import perf_counter_ns
from statistics import median
from decimal import Decimal
from apps.api.engine import generate, impact, quantities, options


def measure(fn):
    samples = []
    for _ in range(11):
        now = perf_counter_ns()
        fn()
        samples.append((perf_counter_ns() - now) / 1e6)
    return round(median(samples), 3)


m = generate(9.144, 15.24, 2, 0)
room = next(i.id for i in m.items if i.name == "Kitchen")
moves = options(m, room)
best = moves[0]
r = best["report"]


def geometry():
    temp = m.model_copy(deep=True)
    temp.items[0].x += 0.01


print("# Reproducible local benchmark\n")
print(
    "Run `.venv/bin/python -m scripts.benchmark`. Synthetic G+1, 30 × 50 ft,",
    len(m.items),
    "elements. Median of 11 calls in milliseconds, excluding HTTP and rendering.\n",
)
for title, fn in [
    ("Copy model and edit one coordinate", geometry),
    ("Recompute one BOQ", lambda: quantities(m)),
    ("Review one move", lambda: impact(m, best["model"])),
    ("Enumerate and rank all swaps", lambda: options(m, room)),
]:
    print("-", title, measure(fn), "ms")
print(
    "\n| Swap kitchen with | BOQ delta INR | State-aware delta INR | Affected | Rework | Delay days | Conflicts |"
)
print("|---|---:|---:|---:|---:|---:|---:|")
for o in moves:
    r = o["report"]
    print(
        "|",
        o["name"],
        "|",
        Decimal(r["after"]["total"]) - Decimal(r["before"]["total"]),
        "|",
        r["cost"],
        "|",
        len(r["details"]),
        "|",
        len(r["work"]),
        "|",
        r["days"],
        "|",
        len(r["conflicts"]),
        "|",
    )
print(
    "\nManual check for Living swap, each run changes by one bay, 8.044 / 3 m. Pipe shortens and wire lengthens. At 320 and 130 INR/m this gives about −509.45 INR before independent line rounding. Three items cost 750 INR to rework. The previous 3.531333 m pipe adds 1130.03 INR if discarded. This is a hand calculation, no human timing study. The column clash case is synthetic. No population accuracy, professional validation or comparative speed claim."
)
