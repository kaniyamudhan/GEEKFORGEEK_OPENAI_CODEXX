from datetime import date
from decimal import Decimal
from typing import Literal
from pydantic import Field
from .engine import Strict


class Entry(Strict):
    revision: int
    day: date
    kind: Literal[
        "Daily report",
        "Issue",
        "Inspection",
        "Maintenance",
        "Labour",
        "Receipt",
        "Consumption",
        "Waste",
        "Expense",
        "Client payment",
    ]
    label: str = Field(min_length=1, max_length=100)
    note: str = Field(default="", max_length=1000)
    quantity: Decimal = Field(default=Decimal(1), gt=0, max_digits=9, decimal_places=3)
    rate: Decimal = Field(default=Decimal(0), ge=0, max_digits=10, decimal_places=2)


def ledger(rows, budget):
    stock = {}
    cost = paid = 0
    for row in rows:
        k = row["kind"]
        if k in ("Labour", "Expense", "Receipt"):
            cost += row["amount"]
        if k == "Client payment":
            paid += row["amount"]
        if k in ("Receipt", "Consumption", "Waste"):
            name = row["label"]
            stock[name] = stock.get(name, Decimal(0)) + Decimal(row["quantity"]) * (
                1 if k == "Receipt" else -1
            )
    return dict(
        entries=rows,
        stock={k: str(v) for k, v in stock.items()},
        spent=cost,
        paid=paid,
        remaining=budget * 100 - cost,
    )
