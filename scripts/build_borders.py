#!/usr/bin/env python3
"""Build assets/borders/: who controlled which land, year by year, from 500 BCE to today.

Run it again only when the sources or the tables in data/borders/ change:

    python3 scripts/build_borders.py --cliopatria FILE --natural-earth DIR --mapshaper FILE
    python3 scripts/build_borders.py --check --factbook DIR

    FILE  cliopatria.geojson, from github.com/Seshat-Global-History-Databank/cliopatria (CC BY 4.0)
    DIR   the geojson folder of github.com/nvkelso/natural-earth-vector (public domain)
    FILE  the mapshaper program (npm install mapshaper)
    DIR   github.com/factbook/factbook.json, a copy of the CIA World Factbook (public domain)

Up to 1945 the shapes are Cliopatria's, with the names corrected by data/borders/corrections-before-1946.txt.
From 1 January 1946 they are present-day shapes, named and grouped by data/borders/since-1946.txt.
docs/borders.md says why, and what the map leaves out.
"""
import argparse
import datetime
import glob
import json
import pathlib
import re
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
TABLES = ROOT / 'data' / 'borders'
OUT = ROOT / 'assets' / 'borders'
FIRST_YEAR = -500
SPLIT = 1946

# Parts of a present-day country that had a different ruler, as lists of its present provinces.
PARTS = {
    'SINAI': ['EG-SIN', 'EG-JS'],
    'WESTBANK': ['PS-WBK'],
    'GAZA': ['PS-GZZ'],
    'TIBET': ['CN-XZ'],
    'SIKKIM': ['IN-SK'],
    'GOA': ['IN-GA'],
    'WNG': ['ID-PA', 'ID-PB'],
    'OKINAWA': ['JP-47'],
    'BORNEO': ['MY-12', 'MY-13', 'MY-15'],
    'KASHMIR': ['IN-JK', 'IN-LA'],
    'AZADK': ['PK-JK', 'PK-GB'],
    'VNMS': ['VN-25', 'VN-26', 'VN-27', 'VN-28', 'VN-29', 'VN-30', 'VN-31', 'VN-32', 'VN-33', 'VN-34', 'VN-35', 'VN-36',
             'VN-37', 'VN-39', 'VN-40', 'VN-41', 'VN-43', 'VN-44', 'VN-45', 'VN-46', 'VN-47', 'VN-49', 'VN-50', 'VN-51',
             'VN-52', 'VN-55', 'VN-57', 'VN-58', 'VN-59', 'VN-72', 'VN-73', 'VN-CT', 'VN-DN', 'VN-SG'],
    'YEMS': ['YE-HD', 'YE-MR', 'YE-LA', 'YE-AD', 'YE-AB', 'YE-SH', 'YE-DA'],
    'ABKHAZIA': ['GE-AB'],
    'CRIMEA': ['UA-43', 'UA-40'],
    'DEUE': ['DE-BB', 'DE-MV', 'DE-SN', 'DE-ST', 'DE-TH'],
    'BERLIN': ['DE-BE'],
    'SAAR': ['DE-SL'],
    'NFLD': ['CA-NL'],
    'SAH': ['EH-X01~', 'MA-15', 'MA-16'],
}
# Parts that are not provinces: Natural Earth's disputed area, and the country it is cut from.
CUTS = {'GOLAN': ('B16', 'ISR'), 'SOSSETIA': ('B37', 'GEO')}
# Leased or reserved ground that Natural Earth draws apart from the country it stands in.
JOINED = {'ESB': 'CYP', 'WSB': 'CYP', 'CNM': 'CYP', 'USG': 'CUB', 'KAB': 'KAZ', 'ALD': 'FIN'}
SKIP = {'ATA', 'CLP', 'CSI', 'PGA', 'UMI', 'ATC', 'HMD', 'ATF', 'IOT', 'SGS'}

CREDIT = {
    'before': {
        'name': 'Cliopatria, Seshat Global History Databank', 'license': 'CC BY 4.0',
        'url': 'https://doi.org/10.1038/s41597-025-04516-9', 'license_url': 'https://creativecommons.org/licenses/by/4.0/',
        'change': 'Simplified, and some names corrected.'},
    'since': {
        'name': 'Natural Earth shapes, dated from the CIA World Factbook', 'license': 'Public domain',
        'url': 'https://www.naturalearthdata.com/', 'change': 'Grouped by year for this Atlas.'},
}


def fail(text):
    sys.exit('build_borders: ' + text)


def read_since():
    """since-1946.txt as {unit: [[date, name, ruler, status, note], ...]}."""
    units = {}
    for line in (TABLES / 'since-1946.txt').read_text(encoding='utf-8').splitlines():
        line = line.split('#')[0].strip()
        if not line:
            continue
        unit, *spans = [part.strip() for part in line.split(' | ')]
        if unit in units:
            fail(unit + ' is listed twice')
        rows = []
        for span in spans:
            match = re.fullmatch(r'(\d{4})(-\d\d-\d\d)? ([^<!@]+?)(?: <([^>]+)>)?(?: !(occ|dis))?(?: @([\w-]+))?', span)
            if not match:
                fail(f'cannot read "{span}" for {unit}')
            year, day, name, ruler, status, note = match.groups()
            date = year + (day or '-01-01')
            datetime.date.fromisoformat(date)
            if rows and date <= rows[-1][0]:
                fail(f'{unit}: {date} is out of order')
            rows.append([date, name, ruler or '', status or '', note or ''])
        if rows[0][0] != '1946-01-01':
            fail(unit + ' does not start in 1946')
        units[unit] = rows
    return units


def read_corrections():
    rows = []
    for line in (TABLES / 'corrections-before-1946.txt').read_text(encoding='utf-8').splitlines():
        if not line.strip() or line.startswith('#'):
            continue
        old, years, where, new, why = [part.strip() for part in line.split(' | ')]
        name, ruler, status = re.fullmatch(r'([^<!]+?)(?: <([^>]+)>)?(?: !(occ))?', new).groups()
        first, last = map(int, years.split('-'))
        box = None if where in ('*', '=keep') else [float(x) for x in where.split(',')]
        rows.append({'old': old, 'first': first, 'last': last, 'keep': where == '=keep', 'box': box, 'name': name,
                     'ruler': ruler or '', 'status': status or '', 'used': 0, 'line': line})
    return rows


def pieces(geometry):
    return geometry['coordinates'] if geometry['type'] == 'MultiPolygon' else [geometry['coordinates']]


def inside(piece, box):
    xs, ys = [p[0] for p in piece[0]], [p[1] for p in piece[0]]
    x, y = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    return box[0] <= x <= box[2] and box[1] <= y <= box[3]


def rounded(value):
    return [rounded(v) for v in value] if isinstance(value[0], list) else [round(value[0], 4), round(value[1], 4)]


def corrected(features, rules):
    """Cliopatria's states up to 1945 as rows of name, ruler, first year, last year, status and pieces of land."""
    rows = []
    for feature in features:
        p = feature['properties']
        if p['Type'] != 'POLITY' or p['Name'].startswith('(') or p['FromYear'] >= SPLIT or p['ToYear'] < FIRST_YEAR:
            continue
        rows.append([p['Name'], p['MemberOf'].split(';')[0].strip('()'), p['FromYear'], min(SPLIT - 1, p['ToYear']), '',
                     pieces(feature['geometry'])])
    for rule in (r for r in rules if r['keep']):
        before = max((r for r in rows if r[0] == rule['old'] and r[3] < rule['first']), key=lambda r: r[3])
        rows.append([rule['name'], rule['ruler'], rule['first'], rule['last'], rule['status'], before[5]])
        rule['used'] += 1
    rename = [r for r in rules if not r['keep']]
    done = []
    while rows:
        name, ruler, first, last, status, land = rows.pop()
        rule = next((r for r in rename if r['old'] == name and r['first'] <= last and r['last'] >= first and
                     (r['box'] is None or any(inside(piece, r['box']) for piece in land))), None)
        if not rule:
            done.append([name, ruler, first, last, status, land])
            continue
        # A state drawn once for many years is cut where the rule starts and stops.
        if first < rule['first']:
            rows.append([name, ruler, first, rule['first'] - 1, status, land])
            first = rule['first']
        if last > rule['last']:
            rows.append([name, ruler, rule['last'] + 1, last, status, land])
            last = rule['last']
        rule['used'] += 1
        match = [piece for piece in land if rule['box'] is None or inside(piece, rule['box'])]
        rest = [piece for piece in land if piece not in match]
        done.append([rule['name'], rule['ruler'], first, last, rule['status'], match])
        if rest:
            rows.append([name, ruler, first, last, status, rest])
    for rule in rules:
        if not rule['used']:
            fail('this correction fits nothing: ' + rule['line'])
    return done


def chunk_starts():
    return [*range(FIRST_YEAR, 1500, 100), *range(1500, 1800, 50), *range(1800, 1925, 25), 1925, SPLIT]


def run(mapshaper, *args):
    subprocess.run(['node', mapshaper, *map(str, args)], check=True, stderr=subprocess.DEVNULL)


def build_before(args, work):
    features = json.loads(pathlib.Path(args.cliopatria).read_text(encoding='utf-8'))['features']
    rows = corrected(features, read_corrections())
    files, starts = [], chunk_starts()
    for start, end in zip(starts, starts[1:]):
        now = [r for r in rows if r[2] < end and r[3] >= start]
        source = work / f'{start}.json'
        source.write_text(json.dumps({'type': 'FeatureCollection', 'features': [{
            'type': 'Feature',
            'properties': {'n': r[0], 'r': '' if r[1] == r[0] else r[1], 'a': r[2], 'b': r[3], 's': r[4]},
            'geometry': {'type': 'MultiPolygon', 'coordinates': rounded(r[5])}} for r in now]}), encoding='utf-8')
        name = f'{"bce" if start < 0 else "ce"}{abs(start)}.json'
        run(args.mapshaper, source, '-rename-layers', 'land', '-simplify', 'weighted', '50%', 'keep-shapes',
            '-o', OUT / name, 'format=topojson', 'quantization=20000')
        # A year on which something changes, for the previous and next buttons.
        files.append({'from': start, 'to': end - 1, 'file': name,
                      'changes': sorted({r[2] for r in now if start <= r[2] < end})})
    return files


def build_since(args, work, units):
    source = pathlib.Path(args.natural_earth)
    provinces = json.loads((source / 'ne_10m_admin_1_states_provinces.geojson').read_text(encoding='utf-8'))['features']
    disputed = json.loads((source / 'ne_10m_admin_0_disputed_areas.geojson').read_text(encoding='utf-8'))['features']
    countries = json.loads((source / 'ne_50m_admin_0_countries.geojson').read_text(encoding='utf-8'))['features']
    part = {code: unit for unit, codes in PARTS.items() for code in codes}
    found, land = set(), []
    for feature in provinces:
        p = feature['properties']
        code = p['iso_3166_2']
        unit = part.get(code) or JOINED.get(p['adm0_a3'], p['adm0_a3'])
        if unit in SKIP or not feature['geometry']:
            continue
        found.add(code)
        land.append({'type': 'Feature', 'properties': {'u': unit}, 'geometry': feature['geometry']})
    if set(part) - found:
        fail('provinces not found: ' + ', '.join(sorted(set(part) - found)))
    write = lambda name, fs: (work / name).write_text(json.dumps({'type': 'FeatureCollection', 'features': fs}), encoding='utf-8')
    write('units.json', land)
    run(args.mapshaper, work / 'units.json', '-snap', '-dissolve', 'u', '-o', work / 'joined.json', 'format=geojson')
    joined = json.loads((work / 'joined.json').read_text(encoding='utf-8'))['features']
    for unit, (code, host) in CUTS.items():
        cut = [f for f in disputed if f['properties']['BRK_A3'] == code]
        write('host.json', [f for f in joined if f['properties']['u'] == host])
        write('cut.json', cut)
        run(args.mapshaper, work / 'host.json', '-erase', work / 'cut.json', '-o', work / 'left.json', 'format=geojson')
        joined = [f for f in joined if f['properties']['u'] != host]
        joined += json.loads((work / 'left.json').read_text(encoding='utf-8'))['features']
        joined += [{'type': 'Feature', 'properties': {'u': unit}, 'geometry': f['geometry']} for f in cut]
    write('land.json', joined)
    run(args.mapshaper, work / 'land.json', '-rename-layers', 'land', '-snap', '-simplify', 'weighted', '9%', 'keep-shapes',
        '-o', OUT / 'since1946.json', 'format=topojson', 'quantization=40000', 'id-field=u')
    names = {f['properties']['ADM0_A3']: f['properties'] for f in countries}
    used = {f['properties']['u'] for f in joined}
    if set(units) - used:
        fail('no shape for: ' + ', '.join(sorted(set(units) - used)))
    for unit in used - set(units):
        p = names.get(unit)
        if not p:
            fail('no name for ' + unit)
        ruler = p['SOVEREIGNT'] if p['SOVEREIGNT'] != p['ADMIN'] else ''
        units[unit] = [['1946-01-01', p['NAME_LONG'], ruler, '', '']]
    return units


def build_areas(args, work):
    """The provinces and states that data/map-places.json names, for outlining a record's area."""
    records = json.loads((ROOT / 'data' / 'map-places.json').read_text(encoding='utf-8'))['records']
    codes = {a for r in records.values() for a in r.get('areas', []) if re.fullmatch(r'[A-Z]{2}-\w+', a)}
    source = pathlib.Path(args.natural_earth) / 'ne_10m_admin_1_states_provinces.geojson'
    land = [{'type': 'Feature', 'properties': {'u': f['properties']['iso_3166_2']}, 'geometry': f['geometry']}
            for f in json.loads(source.read_text(encoding='utf-8'))['features'] if f['properties']['iso_3166_2'] in codes]
    missing = codes - {f['properties']['u'] for f in land}
    if missing:
        fail('map-places.json names provinces without a shape: ' + ', '.join(sorted(missing)))
    (work / 'areas.json').write_text(json.dumps({'type': 'FeatureCollection', 'features': land}), encoding='utf-8')
    run(args.mapshaper, work / 'areas.json', '-dissolve', 'u', '-rename-layers', 'land', '-simplify', 'weighted', '9%', 'keep-shapes',
        '-o', OUT / 'areas.json', 'format=topojson', 'quantization=20000', 'id-field=u')


def build(args):
    units = read_since()
    notes = json.loads((TABLES / 'notes.json').read_text(encoding='utf-8'))
    cautions = json.loads((TABLES / 'cautions.json').read_text(encoding='utf-8'))
    wanted = {row[4] for rows in units.values() for row in rows if row[4]}
    if wanted != set(notes):
        fail('notes.json and the table differ: ' + ', '.join(sorted(wanted ^ set(notes))))
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as folder:
        work = pathlib.Path(folder)
        before = build_before(args, work)
        units = build_since(args, work, units)
        build_areas(args, work)
    index = {'first': FIRST_YEAR, 'split': SPLIT, 'credit': CREDIT, 'cautions': cautions, 'chunks': before, 'units': dict(sorted(units.items())), 'notes': notes}
    (OUT / 'index.json').write_text(json.dumps(index, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    for path in sorted(OUT.glob('*.json')):
        print(f'{path.name:16} {path.stat().st_size // 1024} KB')


MONTHS = {m: i for i, m in enumerate('January February March April May June July August September October November December'.split(), 1)}


# Dates that rightly differ from the Factbook's, and why.
EXPECTED = {
    'ERI': 'joined to Ethiopia first', 'SDS': 'part of Sudan first', 'SGP': 'part of Malaysia first',
    'IRQ': 'end of the occupation', 'JPN': 'end of the occupation', 'AUT': 'end of the occupation',
    'KOR': 'a government was set up three years after liberation', 'PRK': 'a government was set up three years after liberation',
    'VNM': 'the Geneva agreement; the Factbook gives the declaration of 1945',
    'LVA': 'full independence in August 1991; the Factbook gives the Soviet recognition',
}


def check(args):
    """Compare each first day of independence in the table with the World Factbook's independence dates."""
    codes = json.loads((TABLES / 'factbook-codes.json').read_text(encoding='utf-8'))
    wrong, compared = [], 0
    for unit, rows in read_since().items():
        free = next((row[0] for before, row in zip(rows, rows[1:]) if before[2] and not row[2] and not row[3]), None)
        if unit not in codes or not free:
            continue
        found = glob.glob(str(pathlib.Path(args.factbook) / '*' / (codes[unit] + '.json')))
        text = json.loads(pathlib.Path(found[0]).read_text(encoding='utf-8'))['Government']['Independence']['text']
        dates = {f'{y}-{MONTHS[m]:02}-{int(d):02}' for d, m, y in re.findall(r'(\d{1,2}) (\w+) (\d{4})', text) if m in MONTHS}
        compared += 1
        if free not in dates and unit not in EXPECTED:
            wrong.append(f'{unit}: table {free}, Factbook {sorted(dates)}')
    print(f'{compared} dates compared, {len(EXPECTED)} differ for a known reason, {len(wrong)} are wrong')
    print('\n'.join(wrong))
    return bool(wrong)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--cliopatria')
    parser.add_argument('--natural-earth')
    parser.add_argument('--mapshaper')
    parser.add_argument('--factbook')
    parser.add_argument('--check', action='store_true')
    options = parser.parse_args()
    if options.check:
        sys.exit(check(options))
    build(options)
