"""Generate a plain HTML page per event (events/<id>.html) plus events/index.html.

These pages let search engines and readers without JavaScript see every event.
Run from the repository root:  python3 scripts/build_pages.py
"""
import html, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "events"
TIERS = {1: "Primary record", 2: "Investigation or scholarship", 3: "Reference"}
TYPE_LABELS = {
    "genocide": "Genocide", "massacre": "Massacre", "war-crime": "War crime",
    "torture-detention": "Torture and detention abuse", "forced-removal": "Forced removal and internment",
    "enslavement-forced-labor": "Enslavement and forced labor", "repression": "Repression",
    "covert-intervention": "Covert intervention", "protest-resistance": "Protest and resistance",
    "covert-program": "Covert program", "human-experimentation": "Human experimentation",
    "conquest-occupation": "Conquest and occupation", "rights-law": "Rights and laws",
    "welfare-opportunity": "Welfare and opportunity", "humanitarian-aid": "Humanitarian aid",
    "environment-health": "Environment and health", "redress-apology": "Redress and apology",
    "justice-accountability": "Justice and accountability",
}
e_ = lambda s: html.escape(str(s if s is not None else ""))

def page(title, desc, body, canonical):
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e_(title)} | Our Atrocities</title><meta name="description" content="{e_(desc)}">
<link rel="canonical" href="{e_(canonical)}">
<style>body{{max-width:760px;margin:40px auto;padding:0 18px;font:17px/1.6 system-ui,sans-serif;background:#05070d;color:#e8ebf2}}a{{color:#e0a458}}h2{{font-size:15px;text-transform:uppercase;letter-spacing:.06em;color:#e0a458;margin-top:28px}}blockquote{{border-left:3px solid #e0a458;margin:12px 0;padding:6px 12px;background:#121a2b}}.meta,.note{{color:#9aa3b5;font-size:15px}}.banner{{background:#3a2a10;border:1px solid #7a5a20;padding:8px 12px;border-radius:8px}}</style>
</head><body>
<p><a href="../index.html">&larr; Back to the map</a></p>
{body}
</body></html>
"""

def killed(ev):
    k = (ev.get("scale") or {}).get("killed")
    if not k: return "Not estimated"
    lo, hi = k.get("low"), k.get("high")
    if lo is None and hi is None: return "Not estimated"
    if hi is None: return f"At least {lo:,}"
    if lo is None: return f"Up to {hi:,}"
    return f"{lo:,}" if lo == hi else f"{lo:,} to {hi:,}"

def ref(ev, sid):
    ids = [s["id"] for s in ev.get("sources", [])]
    return f' <a href="#{e_(sid)}">[{ids.index(sid) + 1}]</a>' if sid in ids else ""

def event_page(ev):
    s = ev.get("sections", {})
    types = [ev["type"]["primary"]] + ev["type"].get("secondary", [])
    b = [f"<h1>{e_(ev['title'])}</h1>",
         f"<p class='meta'>{e_(ev['date']['display'])} · {e_(ev['location']['name'])}<br>"
         f"Responsible: {e_('; '.join(r['party'] + (' (' + r['unit'] + ')' if r.get('unit') else '') for r in ev.get('responsible', [])))}<br>"
         f"Type: {e_(', '.join(TYPE_LABELS.get(t, t) for t in types))} · Evidence: {e_(ev.get('evidence_strength'))} · Killed: {e_(killed(ev))}</p>"]
    if ev.get("status") != "published":
        b.append("<p class='banner'>Draft under review. Facts and quotes are still being checked against the sources below.</p>")
    for key, title in [("what_happened", "What happened"), ("who_was_affected", "Who was affected"), ("what_the_records_show", "What the records show")]:
        if s.get(key): b.append(f"<h2>{title}</h2><p>{e_(s[key])}</p>")
    said = [q for q in s.get("what_those_responsible_said", []) if q.get("quote")]
    if said:
        b.append("<h2>What those responsible said</h2>")
        for q in said:
            b.append(f"<blockquote>“{e_(q['quote'])}”<br><span class='note'>{e_(q['speaker'])}, {e_(q.get('date'))}{ref(ev, q.get('source_id'))}</span></blockquote>")
    disp = [d for d in s.get("what_is_disputed", []) if d.get("question")]
    if disp:
        b.append("<h2>What is disputed</h2>")
        for d in disp:
            b.append(f"<p><b>{e_(d['question'])}</b></p><ul>" + "".join(f"<li>{e_(p['view'])}{ref(ev, p.get('source_id'))}</li>" for p in d.get("positions", [])) + "</ul>")
    strength = ev.get("evidence_strength")
    if strength == "disproven":
        b.insert(2, "<p class='banner'><b>Disproven theory.</b> Official investigations and independent experts directly refute the core claim.</p>")
    elif strength == "unproven":
        b.insert(2, "<p class='banner'><b>Theory, not established fact.</b> The record does not settle the core claim either way.</p>")
    th = ev.get("theory") or {}
    def item(x):
        if isinstance(x, str): return f"<li>{e_(x)}</li>"
        ids = x.get("sources_for") or ([x["source_id"]] if x.get("source_id") else [])
        return f"<li>{e_(x.get('text') or x.get('claim') or '')}{''.join(ref(ev, i) for i in ids)}</li>"
    if th.get("claim"):
        b.append(f"<h2>The claim</h2><p>{e_(th['claim'])}</p>")
        if th.get("what_is_supported"): b.append("<h2>What the record supports</h2><ul>" + "".join(item(x) for x in th["what_is_supported"]) + "</ul>")
        if th.get("what_is_not_supported"): b.append("<h2>What the record does not support</h2><ul>" + "".join(item(x) for x in th["what_is_not_supported"]) + "</ul>")
    dc = [d for d in ev.get("declassified", []) if d.get("what")]
    if dc:
        b.append("<h2>How it came to light</h2><ol>" + "".join(f"<li><b>{e_(d.get('date'))}</b> {e_(d['what'])}{ref(ev, d.get('source_id'))}</li>" for d in dc) + "</ol>")
    tl = [t for t in ev.get("timeline", []) if t.get("event")]
    if tl:
        b.append("<h2>Key dates</h2><ol>" + "".join(f"<li><b>{e_(t.get('date'))}</b> {e_(t['event'])}{ref(ev, t.get('source_id'))}</li>" for t in tl) + "</ol>")
    qs = [q for q in ev.get("questions_to_consider", []) if q]
    if qs:
        b.append("<h2>Questions to consider</h2><ul>" + "".join(f"<li>{e_(q)}</li>" for q in qs) + "</ul>")
    b.append("<h2>Check for yourself</h2><ol>")
    for src in ev.get("sources", []):
        arch = f" · <a href='{e_(src['archived_url'])}'>archived copy</a>" if src.get("archived_url") else ""
        b.append(f"<li id='{e_(src['id'])}'><a href='{e_(src['url'])}'>{e_(src['title'])}</a>, {e_(src['publisher'])}. <span class='note'>{e_(TIERS.get(src.get('tier'), ''))}{arch}</span></li>")
    b.append("</ol>")
    b.append(f"<p class='note'>Last checked {e_(ev.get('last_checked'))}. <a href='../index.html#event={e_(ev['id'])}'>See on the map</a></p>")
    desc = (s.get("what_happened") or ev["title"])[:155]
    return page(ev["title"], desc, "\n".join(b), f"events/{ev['id']}.html")

def main():
    events = json.loads((ROOT / "data" / "events.json").read_text(encoding="utf-8"))
    OUT.mkdir(exist_ok=True)
    for ev in events:
        (OUT / f"{ev['id']}.html").write_text(event_page(ev), encoding="utf-8")
    rows = "".join(f"<li><a href='{e_(ev['id'])}.html'>{e_(ev['title'])}</a> <span class='note'>{e_(ev['date']['display'])}</span></li>"
                   for ev in sorted(events, key=lambda x: str(x["date"]["start"])))
    (OUT / "index.html").write_text(page("All events", "Every documented event on the Our Atrocities map.", f"<h1>All events</h1><ul>{rows}</ul>", "events/index.html"), encoding="utf-8")
    print(f"Wrote {len(events)} event pages")

if __name__ == "__main__":
    main()
