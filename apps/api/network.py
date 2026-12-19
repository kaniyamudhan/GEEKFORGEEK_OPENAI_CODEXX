"""Endpoint topology and bounded shortest paths for preliminary service studies."""

from collections import defaultdict
from heapq import heappop, heappush
from math import dist
from shapely.geometry import LineString, Point, box
from shapely.ops import unary_union


def networks(model):
    edges = defaultdict(list)
    groups = []
    for floor in range(model.floors):
        for kind in ["Pipe", "Wire"]:
            nodes = defaultdict(set)
            for i in model.items:
                if i.floor == floor and i.kind == kind:
                    for x, y in i.shape.coords:
                        nodes[round(x, 3), round(y, 3)].add(i.id)
            if not nodes:
                continue
            unseen = set()
            for ids in nodes.values():
                unseen.update(ids)
                for key in ids:
                    edges[key].extend(ids - {key})
            count = 0
            while unseen:
                count += 1
                todo = [unseen.pop()]
                while todo:
                    adjacent = unseen.intersection(edges[todo.pop()])
                    unseen.difference_update(adjacent)
                    todo.extend(adjacent)
            groups.append(
                dict(
                    floor=floor,
                    kind=kind,
                    nodes=len(nodes),
                    components=count,
                    junctions=sum(len(v) > 1 for v in nodes.values()),
                )
            )
    return groups, edges


def route(model, key):
    run = next(
        (i for i in model.items if i.id == key and i.kind in ("Pipe", "Wire")), None
    )
    if not run:
        raise ValueError("Select a service")
    obstacles = [
        i.shape for i in model.items if i.floor == run.floor and i.kind == "Column"
    ]
    if len(obstacles) > 24:
        raise ValueError("Routing search limited to 24 columns")
    barrier = unary_union(obstacles)
    domain = box(0, 0, model.width, model.depth)
    start, end = run.shape.coords
    points = {end}
    for shape in obstacles:
        points.update(
            p
            for p in shape.buffer(0.1, join_style=2).exterior.coords
            if domain.covers(Point(p))
        )
    queue = [(0, [start])]
    done = set()
    while queue:
        cost, path = heappop(queue)
        a = path[-1]
        if a == end:
            return path
        if a in done:
            continue
        done.add(a)
        for b in sorted(points - done):
            if dist(a, b) >= 0.01 and not barrier.intersects(LineString([a, b])):
                heappush(queue, (cost + dist(a, b), path + [b]))
    raise ValueError("No clear path through sampled corners. Check endpoints.")
