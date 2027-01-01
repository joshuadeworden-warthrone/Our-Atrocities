"""Sort the records by country: what its own government did at home, what it did in other countries, what other states did inside it,
what groups and companies did there, and who pushed back or repaired something. scripts/build_history.py draws the pages from this.

Records in the Claims archive (they have a "record" block) and theories rated unproven or disproven are left out, because a page about
what a country did must not count a claim as something that happened.
"""
import re

LANES = ("home", "abroad", "outside", "groups", "stood")
# Earlier states and rulers, under the country that exists today. Each country page names the ones it counts.
STATES = {
    "Great Britain": "United Kingdom", "England": "United Kingdom", "English Commonwealth (Parliament)": "United Kingdom", "Kingdom of England (Normans)": "United Kingdom", "Richard I of England": "United Kingdom",
    "Soviet Union": "Russia", "Soviet Russia": "Russia", "Russian Empire": "Russia",
    "Nazi Germany": "Germany", "German Empire": "Germany", "East Germany": "Germany",
    "Ottoman Empire": "Turkey", "French First Republic": "France", "Empire of Japan": "Japan", "Japan under Toyotomi Hideyoshi": "Japan",
    "Qing dynasty": "China", "Tang dynasty": "China", "Han dynasty": "China", "People's Republic of China": "China", "Cao Wei, Shu Han and Eastern Wu": "China", "Ran Wei (Ran Min)": "China", "Great Western Kingdom (Zhang Xianzhong)": "China",
    "Democratic Kampuchea (Khmer Rouge)": "Cambodia", "Serbia (Federal Republic of Yugoslavia)": "Serbia", "South Vietnam": "Vietnam", "North Vietnam": "Vietnam",
    "Mongol Empire": "Mongolia", "Congo Free State": "Belgium", "Ethiopian Empire": "Ethiopia", "Kingdom of Dahomey": "Benin", "First Philippine Republic": "Philippines", "Confederate States": "United States",
    "Mughal Empire": "India", "Maratha Kingdom": "India", "Afsharid Persia": "Iran", "Polish People's Republic": "Poland", "Empire of Haiti (newly independent)": "Haiti",
    "Roman Republic": "Italy", "Roman Empire": "Italy", "Aztec (Mexica) Empire": "Mexico", "Timurid Empire": "Uzbekistan",
}
SEVERAL = {"Governments of Tunisia, Egypt, Libya, Yemen, Syria and Bahrain": ["Tunisia", "Egypt", "Libya", "Yemen", "Syria", "Bahrain"], "Dutch Cape Colony, then British Cape Colony": ["Netherlands", "United Kingdom"]}
# States and empires that no country today is counted for.
OLD_POWERS = {"Hunnic Empire", "Visigoths", "Vandals", "Holy Roman Empire", "Byzantine Empire", "Abbasid Caliphate", "Frankish kingdom", "Kingdom of Pontus", "First Crusade armies", "European slave-trading powers", "United Nations", "Republika Srpska"}
GROUPS = {"No state party", "Disputed", "Various", "Hamas", "Hezbollah", "Taliban", "Islamic State", "Islamic State (ISIS)", "al-Qaeda", "Houthis (Ansar Allah)", "Rapid Support Forces (Sudan)", "National Liberation Front", "Iraqi insurgent and militia groups",
          "Syrian armed opposition groups", "Tigray People's Liberation Front", "Blackwater USA", "Wampanoag-led alliance", "M23 / AFC rebels", "Haitian armed gangs", "Irgun (Irgun Zvai Le'umi)", "Irgun and Lehi", "Israeli settlers", "FMLN", "Biafra", "LTTE (Tamil Tigers)",
          "Lebanese Phalange militia", "Jewish diaspora rebels", "An Lushan and Shi Siming's Yan state", "Huang Chao's rebel army", "Zanj rebels", "Catholic Church and northern French crusaders", "Crusader bands and local mobs", "Town councils and mobs", "Constantinople crowds",
          "Vendéan royalist and Catholic rebels", "Zaporozhian Cossacks and allied rebels", "Crimean Tatars", "Armed militias in Benghazi", "Orphanage operators and child recruiters", "Courts of many states, cities and churches", "Relatives, neighbors and self-described healers", "Children’s Aid Society of New York", "New York Foundling Hospital and other charities",
          "Mobs in Delhi and other cities", "Militants seeking a separate Sikh state (Khalistan)", "Armed separatist groups"}
PLACES = {"Türkiye": "Turkey", "Soviet Union": "Russia", "East Germany": "Germany"}
NOT_COUNTRIES = {"Various", "International", "worldwide", "International waters", "Arctic Ocean", "Central Asia", "Antarctica (Antarctic Treaty area)"}
# A record can name several states and several places. This says where a state acted, when it was not in every place the record names.
ELSEWHERE = "elsewhere"
ACTED = {
    "world-war-i": {"Turkey": [ELSEWHERE]},
    "world-war-ii": {s: [ELSEWHERE] for s in ("Germany", "Japan", "Russia", "United States")},
    "wwii-area-bombing": {"United States": ["Japan", "Germany"], "United Kingdom": ["Germany"], "Germany": ["United Kingdom"]},
    "vietnam-war": {"Vietnam": ["Vietnam"]},
    "nayirah-testimony": {"Kuwait": ["United States"], "United States": ["United States"]},
    "colonization-of-the-americas": {s: [ELSEWHERE] for s in ("Portugal", "United Kingdom", "France", "United States")},
    "womens-suffrage-campaigns": {"United States": ["United States"]},
    "crusader-massacres-jerusalem-acre": {"United Kingdom": ["Israel"]},
}
HARM_TYPES = {"massacre", "repression", "torture-detention", "war-crime", "genocide", "forced-removal"}

def year(ev):
    m = re.match(r"-?\d+", str(ev["date"]["start"]))
    return int(m.group(0)) if m else 0

def places(ev):
    names = [PLACES.get(c.strip(), c.strip()) for c in ev["location"]["country"].split(";")]
    return [n for n in dict.fromkeys(names) if n and n not in NOT_COUNTRIES]

def parties(ev):
    """The countries responsible, any older powers, and any groups or companies, as (countries, powers, groups, earlier names)."""
    states, powers, groups, earlier = [], [], [], []
    for r in ev.get("responsible") or []:
        p = r["party"]
        if p in GROUPS: groups.append(p)
        elif p in OLD_POWERS: powers.append(p)
        else:
            for s in SEVERAL.get(p) or [STATES.get(p, p)]:
                if s not in states: states.append(s)
                if p in STATES: earlier.append((s, p))
    return states, powers, groups, earlier

def acted(ev, state):
    """Where a state did what the record describes."""
    if any(state in SEVERAL.get(r["party"], []) for r in ev["responsible"]) and state in places(ev): return [state]  # several governments, each inside its own borders
    return ACTED.get(ev["id"], {}).get(state) or places(ev) or [ELSEWHERE]

def counted(ev):
    return not ev.get("record") and ev.get("evidence_strength") not in ("unproven", "disproven")

def sort_records(events, acts):
    """{country: {"home": [...], "abroad": [...], "outside": [...], "groups": [...], "stood": [...], "earlier": {...}}} in date order."""
    out = {}
    def add(country, lane, ev):
        c = out.setdefault(country, {**{k: [] for k in LANES}, "earlier": set()})
        if ev not in c[lane]: c[lane].append(ev)
    known = {p for ev in events + acts for p in places(ev)}
    for ev in events:
        if not counted(ev): continue
        here, (states, powers, groups, earlier) = places(ev), parties(ev)
        for s in states:
            if s not in known and s not in ALSO: raise SystemExit(f"scripts/country_records.py: {ev['id']} names \"{s}\". Add it to STATES, OLD_POWERS or GROUPS.")
        protest = ev["type"]["primary"] == "protest-resistance"
        if protest:
            for c in here: add(c, "stood", ev)
            if not HARM_TYPES & set(ev["type"].get("secondary") or []): continue
        for c in here:
            if c in states and c in acted(ev, c): add(c, "home", ev)
            if powers or any(s != c and c in acted(ev, s) for s in states): add(c, "outside", ev)
            elif not states: add(c, "groups", ev)
        for s in states:
            if set(acted(ev, s)) - {s}: add(s, "abroad", ev)
        for s, name in earlier: out[s]["earlier"].add(name)
    for ev in acts:
        states = parties(ev)[0]
        for c in dict.fromkeys(places(ev) + [s for s in states if s in known]): add(c, "stood", ev)
    for c in out.values():
        for k in LANES: c[k].sort(key=lambda ev: (year(ev), str(ev["date"]["start"]), ev["id"]))
    return out

ALSO = {"Spain", "Portugal", "United Arab Emirates", "Belgium", "Mongolia", "Eritrea"}  # responsible elsewhere, with no record placed in them

def harms(c):
    seen = {}
    for k in LANES[:4]:
        for ev in c[k]: seen[ev["id"]] = ev
    return list(seen.values())

def crossings(name, c):
    """Which countries' histories cross this one: {other: {"by": records of what this country did there, "from": what that country did here}}."""
    out = {}
    def add(other, side, ev):
        if other != name and ev not in out.setdefault(other, {"by": [], "from": []})[side]: out[other][side].append(ev)
    for ev in c["abroad"]:
        for p in acted(ev, name): add(p, "by", ev) if p != ELSEWHERE else None
    for ev in c["outside"]:
        for s in parties(ev)[0]:
            if name in acted(ev, s): add(s, "from", ev)
    return dict(sorted(((k, v) for k, v in out.items() if v["by"] or v["from"]), key=lambda kv: (-len(kv[1]["by"]) - len(kv[1]["from"]), kv[0])))
