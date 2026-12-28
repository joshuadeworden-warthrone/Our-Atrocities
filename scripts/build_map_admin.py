#!/usr/bin/env python3
"""Build data/map-admin.json: the present-day state or province each mapped record outside the United States stands in.

The Atlas uses it only to group markers, so that a group close up stays inside one province. It says nothing about who
governed the place at the time. Records whose marker stands for a region or a whole country are left out, and so are
provinces the size of a city district, which would split one town into many groups.

    python3 scripts/build_map_admin.py FILE

    FILE  ne_10m_admin_1_states_provinces.geojson, from github.com/nvkelso/natural-earth-vector (public domain)

Run it after adding records. A record that is missing here is grouped by its country, so nothing breaks in between.
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent


def area(ring):   # in square degrees
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:]))) / 2


def in_ring(ring, x, y):
    inside, j = False, len(ring) - 1
    for i in range(len(ring)):
        (x1, y1), (x2, y2) = ring[i][:2], ring[j][:2]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: inside = not inside
        j = i
    return inside


def main():
    features = []
    for f in json.loads(pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'))['features']:
        g = f['geometry']
        if not g: continue
        for poly in [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']:
            xs, ys = [p[0] for p in poly[0]], [p[1] for p in poly[0]]
            if area(poly[0]) < .5: continue
            features.append((min(xs), min(ys), max(xs), max(ys), poly, f['properties']))
    out = {}
    for name in ('events', 'expansion', 'good'):
        for e in json.loads((ROOT / 'data' / f'{name}.json').read_text(encoding='utf-8')):
            at = e['location']
            # A marker that stands for a wider place, or is only near its place, must not be filed under a province.
            if at.get('precision') not in ('exact', 'city') or ';' in at.get('country', ''): continue
            if at.get('country') == 'United States': continue   # the page finds these itself
            x, y = at['lng'], at['lat']
            for x1, y1, x2, y2, poly, p in features:
                if x1 <= x <= x2 and y1 <= y <= y2 and in_ring(poly[0], x, y) and not any(in_ring(h, x, y) for h in poly[1:]):
                    title = p.get('name_en') or p.get('name')
                    if title: out[e['id']] = title
                    break
    note = 'Present-day states and provinces, for grouping markers only. Built by scripts/build_map_admin.py from Natural Earth (public domain).'
    text = json.dumps({'_note': note, 'records': dict(sorted(out.items()))}, ensure_ascii=False, indent=1)
    (ROOT / 'data' / 'map-admin.json').write_text(text + '\n', encoding='utf-8')
    print(f'{len(out)} records placed in a state or province')


if __name__ == '__main__':
    main()
