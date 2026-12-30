#!/usr/bin/env python3
"""Write data/atlas/research.json: what the Atlas's research filters need beyond the light list of records.

    python3 scripts/build_atlas_research.py           writes the file
    python3 scripts/build_atlas_research.py --check   says whether it is up to date

Nothing is written by hand here and nothing is inferred from the wording of a record. Every value comes from a file the
archive already keeps: themes (collections.json, matched as the Evidence Vault does), outcomes (vault-tags.json, each quoted
from its record), people, institutions and investigations (web.json, where every link carries its evidence, and people.json),
statements by those responsible (events.json), documents (documents.json) and photographs (media.json).
The Atlas asks for the file when the research panel first opens. docs/atlas-research.md explains the filters.
"""
import collections
import json
import pathlib
import re
import sys
import unicodedata

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'data' / 'atlas' / 'research.json'

# The web's "government" and "movement" are drawn for its colors. A reader who filters by government means a state,
# so what is neither a state nor an empire is sorted here, by the name the records use.
STATES = {'East Germany', 'Great Britain', 'United Kingdom', "People's Republic of China", 'Empire of Japan', 'Biafra', 'Government of Eritrea'}
INSTITUTIONS = {'United Nations', 'Blackwater USA'}
GROUPS = {'Israeli settlers', 'Islamic State (ISIS)', 'Lebanese Phalange militia', 'Armed militias in Benghazi', 'Orphanage operators and child recruiters', 'Vandals', 'Visigoths',
          'Courts of many states, cities and churches', 'Relatives, neighbors and self-described healers', 'Crimean Tatars'}
NOBODY = {'No state party', 'Disputed', 'Various'}
# The web files memorials and agreements beside inquiries. Only bodies that inquired, tried or reported count as an investigation here.
INQUIRY = re.compile(r'commission|inquiry|tribunal|\btrials?\b|court|committee|investigation|\breport\b|\bcase\b|chambers|conadep', re.I)
NOT_INQUIRY = {'Hiroshima keeps the Atomic Bomb Dome', 'UN Human Rights Commission'}


def load(name):
    return json.loads((ROOT / 'data' / name).read_text(encoding='utf-8'))


def plain(s):   # normalize() in assets/js/research-ui.js
    s = unicodedata.normalize('NFD', s.lower())
    return ''.join(c for c in s if not unicodedata.combining(c))


def text():
    good = load('good.json')
    good = good if isinstance(good, list) else good['events']
    seen, records = set(), []
    for e in load('events.json') + load('expansion.json') + good:
        if e['id'] not in seen:
            seen.add(e['id'])
            records.append(e)
    theory = {e['id'] for e in records if e.get('evidence_strength') in ('unproven', 'disproven')}
    web, themes = load('web.json'), load('collections.json')
    nodes = {n['id']: n for n in web['nodes']}
    outcomes, media = load('vault-tags.json')['justice'], load('media.json')['events']
    documents = collections.defaultdict(list)
    for d in load('documents.json')['documents']:
        if d.get('record'): documents[d['record']].append(d['id'])
    people, rows = {}, collections.defaultdict(lambda: collections.defaultdict(set))

    def keys(e):
        types = [e['type']['primary']] + (e['type'].get('secondary') or [])
        name = plain(e['id'] + ' ' + e['title'])
        for c in themes:
            if c['id'] == 'claims': hit = e['id'] in theory
            elif e['id'] in theory or e['id'] in (c.get('except') or []): hit = False
            elif e['id'] in (c.get('records') or []): hit = True   # chosen one by one
            else: hit = any(t in types for t in c.get('types') or []) or any(plain(k) in name for k in c.get('keywords') or [])
            if hit: yield c['id']

    for e in records:
        row = rows[e['id']]
        row['theme'].update(keys(e))
        row['outcome'].update(x['how'] for x in outcomes.get(e['id'], []))
        if (e.get('sections') or {}).get('what_those_responsible_said'): row['has'].add('said')
        if media.get(e['id']): row['has'].add('photo')
        if documents.get(e['id']): row['has'].add('doc')
        if e.get('claim_ratings'): row['has'].add('rated')

    story_of = {}
    for p in load('people.json')['people']:
        for i in [p.get('event')] + list(p.get('events') or []):
            if i in seen:
                rows[i]['who'].add(p['id']); people[p['id']] = p['name']; rows[i]['has'].add('story')
        story_of[plain(p['name'])] = p['id']
    institutions, inquiries = {}, {}
    for l in web['links']:
        for a, b in ((l['a'], l['b']), (l['b'], l['a'])):
            n = nodes[b]
            if a not in seen: continue
            if n['kind'] == 'person':   # one person, one choice, whether the name comes from the web or from a personal story
                key = story_of.get(plain(n['name']), b)
                rows[a]['who'].add(key); people[key] = n['name']
            elif n['kind'] in ('organization', 'corporation', 'military'):
                rows[a]['body'].add(b); institutions[b] = n['name']
            elif n['kind'] == 'investigation' and INQUIRY.search(n['name']) and n['name'] not in NOT_INQUIRY:
                rows[a]['inquiry'].add(b); inquiries[b] = n['name']

    parties, unknown = {}, []
    kinds = {n['name']: n['kind'] for n in web['nodes']}
    for e in records:
        for r in e.get('responsible') or []:
            p = r.get('party')
            if not p: continue
            kind = kinds.get(p)
            if p in NOBODY: parties[p] = 'none'
            elif p in STATES: parties[p] = 'state'
            elif p in INSTITUTIONS or kind in ('organization', 'corporation', 'military'): parties[p] = 'body'
            elif p in GROUPS or kind == 'movement': parties[p] = 'group'
            elif kind == 'government': parties[p] = 'state'
            else:
                parties[p] = 'group'; unknown.append(p)
    out = {'_note': 'Generated by scripts/build_atlas_research.py. Do not edit by hand.',
           'themes': [[c['id'], c['title'], c['title_es']] for c in themes],
           'names': {'who': dict(sorted(people.items())), 'body': dict(sorted(institutions.items())), 'inquiry': dict(sorted(inquiries.items()))},
           'parties': dict(sorted(parties.items())),
           'records': {i: {k: sorted(v) for k, v in sorted(row.items()) if v} for i, row in sorted(rows.items()) if i in seen}}
    return json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n', unknown


def main():
    new, unknown = text()
    if '--check' in sys.argv:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != new: sys.exit('data/atlas/research.json is out of date. Run: python3 scripts/build_atlas_research.py')
        print('data/atlas/research.json is up to date')
        return
    OUT.write_text(new, encoding='utf-8')
    print(f'Wrote data/atlas/research.json: {OUT.stat().st_size // 1024} KB')
    unsorted = set(unknown) - GROUPS
    if unsorted: print('Not in the web, listed as groups:', '; '.join(sorted(unsorted)))


if __name__ == '__main__': main()
