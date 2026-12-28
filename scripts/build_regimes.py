#!/usr/bin/env python3
"""Build assets/borders/regimes.json: the political system of each self-governing state on the maps, from 1900.

    pip install pyreadr
    python3 scripts/build_regimes.py --vdem FILE

    FILE  data/vdem.RData from github.com/vdeminstitute/vdemdata

The ratings are V-Dem's "Regimes of the World" (v2x_regime): Lührmann, Tannenberg and Lindberg, Politics and Governance 6(1), 2018.
V-Dem publishes its data under CC BY-SA 4.0. The built file is an adaptation, so it is under CC BY-SA 4.0 too, and says so.

Up to 1945 the names come from data/borders/regimes-1900-1945.txt. From 1946 a state is rated by the country whose code
the border table uses. Where one name covers several present-day countries, MAIN says which of them carried the government.
"""
import argparse
import collections
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
MAPS = ROOT / 'assets' / 'borders'
TABLE = ROOT / 'data' / 'borders' / 'regimes-1900-1945.txt'
CREDIT = {
    'name': 'V-Dem Country-Year Dataset v16, Regimes of the World', 'url': 'https://doi.org/10.23696/vdemds26',
    'license': 'CC BY-SA 4.0', 'license_url': 'https://creativecommons.org/licenses/by-sa/4.0/', 'change': 'Matched to the names on these maps.'}
# Border units whose code differs from V-Dem's.
CODES = {'DEUE': 'DDR', 'VNMS': 'VDR', 'YEMS': 'YMD', 'KOS': 'XKX', 'SOL': 'SML', 'SDS': 'SSD'}
MAIN = {'Soviet Union': 'RUS', 'Yugoslavia': 'SRB', 'Czechoslovakia': 'CZE', 'United Arab Republic': 'EGY', 'Pakistan': 'PAK',
        'Ethiopia': 'ETH', 'Sudan': 'SDN', 'Malaysia': 'MYS', 'Indonesia': 'IDN', 'Serbia and Montenegro': 'SRB', 'South Africa': 'ZAF', 'Republic of China': 'CHN',
        'Somalia': 'SOM'}


def ratings(path):
    import pyreadr
    frame = next(iter(pyreadr.read_r(path).values()))[['country_text_id', 'year', 'v2x_regime']].dropna()
    out = collections.defaultdict(dict)
    for code, year, value in frame.itertuples(index=False):
        out[code][int(year)] = int(value)
    return out


def spans(values):
    out = []
    for year in sorted(values):
        if out and out[-1][1] == year - 1 and out[-1][2] == values[year]:
            out[-1][1] = year
        else:
            out.append([year, year, values[year]])
    return out


def main(args):
    rated = ratings(args.vdem)
    index = json.loads((MAPS / 'index.json').read_text(encoding='utf-8'))
    names = collections.defaultdict(dict)
    seen = {}
    for chunk in index['chunks']:
        if chunk['to'] < 1900:
            continue
        for g in json.loads((MAPS / chunk['file']).read_text(encoding='utf-8'))['objects']['land']['geometries']:
            p = g['properties']
            for year in range(max(1900, p['a']), min(1945, p['b']) + 1):
                seen.setdefault(p['n'], set()).add(year)
    for line in TABLE.read_text(encoding='utf-8').splitlines():
        if not line.strip() or line.startswith('#'):
            continue
        name, code = [x.strip() for x in line.split(' | ')]
        if name not in seen or code not in rated:
            sys.exit(f'build_regimes: "{line}" fits nothing')
        for year in seen[name]:
            if year in rated[code]:
                names[name][year] = rated[code][year]
    last = max(max(v) for v in rated.values())
    problems = set()
    for year in range(1946, last + 1):
        groups = collections.defaultdict(dict)
        for unit, rows in index['units'].items():
            row = [r for r in rows if r[0] <= f'{year}-01-01'][-1]
            code = CODES.get(unit, unit)
            if not row[2] and year in rated.get(code, {}):
                groups[row[1]][code] = rated[code][year]
        for name, found in groups.items():
            code = MAIN.get(name)
            if code in found:
                names[name][year] = found[code]
            elif len(found) == 1:
                names[name][year] = next(iter(found.values()))
            else:
                problems.add(f'{name}: {sorted(found)}')
    if problems:
        sys.exit('build_regimes: say in MAIN which country carried the government of ' + '; '.join(sorted(problems)))
    data = {'credit': CREDIT, 'first': 1900, 'last': last, 'names': {n: spans(v) for n, v in sorted(names.items())}}
    (MAPS / 'regimes.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(len(names), 'names rated,', (MAPS / 'regimes.json').stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--vdem', required=True)
    main(parser.parse_args())
