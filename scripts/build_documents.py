"""Write the Historical Document Reader: documents.html and one page for each document in documents/.

Each document is a file in data/documents/, named in data/documents.json. Its scans are in assets/documents/. A page can be read whole without
scripts: the scans, every line as written, what it says, our notes and the sources. assets/js/documents.js then joins the words to their place on the scan.
How it works and how to add a document: docs/documents.md. scripts/build_pages.py runs this; `python3 scripts/build_documents.py --check` only checks the data.
"""
import json, sys
from build_now import ROOT, e_, es, read
from build_academy import FOOT, OUT, tag, two

HOLD = [("As written", "Tal como está"), ("Both", "Ambos")]
SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">{}</svg>'
def language(): return '<label class="rd-language">Language / Idioma <select id="rd-language"><option value="en">English</option><option value="es">Español</option></select></label>'
def meaning(d): return ("In plain English", "En español") if d["read_as"] == "plain" else ("In English", "En español")


def load(doc_id):
    """One document, with its record, and every reason it may not be published."""
    d = json.loads((ROOT / "data/documents" / f"{doc_id}.json").read_text(encoding="utf-8"))
    def stop(why): raise SystemExit(f"data/documents/{doc_id}.json: {why}")
    if d["id"] != doc_id: stop("its id is not its file name")
    events = read("events.json"); ev = next((e for e in (events if isinstance(events, list) else events["events"]) if e["id"] == d["record"]), None)
    if not ev or ev.get("status") != "published": stop(f'{d["record"]} is not a published record')
    own = {s["id"]: s for s in ev["sources"]}
    for k in ("url", "cite", "naid"):
        if not d.get(k): stop(f"it does not say where the scan comes from ({k})")
    if d["read_as"] not in ("plain", "translation"): stop("read_as is plain or translation")
    if (d["lang"] == "en") != (d["read_as"] == "plain"): stop("a document in another language needs a translation, one in English a plain wording")
    texts = [d[k] for k in ("title", "who", "date", "kind", "why", "rights")] + d["scene"] + d["doubt"] + ([d["content"]] if "content" in d else [])
    if not d["doubt"]: stop("it does not say what is uncertain")
    for i, p in enumerate(d["pages"]):
        texts += [p["name"], p["alt"]] + ([p["skip"]] if "skip" in p else [])
        for f in (p["src"], p["small"]):
            if not (ROOT / f).exists(): stop(f"{f} is missing")
        for n, l in enumerate(p["lines"]):
            if not l["t"].strip(): stop(f"page {i + 1}, line {n + 1} is empty")
        # Every line is explained, in order.
        said = set()
        for x in (x for x in d["parts"] if x["page"] == i):
            if not 0 <= x["from"] <= x["to"] < len(p["lines"]): stop(f"page {i + 1}: a part names lines that are not there")
            said.update(range(x["from"], x["to"] + 1))
        left = [n + 1 for n, l in enumerate(p["lines"]) if n not in said and not l["t"].strip("- 0123456789") == ""]
        if left: stop(f"page {i + 1}: no meaning is given for lines {left}")
    texts += d["parts"]
    for n, x in enumerate(d["notes"]):
        texts += [x["ask"], x["say"]]
        if not 0 <= x["page"] < len(d["pages"]): stop(f"note {n + 1} is on a page that is not there")
        if "source" in x and x["source"] not in d["sources"]: stop(f"note {n + 1} names a source that is not listed")
        if "record_source" in x and "read" not in own.get(x["record_source"], {}).get("link_status", ""): stop(f"note {n + 1} names a source of the record that was not opened and read")
    for b in [l["box"] for p in d["pages"] for l in p["lines"]] + [x["box"] for x in d["notes"]]:
        if len(b) != 4 or min(b) < 0 or b[0] + b[2] > 100.1 or b[1] + b[3] > 100.1: stop(f"a box reaches outside its page: {b}")
    for t in texts:
        if not (t.get("en") and t.get("es")): stop(f"a text lacks one language: {t}")
    d["_event"], d["_own"] = ev, own
    return d


def box(b): return " ".join(str(v) for v in b)


def source_of(d, x):
    s = d["sources"][x["source"]] if "source" in x else d["_own"].get(x.get("record_source"))
    return f' <a class="rd-from" href="{e_(s["url"])}"{OUT}>{es("Source: ", "Fuente: ")}<span lang="en">{e_(s["title"])}</span></a>' if s else ""


def scan(d, i, p, root):
    return (f'<figure class="rd-sheet" id="page-{i + 1}" data-page="{i}" style="--w:{p["w"]};--h:{p["h"]}"><img src="{root}{e_(p["small"])}" data-large="{root}{e_(p["src"])}" width="{p["w"]}" height="{p["h"]}" alt="{e_(p["alt"]["en"])}" data-es-alt="{e_(p["alt"]["es"])}"'
            f'{" fetchpriority=" + chr(34) + "high" + chr(34) if i == 0 else " loading=" + chr(34) + "lazy" + chr(34)} decoding="async" draggable="false"></figure>')


def words(d, i, p):
    ends = {}
    for x in (x for x in d["parts"] if x["page"] == i): ends.setdefault(x["to"], []).append(x)
    out = [f'<h3 class="rd-pagename" data-page="{i}">{two(p["name"])}</h3>']
    if "skip" in p and i == 0: out.append(tag("p", p["skip"], ' class="rd-skip"'))
    for n, l in enumerate(p["lines"]):
        out.append(f'<button type="button" class="rd-line{" is-hand" if l.get("hand") else ""}" lang="{d["lang"]}" data-page="{i}" data-n="{n}" data-box="{box(l["box"])}">{e_(l["t"])}</button>')
        for x in ends.get(n, []):
            out.append(f'<button type="button" class="rd-means" data-page="{i}" data-from="{x["from"]}" data-to="{x["to"]}">{two(x)}</button>')
    if "skip" in p and i: out.append(tag("p", p["skip"], ' class="rd-skip"'))
    return "".join(out)


def head(ctx, title, desc, path, root):
    v = f'?v={ctx["version"]}'
    return (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e_(title)} | Our Atrocities</title><meta name="description" content="{e_(desc)}">\n'
            f'{ctx["seo"](title, desc, path)}\n<link rel="icon" href="{root}assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="{root}assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="{root}assets/img/apple-touch-icon.png">'
            f'<link rel="stylesheet" href="{root}assets/css/research.css{v}"><link rel="stylesheet" href="{root}assets/css/documents.css{v}"><script>document.documentElement.classList.add("rd-js")</script></head>\n'
            f'<body><!-- Written by scripts/build_documents.py. Edit that file or data/documents/, not this one. --><a class="skip" href="#main">Skip to content</a>{ctx["header"](root)}\n')


def tail(ctx, root):
    v = f'?v={ctx["version"]}'
    return f'{FOOT.format(r=root)}<script defer src="{root}assets/js/research-tools.js{v}"></script><script defer src="{root}assets/js/documents.js{v}"></script><script defer src="{root}assets/js/shared-navigation.js{v}"></script></body></html>\n'


def page(ctx, d):
    root = "../"; ev = d["_event"]; says = meaning(d); hand = d["kind"]["en"].startswith("Handwritten")
    B = lambda act, en, sp, sign: f'<button type="button" data-do="{act}" aria-label="{en}" title="{en}" data-es-label="{sp}">{sign}</button>'
    pager = "".join(f'<button type="button" data-go="{i}" aria-pressed="{"true" if i == 0 else "false"}" data-es="{e_(p["name"]["es"])}">{e_(p["name"]["en"])}</button>' for i, p in enumerate(d["pages"]))
    notes = "".join(f'<li><button type="button" class="rd-ask" data-page="{x["page"]}" data-box="{box(x["box"])}" aria-expanded="true" aria-controls="note-{n}" id="ask-{n}"><i aria-hidden="true">{n}</i>{two(x["ask"])}</button>'
                    f'<div class="rd-say" id="note-{n}"><p>{two(x["say"])}</p>{source_of(d, x)}</div></li>' for n, x in enumerate(d["notes"], 1))
    srcs = "".join(f'<li><a href="{e_(s["url"])}"{OUT} lang="en">{e_(s["title"])}</a>, {e_(s["who"])}</li>' for s in d["sources"].values())
    used = [d["_own"][k] for k in dict.fromkeys(x["record_source"] for x in d["notes"] if "record_source" in x)]
    srcs += "".join(f'<li><a href="{e_(s["url"])}"{OUT} lang="en">{e_(s["title"])}</a>, {e_(s["publisher"])}</li>' for s in used)
    TABS = [("read", "Read", "Leer"), ("closer", "Look closer", "Mirar de cerca"), ("try", "Try it yourself", "Inténtelo"), ("mine", "Your notes", "Sus notas")]
    tabs = "".join(f'<button type="button" role="tab" id="tab-{k}" aria-controls="{k}" aria-selected="{"true" if k == "read" else "false"}" data-es="{b}">{a}</button>' for k, a, b in TABS)
    show = "".join(f'<button type="button" data-show="{k}" aria-pressed="{"true" if k == "both" else "false"}" data-es="{b}">{a}</button>' for k, (a, b) in zip(("written", "both", "means"), HOLD + [says]))
    return head(ctx, f'{d["title"]["en"]} (Historical Document Reader)', d["why"]["en"], f'documents/{d["id"]}.html', root) + f'''<main class="rd" id="main" data-doc="{d["id"]}" data-look="{"hand" if hand else "typed"}">
<header class="rd-top"><p class="rd-crumb"><a href="{root}documents.html" data-es="Lector de documentos históricos">Historical Document Reader</a></p>
<h1 data-es="{e_(d["title"]["es"])}">{e_(d["title"]["en"])}</h1><p class="rd-who">{two(d["who"])}. {two(d["date"])}</p>
{"".join(tag("p", t, ' class="rd-scene"') for t in d["scene"])}{f'<p class="rd-content">{es("Content note: ", "Aviso de contenido: ")}{two(d["content"])}</p>' if "content" in d else ""}</header>
<div class="rd-desk"><section class="rd-scan" aria-label="The scan" data-es-label="La imagen"><div class="rd-stage" id="rd-stage">{"".join(scan(d, i, p, root) for i, p in enumerate(d["pages"]))}</div>
<div class="rd-bar" id="rd-bar" hidden><div class="rd-pager" role="group" aria-label="Pages" data-es-label="Páginas">{pager}</div><div class="rd-tools" role="group" aria-label="Zoom">{B("ink", "Darken faint ink", "Oscurecer la tinta débil", SVG.format('<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>'))}{B("out", "Zoom out", "Alejar", "−")}{B("in", "Zoom in", "Acercar", "+")}{B("fit", "Show the whole page", "Ver la página entera", SVG.format('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'))}</div></div><p class="rd-hint" id="rd-hint" role="status"></p></section>
<div class="rd-side"><div class="rd-tabs" role="tablist" aria-label="Ways to read" data-es-label="Formas de leer" id="rd-tabs" hidden>{tabs}</div>
<section class="rd-panel" id="read" aria-labelledby="read-h"><h2 id="read-h" data-es="Línea por línea">Line by line</h2><p class="rd-help" data-es="Pulse una línea para verla en la imagen, o pulse la imagen para encontrar la línea.">Press a line to see it on the scan, or press the scan to find the line.</p>
<div class="rd-show" role="group" aria-label="What to show" data-es-label="Qué mostrar" hidden>{show}</div><div class="rd-words" data-show="both">{"".join(words(d, i, p) for i, p in enumerate(d["pages"]))}</div></section>
<section class="rd-panel" id="closer" aria-labelledby="closer-h"><h2 id="closer-h" data-es="Mirar de cerca">Look closer</h2><p class="rd-help" data-es="Preguntas a este papel. Cada una lleva al lugar que la responde.">Questions to put to this paper. Each leads to the place that answers it.</p><ol class="rd-notes">{notes}</ol>
<h3 data-es="Lo que no sabemos con certeza">What we cannot be sure of</h3><ul class="rd-doubt">{"".join(f"<li>{two(t)}</li>" for t in d["doubt"])}</ul></section>
<section class="rd-panel" id="try" aria-labelledby="try-h" hidden><h2 id="try-h" data-es="Léalo usted">Read it yourself</h2><p class="rd-help" data-es="Nuestra transcripción queda oculta. Escriba lo que ve, línea por línea, y compare. No hay puntuación.">Our transcription is hidden. Type what you see, one line at a time, and compare. There is no score.</p><div id="rd-try"></div></section>
<section class="rd-panel" id="mine" aria-labelledby="mine-h" hidden><h2 id="mine-h" data-es="Sus notas">Your notes</h2><p class="rd-help" data-es="Ponga una nota en cualquier lugar de la página. Se guarda solo en este navegador y entra en la copia de su Espacio de investigación.">Put a note anywhere on the page. It is kept in this browser only, and goes into your Research Workspace backup.</p><div id="rd-mine"></div></section></div></div>
<div class="rd-end"><section aria-labelledby="from-h"><h2 id="from-h" data-es="De dónde viene">Where it comes from</h2><p lang="en" id="rd-cite">{e_(d["cite"])}</p><p>{two(d["rights"])}</p>
<p class="rd-go"><a class="btn primary" href="{e_(d["url"])}"{OUT} data-es="Verlo en los Archivos Nacionales">See it at the National Archives</a><button type="button" class="btn secondary" id="rd-copy" hidden data-es="Copiar la cita">Copy the citation</button></p></section>
<section aria-labelledby="src-h"><h2 id="src-h" data-es="Fuentes de nuestras notas">Sources for our notes</h2><ul class="rd-sources">{srcs}</ul><p class="rd-small">{es("The scan was read line by line for this page. No archivist or historian has reviewed our reading yet.", "La imagen se leyó línea por línea para esta página. Ningún archivero ni historiador ha revisado todavía nuestra lectura.")}</p></section>
<section aria-labelledby="rec-h"><h2 id="rec-h" data-es="El registro completo">The full record</h2><p><a href="{root}events/{e_(ev["id"])}.html" lang="en">{e_(ev["title"])}</a></p><p class="rd-go"><a class="btn secondary" href="{root}documents.html" data-es="Todos los documentos">All documents</a>{language()}</p></section></div>
<noscript><p class="rd-small">Without JavaScript the scans, the transcription and the notes are all shown. Zooming and your own notes need it.</p></noscript></main>
''' + tail(ctx, root)


def card(d, root=""):
    p = d["pages"][0]; n = len(d["pages"])
    return (f'<li><a href="{root}documents/{d["id"]}.html"><span class="rd-thumb"><img src="{root}{e_(p["small"])}" width="{p["w"]}" height="{p["h"]}" alt="" loading="lazy" decoding="async"></span><span class="rd-card"><small>{two(d["date"])}. {two(d["kind"])}, {es(f"{n} pages", f"{n} páginas") if n > 1 else es("1 page", "1 página")}</small>'
            f'<b>{two(d["title"])}</b><span>{two(d["why"])}</span></span></a></li>')


def home(ctx, docs):
    desc = "Real documents you can zoom into, read line by line, have put into plain English or Spanish, and mark with your own notes. Free, with no account."
    return head(ctx, "Historical Document Reader", desc, "documents.html", "") + f'''<main class="rd rd-home" id="main"><header class="rd-hero"><h1 data-es="Lector de documentos históricos">Historical Document Reader</h1>
<p data-es="Lea los propios papeles. Acérquese a la tinta, siga cada línea y vea qué dice y qué calla.">Read the papers themselves. Get close to the ink, follow every line, and see what it says and what it leaves out.</p></header>
<ul class="rd-shelf">{"".join(card(d) for d in docs)}</ul>
<section class="rd-how" aria-labelledby="how-h"><h2 id="how-h" data-es="Cómo elegimos los documentos">How we choose documents</h2><p>{es("Each one is an original whose keeper allows it to be shown, and each belongs to a record in this archive. We say where it comes from, who made our reading, and which words we are unsure of.", "Cada uno es un original cuyo custodio permite mostrarlo, y cada uno pertenece a un registro de este archivo. Decimos de dónde viene, quién hizo nuestra lectura y de qué palabras dudamos.")}</p>
<p class="rd-go"><a class="btn secondary" href="workspace.html" data-es="Espacio de investigación">Research Workspace</a>{language()}</p></section></main>
''' + tail(ctx, "")


def names(): return [x["id"] for x in read("documents.json")["documents"]]


def links(record, icons):
    """For a record's own page: a link to each document that belongs to it."""
    return "".join(f'<a class="record-go" href="documents/{d["id"]}.html"><svg class="ico" aria-hidden="true"><use href="assets/img/icons.svg?v={icons}#transcript"/></svg><span data-es="{e_("El documento: " + d["title"]["es"])}">{e_("The document: " + d["title"]["en"])}</span></a>'
                   for d in (json.loads((ROOT / "data/documents" / f"{i}.json").read_text(encoding="utf-8")) for i in names()) if d["record"] == record)



def write(ctx):
    """ctx: header(root) gives the site header, seo(title, desc, path) the head tags, version the stamp for files."""
    docs = [load(i) for i in names()]; (ROOT / "documents").mkdir(exist_ok=True)
    kept = ("id", "record", "title", "who", "date", "kind", "why", "lang")  # the short list the Research Workspace reads
    listed = [{k: d[k] for k in kept} | {"small": d["pages"][0]["small"], "pages": len(d["pages"])} for d in docs]
    (ROOT / "data/documents.json").write_text(json.dumps({"_note": "The documents of the Historical Document Reader, in order. Keep the ids here; scripts/build_documents.py fills in the rest from data/documents/.", "documents": listed}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    for d in docs: (ROOT / "documents" / f'{d["id"]}.html').write_text(page(ctx, d), encoding="utf-8")
    (ROOT / "documents.html").write_text(home(ctx, docs), encoding="utf-8")
    return paths()


def paths(): return ["documents.html"] + [f"documents/{i}.html" for i in names()]


if __name__ == "__main__":
    if "--check" in sys.argv:
        docs = [load(i) for i in names()]
        print(f'Documents: {len(docs)}, {sum(len(d["pages"]) for d in docs)} pages, {sum(len(p["lines"]) for d in docs for p in d["pages"])} lines, each with its meaning in two languages')
    else: raise SystemExit("Run scripts/build_pages.py, or this file with --check.")
