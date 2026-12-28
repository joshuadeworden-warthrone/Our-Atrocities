#!/usr/bin/env python3
"""Build assets/borders/powers.json: how much land each state or empire held, year by year, measured on the border maps.

    python3 scripts/build_powers.py           writes the file
    python3 scripts/build_powers.py --check   says whether it is up to date

It reads only assets/borders/, which scripts/build_borders.py makes, and data/borders/powers.json, which says what names
count as one power. Land is counted for the power that held it, under the name the border source gives that power.
Areas come from simplified outlines, so they are rounded to two figures and shown as "about".
"""
import collections
import json
import math
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
MAPS = ROOT / 'assets' / 'borders'
OUT = MAPS / 'powers.json'
RADIUS = 6371.0088


def arc_areas(topology):
    """The area between each arc and the equator, in square kilometers, so that a ring is the sum of its arcs."""
    sx, sy = topology['transform']['scale']
    tx, ty = topology['transform']['translate']
    out = []
    for arc in topology['arcs']:
        x = y = 0
        total, last = 0.0, None
        for dx, dy in arc:
            x, y = x + dx, y + dy
            here = (math.radians(x * sx + tx), math.sin(math.radians(y * sy + ty)))
            if last:
                total += (here[0] - last[0]) * (here[1] + last[1]) / 2
            last = here
        out.append(total * RADIUS * RADIUS)
    return out


def land(geometry, arcs):
    if not geometry.get('arcs'):
        return 0
    shapes = geometry['arcs'] if geometry['type'] == 'MultiPolygon' else [geometry['arcs']]
    total = 0
    for shape in shapes:
        rings = [abs(sum(arcs[i] if i >= 0 else -arcs[~i] for i in ring)) for ring in shape]
        total += rings[0] - sum(rings[1:])
    return total


def held():
    """{name: {year it starts: change in land}} for every ruler, or state that ruled itself."""
    index = json.loads((MAPS / 'index.json').read_text(encoding='utf-8'))
    spans = []
    for chunk in index['chunks']:
        topology = json.loads((MAPS / chunk['file']).read_text(encoding='utf-8'))
        arcs = arc_areas(topology)
        for g in topology['objects']['land']['geometries']:
            p = g['properties']
            # One shape can stand in several files. Each file answers only for its own years.
            spans.append((p['n'], p['r'], max(p['a'], chunk['from']), min(p['b'], chunk['to']), land(g, arcs)))
    topology = json.loads((MAPS / 'since1946.json').read_text(encoding='utf-8'))
    arcs = arc_areas(topology)
    for g in topology['objects']['land']['geometries']:
        rows, size = index['units'][g['id']], land(g, arcs)
        # The map shows each 1 January.
        first = [int(r[0][:4]) + (r[0][5:] != '01-01') for r in rows] + [9999]
        spans += [(r[1], r[2], a, b - 1, size) for r, a, b in zip(rows, first, first[1:]) if b > a]
    return spans


def rounded(value):
    if value < 1:
        return 0
    step = 10 ** max(0, int(math.log10(value)) - 1)
    return int(round(value / step) * step)


def series(spans):
    """[[first year, square kilometers], ...], with a zero where the source stops."""
    change = collections.Counter()
    for a, b, size in spans:
        change[a] += size
        change[b + 1] -= size
    total, out = 0, []
    for year in sorted(change):
        total += change[year]
        now = rounded(total) if total > 1 else 0
        if not out or out[-1][1] != now:
            out.append([year, now])
    if out[-1][0] > 2100:
        out.pop()
    return out


def build():
    spans = held()
    table = json.loads((ROOT / 'data' / 'borders' / 'powers.json').read_text(encoding='utf-8'))
    groups = table['powers']
    names = {s[0] for s in spans} | {s[1] for s in spans}
    single = collections.defaultdict(list)
    for name, ruler, a, b, size in spans:
        single[ruler or name].append((a, b, size))
    powers = []
    for g in groups:
        missing = [n for n in g['names'] if n not in names]
        if missing:
            sys.exit(f'build_powers: {g["id"]}: not on any map: {", ".join(missing)}')
        mine = [(a, b, size) for name, ruler, a, b, size in spans if (ruler or name) in g['names'] or name in g['names']
                if b >= g.get('from', -9999) and a <= g.get('to', 9999)]
        powers.append({**g, 'land': series(mine)})
    return json.dumps({'powers': powers, 'cores': table['cores'], 'held': table['held'], 'names': {k: series(v) for k, v in sorted(single.items())}}, ensure_ascii=False, separators=(',', ':')) + '\n'


if __name__ == '__main__':
    text = build()
    if '--check' in sys.argv:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            sys.exit('assets/borders/powers.json is out of date: run python3 scripts/build_powers.py')
        print('Areas held by', len(json.loads(text)['names']), 'states and empires are up to date')
    else:
        OUT.write_text(text, encoding='utf-8')
        print(f'{OUT.name}: {len(text) // 1024} KB')
