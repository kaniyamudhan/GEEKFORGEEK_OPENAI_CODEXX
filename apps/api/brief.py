"""Offline input adapter. Only values directly matched in the brief are used."""

import re


def parse(text):
    s = text.casefold()
    values = {}
    size = re.search(
        r"(\d+(?:\.\d+)?)\s*(?:x|×|by)\s*(\d+(?:\.\d+)?)\s*(ft|feet|m(?:et(?:re|er)s?)?)\b",
        s,
    )
    if size:
        values.update(
            width=float(size[1]),
            depth=float(size[2]),
            unit="m" if size[3].startswith("m") else "ft",
        )
    count = re.search(r"\b(one|two|three|four|five|[1-5])\s*(?:bedrooms?|bhk)\b", s)
    if count:
        values["bedrooms"] = (
            int(count[1])
            if count[1].isdigit()
            else "zero one two three four five".split().index(count[1])
        )
    floor = re.search(r"\bg\s*\+\s*([12])\b", s)
    if floor:
        values["floors"] = int(floor[1]) + 1
    cost = re.search(r"\b(\d{1,5}(?:\.\d+)?)\s*lakhs?\b", s)
    if cost:
        values["budget"] = round(float(cost[1]) * 100000)
    return values
