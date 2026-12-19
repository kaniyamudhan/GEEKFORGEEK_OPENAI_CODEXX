# Reproducible local benchmark

Run `.venv/bin/python -m scripts.benchmark`. Synthetic G+1, 30 × 50 ft, 86 elements. Median of 11 calls in milliseconds, excluding HTTP and rendering.

- Copy model and edit one coordinate 0.514 ms
- Recompute one BOQ 2.107 ms
- Review one move 4.667 ms
- Enumerate and rank all swaps 108.312 ms

| Swap kitchen with | BOQ delta INR | State-aware delta INR | Affected | Rework | Delay days | Conflicts |
|---|---:|---:|---:|---:|---:|---:|
| Living | -509.44 | 1370.59 | 6 | 3 | 2 | 0 |
| Bedroom 1 | 509.46 | 2389.49 | 6 | 3 | 2 | 0 |
| Bath 1 | 927.82 | 2807.85 | 5 | 3 | 2 | 0 |
| Parking | 1412.24 | 3292.27 | 5 | 3 | 2 | 0 |
| Bath 2 | 2838.63 | 4718.66 | 5 | 3 | 2 | 0 |
| Bedroom 2 | 2841.51 | 4721.54 | 6 | 3 | 2 | 0 |
| Bedroom 3 | 3113.47 | 4993.50 | 6 | 3 | 2 | 0 |
| Pooja | 1004.68 | 2884.71 | 5 | 3 | 2 | 1 |

Manual check for Living swap, each run changes by one bay, 8.044 / 3 m. Pipe shortens and wire lengthens. At 320 and 130 INR/m this gives about −509.45 INR before independent line rounding. Three items cost 750 INR to rework. The previous 3.531333 m pipe adds 1130.03 INR if discarded. This is a hand calculation, no human timing study. The column clash case is synthetic. No population accuracy, professional validation or comparative speed claim.
