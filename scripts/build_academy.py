"""Write the Historical Literacy Academy: academy.html and one page for each open lesson in academy/.

The lessons are listed in data/academy.json. An open lesson has its own file in data/academy/. Every passage a lesson quotes is checked here
against the rated claims of its record (data/evidence/), or must come from a source of that record marked "opened and read".
The pages can be read whole without scripts; assets/js/academy.js then leads through a lesson one step at a time.
How it works and how to add a lesson: docs/academy.md. scripts/build_pages.py runs this; `python3 scripts/build_academy.py --check` only checks the data.
"""
import json, re, sys
from build_now import ROOT, e_, es, read
from build_lessons import lessons

WEIGH = [("Little", "Poco"), ("Some", "Algo"), ("A lot", "Mucho")]
KINDS = {"weigh", "choose", "mark"}
FOOT = ('<footer class="footer"><span>Our Atrocities · Independent, evidence-led public archive</span><nav aria-label="Footer"><a href="{r}methodology.html">Methodology</a><a href="{r}transparency.html">Transparency</a>'
        '<a href="{r}research.html">Research sources</a><a href="{r}report.html">Report a mistake</a><a href="{r}corrections.html">Corrections</a></nav></footer>')
OUT = ' target="_blank" rel="noopener"'
two = lambda t: es(e_(t["en"]), t["es"])
def tag(name, t, more=""): return f'<{name}{more} data-es="{e_(t["es"])}">{e_(t["en"])}</{name}>'


def course():
    return read("academy.json")


def load(lesson_id):
    """One lesson, with its record, and every reason it may not be published."""
    x = json.loads((ROOT / "data/academy" / f"{lesson_id}.json").read_text(encoding="utf-8"))
    def stop(why): raise SystemExit(f"data/academy/{lesson_id}.json: {why}")
    if x["id"] != lesson_id: stop("its id is not its file name")
    events = read("events.json"); ev = next((e for e in (events if isinstance(events, list) else events["events"]) if e["id"] == x["record"]), None)
    if not ev or ev.get("status") != "published": stop(f'{x["record"]} is not a published record')
    sources = {s["id"]: s for s in ev["sources"]}
    rated = ROOT / "data/evidence" / f'{x["record"]}.json'  # a record with no rated claims has no such file: then every passage carries the day its source was read
    claims = {k["id"]: k for k in json.loads(rated.read_text(encoding="utf-8")).get("key_claims", [])} if rated.exists() else {}
    for pid, p in x["passages"].items():
        s = sources.get(p["source"])
        if not s or "opened and read" not in s.get("link_status", ""): stop(f"passage {pid} quotes a source that is not marked opened and read")
        words = " ".join(t["en"] for t in p["parts"])
        if "from" in p:
            f = p["from"]; found = claims.get(f["claim"], {}).get(f["side"], [])
            if f["n"] >= len(found) or found[f["n"]]["source"] != p["source"] or words not in found[f["n"]]["excerpt"]:
                stop(f"passage {pid} is no longer word for word in claim {f['claim']} of the record. Read the source again before changing either")
        elif not re.fullmatch(r"\d{4}-\d\d-\d\d", p.get("read", "")): stop(f"passage {pid} needs either its place in a rated claim (from) or the day its source was read (read)")
    texts = [x["content"]] + x["scene"] + x["questions"] + x["doubt"] + [t for pair in x["learned"] for t in pair] + [t for n in x["next"] for t in (n["name"], n["why"])] + list(x["uses"].values())
    for p in x["passages"].values(): texts += [p["who"]] + p["parts"] + ([p["note"]] if "note" in p else [])
    if len(x["questions"]) != 3: stop("a lesson has three questions")
    for i, s in enumerate(x["steps"]):
        at = f"step {i + 1}"
        if s["kind"] not in KINDS: stop(f"{at} has an unknown kind")
        texts += [s["say"], s["ask"]] + [s[k] for k in ("reply", "miss", "after", "label") if k in s]
        if "question" not in s and "label" not in s: stop(f"{at} needs one of the three questions or a label of its own")
        for k in ("passage", "then"):
            if k in s and s[k] not in x["passages"]: stop(f"{at} shows a passage that is not there")
        if "link" in s and s["link"] not in claims: stop(f"{at} links to a rated claim that is not there")
        if s["kind"] == "choose":
            if sum(bool(o.get("right")) for o in s["options"]) != 1: stop(f"{at} must have exactly one best answer")
            texts += [t for o in s["options"] for t in (o["text"], o["reply"])]
        if s["kind"] == "mark" and not 0 <= s["target"] < len(x["passages"][s["passage"]]["parts"]): stop(f"{at} marks words that are not in its passage")
        if s["kind"] == "weigh" and "again" in s and not (s["again"] < i and x["steps"][s["again"]]["kind"] == "weigh"): stop(f"{at} looks back at a step that did not ask for weight")
    for t in texts:
        if not (t.get("en") and t.get("es")): stop(f"a text lacks one language: {t}")
        for lang in ("en", "es"):
            for q in re.findall(r"\{q:([\w-]+)\}", t[lang]):
                if q not in x["passages"]: stop(f"a text quotes a passage that is not there: {q}")
    for sid in x["uses"]:
        if sid not in sources: stop(f"source {sid} is not in the record")
    used = {p["source"] for p in x["passages"].values()}
    if used != set(x["uses"]): stop(f"the sources listed ({sorted(x['uses'])}) are not the ones quoted ({sorted(used)})")
    for n in x["next"]:
        if not (ROOT / n["url"].split("#")[0]).exists(): stop(f"leads to {n['url']}, which is not there")
    x["_event"], x["_sources"] = ev, sources
    return x


def quoted(x, t):
    """A text with its {q:passage} marks filled in, word for word."""
    fill = lambda lang, a, b: re.sub(r"\{q:([\w-]+)\}", lambda m: a + " ".join(p[lang] for p in x["passages"][m[1]]["parts"]) + b, t[lang])
    return {"en": fill("en", "“", "”"), "es": fill("es", "«", "»")}


def passage(x, pid, root, cls="", marks=False):
    p = x["passages"][pid]; s = x["_sources"][p["source"]]; bits = []
    for i, t in enumerate(p["parts"]):
        if i and p.get("gap") == i: bits.append('<span class="aca-gap" title="Words left out here" data-es-title="Aquí se omiten palabras">[…]</span>')
        bits.append(tag("button", t, f' type="button" class="aca-part" data-i="{i}"') if marks else tag("span", t))
    whole = " […] ".join(" ".join(t["en"] for t in p["parts"][a:b]) for a, b in ([(0, p["gap"]), (p["gap"], None)] if "gap" in p else [(0, None)]))
    note = tag("p", p["note"], ' class="aca-note"') if "note" in p else ""
    return (f'<figure class="aca-doc{f" {cls}" if cls else ""}"><blockquote><p class="aca-words">{" ".join(bits)}</p><p class="aca-orig" hidden><b>Original en inglés:</b> <span lang="en">{e_(whole)}</span></p></blockquote>'
            f'<figcaption>{two(p["who"])}<span class="aca-ours" hidden> (traducción nuestra)</span> <a href="{e_(s["url"])}"{OUT} data-es="Abrir la fuente">Open the source</a></figcaption>{note}</figure>')


def step(x, i, s, root):
    label = two(s["label"]) if "label" in s else f'{es(f"Question {s["question"] + 1}", f"Pregunta {s["question"] + 1}")}: {two(x["questions"][s["question"]])}'
    doc = passage(x, s["passage"], root, marks=s["kind"] == "mark") if "passage" in s else ""
    if s["kind"] == "choose":
        act = '<ul class="aca-options">' + "".join(
            f'<li><button type="button" class="aca-opt" data-i="{n}"{" data-right" if o.get("right") else ""}>{two(o["text"])}</button>{tag("p", quoted(x, o["reply"]), " class=" + chr(34) + "aca-reply" + chr(34))}</li>' for n, o in enumerate(s["options"])) + "</ul>"
    elif s["kind"] == "weigh":
        act = '<ul class="aca-options aca-weigh">' + "".join(f'<li><button type="button" class="aca-opt" data-i="{n}">{es(a, b)}</button></li>' for n, (a, b) in enumerate(WEIGH)) + "</ul>" + \
              '<p class="aca-then-now" hidden></p>' + tag("p", quoted(x, s["reply"]), ' class="aca-reply"')
    else:
        act = tag("p", s["miss"], ' class="aca-reply aca-miss"') + tag("p", quoted(x, s["reply"]), ' class="aca-reply"')
    more = (passage(x, s["then"], root, "aca-more") if "then" in s else "") + (tag("p", quoted(x, s["after"]), ' class="aca-more aca-after"') if "after" in s else "")
    if "link" in s: more += f'<p class="aca-more aca-see"><a href="{root}events/{e_(x["record"])}.html#rated-{s["link"]}" data-es="Ver esta afirmación calificada en el registro">See this rated claim in the record</a></p>'
    ask = f'<h2 class="aca-ask" tabindex="-1" data-es="{e_(s["ask"]["es"])}">{e_(s["ask"]["en"])}</h2>'
    extra = f' data-target="{s["target"]}"' if s["kind"] == "mark" else f' data-again="{s["again"]}"' if "again" in s else ""
    return (f'<li class="aca-step" id="step-{i + 1}" data-kind="{s["kind"]}"{extra}><p class="aca-q">{label}</p>{tag("p", quoted(x, s["say"]), " class=" + chr(34) + "aca-say" + chr(34))}'
            f'{ask + doc if s["kind"] == "mark" else doc + ask}<div class="aca-act">{act}</div><div class="aca-said" aria-live="polite"></div>{more}</li>')


def head(ctx, title, desc, path, root):
    v = f'?v={ctx["version"]}'
    return (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e_(title)} | Our Atrocities</title><meta name="description" content="{e_(desc)}">\n'
            f'{ctx["seo"](title, desc, path)}\n<link rel="icon" href="{root}assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="{root}assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="{root}assets/img/apple-touch-icon.png">'
            f'<link rel="stylesheet" href="{root}assets/css/research.css{v}"><link rel="stylesheet" href="{root}assets/css/academy.css{v}"><link rel="stylesheet" href="{root}assets/css/learned.css{v}"><script>document.documentElement.classList.add("aca-js")</script></head>\n'
            f'<body><!-- Written by scripts/build_academy.py. Edit that file or data/academy/, not this one. --><a class="skip" href="#main">Skip to content</a>{ctx["header"](root)}\n')


def tail(ctx, root):
    v = f'?v={ctx["version"]}'
    return f'{FOOT.format(r=root)}<script defer src="{root}assets/js/research-tools.js{v}"></script><script defer src="{root}assets/js/learned.js{v}"></script><script defer src="{root}assets/js/academy.js{v}"></script><script defer src="{root}assets/js/shared-navigation.js{v}"></script></body></html>\n'


def lesson_page(ctx, c, n, meta, x):
    root = "../"; total = len(c["lessons"]); ev = x["_event"]
    photo = (read("media.json")["events"].get(x["record"]) or [None])[0] if x.get("photo", True) else None  # "photo": false where the record's picture shows the dead
    size = read("photos.json").get(photo["src"], {}) if photo else {}
    figure = (f'<figure class="aca-photo"><img src="{root}{e_(photo["src"])}" alt="{e_(photo["alt"])}" width="{size.get("w", 1200)}" height="{size.get("h", 800)}" fetchpriority="high"><figcaption>{e_(photo["caption"])} '
              f'<a href="{e_(photo["link"])}"{OUT}>{e_(photo["credit"])}</a></figcaption></figure>') if photo else ""
    three = "".join(f'<li>{two(q)}</li>' for q in x["questions"])
    steps = "".join(step(x, i, s, root) for i, s in enumerate(x["steps"]))
    learned = "".join(f'<li>{tag("b", a)} {two(b)}</li>' for a, b in x["learned"])
    doubt = "".join(f'<li>{two(t)}</li>' for t in x["doubt"])
    after = next((m for m in c["lessons"][n:] if m["state"] == "open"), None)  # the next lesson that is written
    if after: x = x | {"next": [{"url": f'academy/{after["id"]}.html', "name": {"en": f'Next lesson: {after["title"]["en"]}', "es": f'Lección siguiente: {after["title"]["es"]}'}, "why": after["learn"]}] + x["next"]}
    nxt = "".join(f'<li><a href="{root}{e_(m["url"])}">{tag("b", m["name"])}{two(m["why"])}</a></li>' for m in x["next"])
    srcs = "".join(f'<li><a href="{e_(x["_sources"][sid]["url"])}"{OUT} lang="en">{e_(x["_sources"][sid]["title"])}</a>, {e_(x["_sources"][sid]["publisher"])}. {es("Used for ", "Se usó para ")}{two(use)}.</li>' for sid, use in x["uses"].items())
    title = meta["title"]["en"]
    return head(ctx, f"{title} (Historical Literacy Academy)", meta["learn"]["en"], f'academy/{x["id"]}.html', root) + f'''<main class="aca aca-lesson" id="main" data-lesson="{x["id"]}" data-steps="{len(x["steps"])}">
<header class="aca-top{"" if photo else " no-photo"}"><div><p class="aca-crumb"><a href="{root}academy.html" data-es="Academia de Alfabetización Histórica">Historical Literacy Academy</a></p>
<p class="aca-kicker">{es(f"Lesson {n} of {total}", f"Lección {n} de {total}")} · {two(meta["skill"])} · {es(f"about {meta['minutes']} minutes", f"unos {meta['minutes']} minutos")}</p>
<h1 data-es="{e_(meta["title"]["es"])}">{e_(title)}</h1>{tag("p", meta["learn"], ' class="aca-lead"')}</div>{figure}</header>
<section class="aca-scene" id="scene" aria-labelledby="scene-h"><h2 id="scene-h" tabindex="-1" data-es="El caso">The case</h2>{"".join(tag("p", t) for t in x["scene"])}
<ol class="aca-three">{three}</ol>
<p class="aca-content">{es("Content note: ", "Aviso de contenido: ")}{two(x["content"])}. {es("The record: ", "El registro: ")}<a href="{root}events/{e_(ev["id"])}.html">{e_(ev["title"])}</a></p>
<p class="aca-go"><button type="button" class="btn primary" id="aca-begin" data-es="Empezar">Begin</button></p></section>
<div class="aca-rail" id="aca-rail" hidden><p id="aca-count" aria-live="polite"></p><ol class="aca-dots" aria-hidden="true">{"<li></li>" * len(x["steps"])}</ol></div>
<ol class="aca-steps" id="steps">{steps}</ol>
<div class="aca-row" id="aca-row" hidden><button type="button" class="btn secondary" id="aca-back" data-es="Atrás">Back</button><button type="button" class="btn primary" id="aca-next" data-es="Siguiente">Next</button></div>
<div class="aca-end" id="end"><section aria-labelledby="learned-h"><h2 id="learned-h" tabindex="-1" data-es="Lo que practicaste">What you practiced</h2>
<p>{es("Three questions to carry to anything you read:", "Tres preguntas para llevar a todo lo que leas:")}</p><ol class="aca-three">{three}</ol><ul class="aca-learned">{learned}</ul><p class="aca-small" id="aca-kept"></p><div data-learned-box></div></section>
<section aria-labelledby="doubt-h"><h2 id="doubt-h" data-es="Ahora duda de esta lección">Now doubt this lesson</h2><ul class="aca-doubt">{doubt}</ul></section>
<section aria-labelledby="next-h"><h2 id="next-h" data-es="Úsalo">Use it</h2><ul class="aca-next">{nxt}</ul></section>
<section aria-labelledby="src-h"><h2 id="src-h" data-es="Fuentes">Sources</h2><ul class="aca-sources">{srcs}</ul>
<p class="aca-small">{es("Each was opened and read. Quotations are word for word, and a test stops this page from being published if a quotation stops matching the record.", "Cada una se abrió y se leyó. Las citas son literales, y una prueba impide publicar esta página si una cita deja de coincidir con el registro.")}</p></section>
<p class="aca-foot"><button type="button" class="btn secondary" id="aca-again" data-es="Empezar de nuevo" hidden>Start again</button><a class="btn secondary" href="{root}academy.html" data-es="Todas las lecciones">All lessons</a></p></div>
<noscript><p class="aca-small">Without JavaScript the whole lesson is shown at once, with every answer and its explanation.</p></noscript></main>
''' + tail(ctx, root)


HOW = [
    ("Real documents", "Documentos reales", "Every passage comes from a record in this archive and is quoted word for word from a source we opened and read.", "Cada pasaje procede de un registro de este archivo y se cita literalmente de una fuente que abrimos y leímos."),
    ("You decide first", "Primero decides tú", "Each step asks for your judgment before it explains. There is no score, and a wrong answer is part of the lesson.", "Cada paso pide tu juicio antes de explicar. No hay puntuación, y una respuesta equivocada es parte de la lección."),
    ("Your answers are not kept", "Tus respuestas no se guardan", "Answers last until you close the page. This browser remembers only which lessons you finished, and when. You can turn that off. Nothing is sent, and there is no account.", "Las respuestas duran hasta que cierras la página. Este navegador solo recuerda qué lecciones terminaste y cuándo. Puedes desactivarlo. No se envía nada, y no hay cuentas."),
    ("We show our doubts", "Mostramos nuestras dudas", "Every lesson ends by saying what it left out and where it could be wrong.", "Cada lección termina diciendo qué dejó fuera y dónde podría equivocarse."),
]


def home(ctx, c, loaded):
    total = len(c["lessons"]); open_ = [m for m in c["lessons"] if m["state"] == "open"]; first = open_[0]; src = c["skills_source"]
    def card(n, m):
        if m["state"] == "open":
            go = f'<a class="btn primary" href="academy/{m["id"]}.html">{es("Start the lesson", "Empezar la lección")}</a><span class="aca-time">{es(f"About {m['minutes']} minutes", f"Unos {m['minutes']} minutos")}</span>'
        else: go = f'<span class="aca-wait">{es("Not written yet", "Aún no está escrita")}</span>'
        return (f'<li class="aca-card{" is-open" if m["state"] == "open" else ""}" id="{m["id"]}" data-lesson-key="academy:{m["id"]}"><span class="aca-n" aria-hidden="true">{n}</span><div><p class="aca-kicker">{es(f"Lesson {n}", f"Lección {n}")} · {two(m["skill"])}</p>'
                f'<h4 data-es="{e_(m["title"]["es"])}">{e_(m["title"]["en"])}</h4>{tag("p", m["learn"])}<p class="aca-cardgo">{go}</p></div></li>')
    def sky(x): return f'<li><a href="sky-lessons.html#{x["id"]}" data-lesson-key="sky:{x["id"]}">{tag("b", x["title"])}{two(x["learn"])}</a></li>'
    def part(d):
        rows = "".join(map(sky, lessons())) if d.get("from") == "sky" else "".join(card(n, m) for n, m in enumerate(c["lessons"], 1) if m["discipline"] == d["id"])
        if not rows: raise SystemExit(f'data/academy.json: the discipline {d["id"]} has no lesson, so it may not be listed')
        name = "aca-next" if d.get("from") == "sky" else "aca-cards"; kind = "ul" if d.get("from") == "sky" else "ol"
        return f'<section class="aca-part-of" id="{d["id"]}" aria-labelledby="{d["id"]}-h"><h3 class="aca-field" id="{d["id"]}-h" data-es="{e_(d["title"]["es"])}">{e_(d["title"]["en"])}</h3><p>{two(d["line"])} <span class="aca-done-n" data-learned-count></span></p><{kind} class="{name}">{rows}</{kind}></section>'
    fields = [d["id"] for d in c["disciplines"]]
    for m in c["lessons"]:
        if m.get("discipline") not in fields: raise SystemExit(f'data/academy.json: {m["id"]} is in no discipline')
    parts = "".join(map(part, c["disciplines"]))
    how = "".join(f"<div><dt>{es(a, b)}</dt><dd>{es(d, f)}</dd></div>" for a, b, d, f in HOW)
    count = (f"All {total} lessons are open.", f"Las {total} lecciones están abiertas.") if len(open_) == total else \
            (f"{len(open_)} of the {total} lessons is open. The others are planned and not written yet, and their names may change.", f"{len(open_)} de las {total} lecciones está abierta. Las demás están previstas y aún no escritas, y sus nombres pueden cambiar.") if len(open_) == 1 else \
            (f"{len(open_)} of the {total} lessons are open. The others are planned and not written yet, and their names may change.", f"{len(open_)} de las {total} lecciones están abiertas. Las demás están previstas y aún no escritas, y sus nombres pueden cambiar.")
    desc = "Short lessons on real documents: how to judge a source, spot bias and propaganda, check a claim and reach your own conclusion. Free, with no account."
    return head(ctx, "Historical Literacy Academy", desc, "academy.html", "") + f'''<main class="aca aca-home" id="main">
<header class="aca-hero"><p class="aca-kicker" data-es="Aprender">Education</p><h1 data-es="Academia de Alfabetización Histórica">Historical Literacy Academy</h1>
<p class="aca-lead" data-es="No aprendas solo lo que pasó. Aprende a averiguarlo.">Don’t just learn what happened. Learn how to find out.</p>
<p class="aca-sub" data-es="Lecciones breves sobre documentos reales de este archivo. Lees, decides y después viene la explicación. Gratis, sin cuenta y sin puntuación.">Short lessons on real documents from this archive. You read, you decide, and then comes the explanation. Free, with no account and no score.</p>
<p class="aca-go"><a class="btn primary" href="academy/{first["id"]}.html">{es(f"Start with lesson 1: {first['title']['en']}", f"Empieza por la lección 1: {first['title']['es']}")}</a></p></header>
<section class="aca-course" aria-labelledby="course-h"><h2 id="course-h" data-es="Las lecciones">The lessons</h2><p class="aca-small">{es(*count)}</p>{parts}<div data-learned-box></div><p class="aca-small">{es("What you finish is listed in your ", "Lo que terminas aparece en tu ")}<a href="workspace.html#portfolio" data-es="portafolio">portfolio</a>{es(". It shows what you did. It is not a certificate.", ". Muestra lo que hiciste. No es un certificado.")}</p></section>
<section class="aca-how" aria-labelledby="how-h"><h2 id="how-h" data-es="Cómo funciona la Academia">How the Academy works</h2><dl>{how}</dl>
<p>{es("The first four lessons follow the reading skills that historians use, as named in the ", "Las cuatro primeras lecciones siguen las destrezas de lectura que usan los historiadores, tal como las nombra el ")}<a href="{e_(src["url"])}"{OUT} lang="en">{e_(src["title"])}</a>{es(f" of the {src['who']}: sourcing, corroboration, contextualization and close reading. The others apply them to bias, propaganda, false stories and your own conclusions.", f" del {src['who']}: origen de la fuente, corroboración, contextualización y lectura atenta. Las demás las aplican al sesgo, la propaganda, las historias falsas y tus propias conclusiones.")}</p>
<p>{es("No historian or teacher has reviewed these lessons yet.", "Ningún historiador ni docente ha revisado todavía estas lecciones.")}</p></section>
<section class="aca-else" aria-labelledby="else-h"><h2 id="else-h" data-es="Más práctica">More practice</h2><ul class="aca-next">
<li><a href="missions.html"><b data-es="Misiones de conservación">Preservation Missions</b>{es("Practice the work of an archive: copy a letter, catalog a document, describe a picture.", "Practica el trabajo de un archivo: copia una carta, cataloga un documento, describe una imagen.")}</a></li>
<li><a href="workspace.html#cases"><b data-es="Investiga tú">Be the investigator</b>{es("Cases to solve from the documents, one at a time.", "Casos para resolver con los documentos, uno por uno.")}</a></li>
<li><a href="index.html?category=claims"><b data-es="Observatorio de afirmaciones">Claims Observatory</b>{es("Theories checked against the evidence, and how each one is rated.", "Teorías contrastadas con las pruebas, y cómo se califica cada una.")}</a></li>
<li><a href="teachers.html"><b data-es="Enseñar esta historia">Teach This History</b>{es("For teachers: ready lessons, handouts and assignments.", "Para docentes: lecciones listas, hojas de trabajo y tareas.")}</a></li>
<li><a href="methodology.html"><b data-es="Metodología">Methodology</b>{es("The standard every record in this archive must meet.", "La norma que debe cumplir cada registro de este archivo.")}</a></li></ul>
</section></main>
''' + tail(ctx, "")


def write(ctx):
    """ctx: header(root) gives the site header, seo(title, desc, path) the head tags, version the stamp for files."""
    c = course(); loaded = {}; (ROOT / "academy").mkdir(exist_ok=True)
    ids = [m["id"] for m in c["lessons"]]
    if len(set(ids)) != len(ids): raise SystemExit("data/academy.json: two lessons share a name")
    for n, m in enumerate(c["lessons"], 1):
        if not (m["title"].get("es") and m["skill"].get("es") and m["learn"].get("es")): raise SystemExit(f'data/academy.json: {m["id"]} lacks a text in one language')
        if m["state"] == "open":
            loaded[m["id"]] = x = load(m["id"])
            page = lesson_page(ctx, c, n, m, x)
            if "{q:" in page: raise SystemExit(f'{m["id"]}: a quotation mark {{q:...}} was left unfilled on the page')
            (ROOT / "academy" / f'{m["id"]}.html').write_text(page, encoding="utf-8")
        elif (ROOT / "data/academy" / f'{m["id"]}.json').exists(): raise SystemExit(f'data/academy.json: {m["id"]} has a file but is not marked open')
    if not loaded: raise SystemExit("data/academy.json: no lesson is open")
    (ROOT / "academy.html").write_text(home(ctx, c, loaded), encoding="utf-8")
    return ["academy.html"] + [f"academy/{k}.html" for k in loaded]


def paths():
    return ["academy.html"] + [f'academy/{m["id"]}.html' for m in course()["lessons"] if m["state"] == "open"]


if __name__ == "__main__":
    if "--check" in sys.argv:
        n = [load(m["id"]) for m in course()["lessons"] if m["state"] == "open"]
        print(f"Academy: {len(n)} open lessons, every passage matches its record")
    else: raise SystemExit("Run scripts/build_pages.py, or this file with --check.")
