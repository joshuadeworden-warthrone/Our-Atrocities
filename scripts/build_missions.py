"""Write Preservation Missions: missions.html, one page for each practice mission in missions/, and the list of science projects on observatory.html.

Everything comes from data/missions.json. A practice mission uses a document (data/documents/) or a picture (data/media.json) this archive already holds.
It must say on every page that it is practice. A project run by others must carry the day its own page was read and the pages that were read.
How it works and how to add one: docs/missions.md. scripts/build_pages.py runs this; `python3 scripts/build_missions.py --check` only checks the data.
"""
import json, re, sys
from datetime import date
from build_now import ROOT, e_, es, read
from build_academy import FOOT, OUT, tag, two

KINDS = {"transcribe", "catalog", "describe"}
MONTHS = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()
def day(iso): d = date.fromisoformat(iso); return es(f"{d:%B} {d.day}, {d.year}", f"{d.day} de {MONTHS[d.month - 1]} de {d.year}")
NOT_REAL = es("Nothing you write here is added to any archive.", "Nada de lo que escribas aquí se añade a ningún archivo.")


def texts(x):
    """Every text in both languages, wherever it stands."""
    if isinstance(x, dict):
        if set(x) & {"en", "es"}: yield x
        for v in x.values(): yield from texts(v)
    elif isinstance(x, list):
        for v in x: yield from texts(v)


def load():
    d = read("missions.json"); seen = set()
    def stop(why): raise SystemExit(f"data/missions.json: {why}")
    for t in texts(d):
        if not (t.get("en") and t.get("es")): stop(f"a text lacks one language: {t}")
    for m in d["practice"]:
        if not re.fullmatch(r"[a-z0-9-]{1,60}", m["id"]) or m["id"] in seen: stop(f'{m["id"]} is not a name of its own')
        seen.add(m["id"])
        if m["kind"] not in KINDS: stop(f'{m["id"]} has an unknown kind')
        if "document" in m:
            f = ROOT / "data/documents" / f'{m["document"]}.json'
            if not f.exists(): stop(f'{m["id"]} uses a document that is not there')
            x = json.loads(f.read_text(encoding="utf-8")); m["_doc"] = x
            m["_pages"] = x["pages"][:1] if m["kind"] == "transcribe" else x["pages"]
            m["_what"] = x["title"]; m["_where"] = {"en": x["holder"]["name"], "es": x["holder"]["name_es"]}; m["_url"] = x["url"]; m["_cite"] = x["cite"]; m["_rights"] = x["rights"]
        else:
            p = (read("media.json")["events"].get(m["photo"]) or [None])[0]
            if not p or not p["src"].startswith("assets/"): stop(f'{m["id"]} uses a picture that is not there')
            size = read("photos.json").get(p["src"], {})
            m["_pages"] = [{"src": p["src"], "small": p["src"], "w": size.get("w", 1024), "h": size.get("h", 818), "name": {"en": "The photograph", "es": "La fotografía"}, "alt": {"en": "The photograph you will describe. Our description appears when you compare.", "es": "La fotografía que vas a describir. Nuestra descripción aparece al comparar."}}]
            m["_what"] = {"en": "A news photograph from 1933", "es": "Una fotografía de prensa de 1933"}; m["_where"] = {"en": p["credit"], "es": p["credit"]}; m["_url"] = p["link"]; m["_cite"] = f'{p["caption"]} {p["credit"]}.'
            m["_rights"] = {"en": "The Library of Congress knows of no copyright restrictions on it.", "es": "La Biblioteca del Congreso no conoce restricciones de derechos de autor sobre ella."}
        if m["kind"] == "transcribe":
            m["fields"][0]["_lines"] = [l["t"] for l in m["_pages"][0]["lines"]]
            words = " ".join(m["fields"][0]["_lines"])
            for s in m.get("slips", []):
                if s["ours"] not in words or s["theirs"] in words: stop(f'{m["id"]}: “{s["ours"]}” is no longer what our copy says')
        elif any("ours" not in f for f in m["fields"]): stop(f'{m["id"]}: a line has nothing to compare it with')
        if not m["checks"] or not m["steps"]: stop(f'{m["id"]} needs steps and checks')
    for group in ("history", "science"):
        for x in d[group]:
            if not re.fullmatch(r"\d{4}-\d\d-\d\d", x.get("checked", "")) or not x.get("pages"): stop(f'{x["id"]} needs the day it was checked and the pages that were read')
            if not all(u.startswith("https://") for u in [x["url"]] + x["pages"]): stop(f'{x["id"]} has a link that is not https')
    for k in d["prepare"]["kinds"]:
        ids = [f["id"] for f in k["fields"]]
        if len(set(ids)) != len(ids) or "item" not in ids: stop(f'{k["id"]}: two questions share a name, or none says what it is about')
    if any(m["id"] == "prepare" for m in d["practice"]): stop("missions/prepare.html is the page for real work")
    return d


def head(ctx, title, desc, path, root):
    v = f'?v={ctx["version"]}'; css = "".join(f'<link rel="stylesheet" href="{root}assets/css/{n}.css{v}">' for n in ("research", "academy", "learned", "missions"))
    return (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e_(title)} | Our Atrocities</title><meta name="description" content="{e_(desc)}">\n'
            f'{ctx["seo"](title, desc, path)}\n<link rel="icon" href="{root}assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="{root}assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="{root}assets/img/apple-touch-icon.png">{css}</head>\n'
            f'<body><!-- Written by scripts/build_missions.py. Edit that file or data/missions.json, not this one. --><a class="skip" href="#main">Skip to content</a>{ctx["header"](root)}\n')


def tail(ctx, root, scripts=("learned", "missions")):
    return FOOT.format(r=root) + "".join(f'<script defer src="{root}assets/js/{n}.js?v={ctx["version"]}"></script>' for n in ("research-tools", *scripts, "shared-navigation")) + "</body></html>\n"


def facts(rows): return '<dl class="ms-facts">' + "".join(f"<div><dt>{a}</dt><dd>{b}</dd></div>" for a, b in rows) + "</dl>"


def project(x, level="h3"):
    """A project run by others. The same card stands on missions.html and on observatory.html."""
    rows = [(es("Account and age", "Cuenta y edad") if "then" in x else es("Who can join", "Quién puede participar"), two(x["account"]))]
    if "then" in x: rows.append((es("What happens to your work", "Qué pasa con tu trabajo"), two(x["then"])))
    if "terms" in x: rows.append((es("Terms", "Condiciones"), two(x["terms"])))
    if "mark" in x: rows.append((es("A rule to know", "Una regla que conviene saber"), two(x["mark"])))
    return (f'<li class="ms-real" id="{x["id"]}"><p class="ms-kind">{es("Real project, run by others", "Proyecto real, dirigido por otros")}</p><{level}>{e_(x["name"])}</{level}>' + (f'<p class="ms-by">{two(x["by"])}</p>' if x["by"]["en"] != x["name"] else "") + f'<p>{two(x["do"])}</p>{facts(rows)}'
            f'<p class="ms-go"><a href="{e_(x["url"])}"{OUT}>{es(f"Go to {e_(x['name'])}", f"Ir a {x['name']}")}</a></p><p class="ms-read">{es("Checked on ", "Comprobado el ")}{day(x["checked"])}{es(", from its own pages: ", ", en sus propias páginas: ")}'
            + ", ".join(f'<a href="{e_(u)}"{OUT} aria-label="{e_(x["name"])}, {n}">{n}</a>' for n, u in enumerate(x["pages"], 1)) + "</p></li>")


def science():
    """The section of observatory.html."""
    d = load()
    return (f'<section class="ms-science" id="real-science" aria-labelledby="ob-h-real"><h2 id="ob-h-real">{es("Do real science", "Haz ciencia de verdad")}</h2><p>{es("These projects are run by others, and your work there counts. We are not part of them. Read their own rules before you join.", "Estos proyectos los dirigen otros, y lo que hagas allí cuenta. No formamos parte de ellos. Lee sus propias reglas antes de participar.")}</p>'
            f'<ul class="ms-list">{"".join(project(x) for x in d["science"])}</ul><p>{es("NASA lists many more, some of them for children. ", "La NASA ofrece muchos más, algunos para niños. ")}<a href="https://science.nasa.gov/citizen-science/"{OUT}>{es("See all of NASA’s projects", "Ver todos los proyectos de la NASA")}</a>. {es("To work with old letters and papers, see ", "Para trabajar con cartas y documentos antiguos, mira las ")}<a href="missions.html">{es("Preservation Missions", "Misiones de conservación")}</a>.</p></section>')


def field(m, f):
    label = f'<span>{two(f["label"])}</span>'
    box = f'<textarea name="{f["id"]}" rows="{f["rows"]}" spellcheck="false" autocomplete="off"></textarea>' if "rows" in f else f'<input name="{f["id"]}" type="text" autocomplete="off">'
    return f'<label class="ms-field">{label}{box}</label>'


def ours(m, f):
    if "_lines" in f: words = f'<p class="ms-words" lang="{m["_doc"]["lang"]}" data-ours="{f["id"]}">' + "<br>".join(e_(l) for l in f["_lines"]) + "</p>"
    else: words = tag("p", f["ours"], f' class="ms-words" data-ours="{f["id"]}"')
    note = tag("p", f["note"], ' class="ms-note"') if "note" in f else ""
    return f'<div class="ms-pair"><h3>{two(f["label"])}</h3><div class="ms-mine" hidden><b>{es("You wrote", "Escribiste")}</b><p class="ms-words" data-mine="{f["id"]}"></p></div><div><b>{es("We wrote", "Escribimos")}</b>{words}</div>{note}</div>'


def practice_page(ctx, m):
    root = "../"; title = m["title"]["en"]
    scans = "".join(f'<figure><a href="{root}{e_(p["src"])}"{OUT}><img src="{root}{e_(p["small"])}" width="{p["w"]}" height="{p["h"]}" alt="{e_(p["alt"]["en"])}" data-es-alt="{e_(p["alt"]["es"])}"{"" if n == 0 else " loading=" + chr(34) + "lazy" + chr(34)}></a><figcaption>{two(p["name"])} · {es("open it large", "abrir en grande")}</figcaption></figure>' for n, p in enumerate(m["_pages"]))
    rows = [(es("What to do", "Qué hacer"), two(m["goal"])), (es("Why it matters", "Por qué importa"), two(m["why"])), (es("What you practice", "Qué practicas"), two(m["skills"])), (es("Time", "Tiempo"), es(f"About {m['minutes']} minutes", f"Unos {m['minutes']} minutos")), (es("What you end with", "Qué obtienes"), two(m["result"])),
            (es("The original", "El original"), f'{two(m["_what"])}. <a href="{e_(m["_url"])}"{OUT}>{two(m["_where"])}</a>'), (es("Rights", "Derechos"), two(m["_rights"]))]
    slips = "".join(f'<li data-ours="{e_(s["ours"])}" data-theirs="{e_(s["theirs"])}" hidden>{two(s)}</li>' for s in m.get("slips", []))
    more = f'<a href="{root}documents/{m["document"]}.html">{es("Read the whole document, with notes", "Leer el documento completo, con notas")}</a>' if "document" in m else f'<a href="{root}events/{m["photo"]}.html">{es("The record this picture belongs to", "El registro al que pertenece esta imagen")}</a>'
    return head(ctx, f"{title} (practice)", m["line"]["en"], f'missions/{m["id"]}.html', root) + f'''<main class="aca ms" id="main" data-mission="{m["id"]}" data-kind="{m["kind"]}">
<header class="ms-top"><p class="aca-crumb"><a href="{root}missions.html" data-es="Misiones de conservación">Preservation Missions</a></p><p class="ms-stamp">{es("Practice", "Práctica")}</p>
<h1 data-es="{e_(m["title"]["es"])}">{e_(title)}</h1>{tag("p", m["line"], ' class="aca-lead"')}<p class="ms-not">{es("This is an exercise. The answer is already known.", "Esto es un ejercicio. La respuesta ya se conoce.")} {NOT_REAL}</p></header>
<section class="ms-brief" aria-label="About this mission" data-es-label="Sobre esta misión">{facts(rows)}<div><h2 data-es="Cómo hacerlo">How to do it</h2><ol class="ms-steps">{"".join(tag("li", s) for s in m["steps"])}</ol></div></section>
<div class="ms-desk"><section class="ms-scan" aria-label="The original" data-es-label="El original">{scans}</section>
<section class="ms-work" aria-labelledby="work-h"><h2 id="work-h" data-es="Tu trabajo">Your work</h2><form id="ms-form">{"".join(field(m, f) for f in m["fields"])}
<fieldset class="ms-checks"><legend>{es("Check it yourself", "Revísalo tú")}</legend>{"".join(f'<label><input type="checkbox" name="check-{n}"> {two(c)}</label>' for n, c in enumerate(m["checks"]))}</fieldset>
<p class="ms-do"><button type="submit" class="btn primary" data-es="Comparar con el nuestro">Compare with ours</button></p><p class="ms-say" id="ms-say" role="status"></p></form></section></div>
<section class="ms-ours" id="ours" aria-labelledby="ours-h"><h2 id="ours-h" tabindex="-1" data-es="Lo tuyo y lo nuestro">Yours and ours</h2><p class="ms-told" id="ms-told"></p>{"".join(ours(m, f) for f in m["fields"])}{f'<ul class="ms-slips">{slips}</ul>' if slips else ""}{tag("p", m["after"])}
<div class="ms-end"><p id="ms-kept"></p><p class="ms-do"><button type="button" class="btn secondary" id="ms-save" data-es="Guardar mi trabajo en un archivo" hidden>Save my work as a file</button><button type="button" class="btn secondary" id="ms-again" data-es="Empezar de nuevo" hidden>Start again</button></p></div></section>
<section class="ms-next" aria-labelledby="next-h"><h2 id="next-h" data-es="Ahora, de verdad">Now do it for real</h2><p>{es("What you wrote here stays here. To help an archive, choose a ", "Lo que escribiste aquí se queda aquí. Para ayudar a un archivo, elige un ")}<a href="{root}missions.html#real">{es("real project", "proyecto real")}</a>{es(" and work on its own pages.", " y trabaja en sus propias páginas.")}</p><p>{more} · <a href="{root}missions.html">{es("All missions", "Todas las misiones")}</a></p>
<p class="ms-cite" id="ms-cite">{e_(m["_cite"])}</p><div data-learned-box></div></section>
<noscript><p>Without JavaScript you can still read the original and our version. Write yours on paper first.</p></noscript></main>
''' + tail(ctx, root)


def question(k, f):
    """One line of the form for a real contribution. data-need: it is listed as open while it is empty."""
    name = f'{k["id"]}-{f["id"]}'; hint = f'<small id="{name}-hint">{two(f["hint"])}</small>' if "hint" in f else ""; told = f' aria-describedby="{name}-hint"' if hint else ""
    data = f' id="{name}" data-f="{f["id"]}"' + "".join(f" data-{x}" for x in ("need", "link", "page") if f.get(x)) + told
    if "choices" in f: box = f'<select{data}><option value="" data-es="Elige una">Choose one</option>{"".join(f"""<option value="{n}" data-es="{e_(c["es"])}">{e_(c["en"])}</option>""" for n, c in enumerate(f["choices"]))}</select>'
    elif "rows" in f: box = f'<textarea{data} rows="{f["rows"]}" autocomplete="off"></textarea>'
    else: box = f'<input{data} type="text" autocomplete="off">'
    return f'<div class="ms-field"><label for="{name}" data-es="{e_(f["label"]["es"])}">{e_(f["label"]["en"])}</label>{hint}{box}</div>'


def prepare_page(ctx, d):
    """The page that prepares a real correction, source, transcription or translation as a file. The visitor sends it; this site does not."""
    root = "../"; P = d["prepare"]
    picks = "".join(f'<label><input type="radio" name="kind" value="{k["id"]}"{" checked" if n == 0 else ""}> <span>{tag("b", k["title"])}{two(k["line"])}</span></label>' for n, k in enumerate(P["kinds"]))
    forms = "".join(f'<section class="pr-form" data-kind="{k["id"]}" aria-labelledby="{k["id"]}-h"><h2 id="{k["id"]}-h" data-es="{e_(k["title"]["es"])}">{e_(k["title"]["en"])}</h2>{"".join(question(k, f) for f in k["fields"])}</section>' for k in P["kinds"])
    checks = "".join(f'<label><input type="checkbox" data-check="{n}"> {two(c)}</label>' for n, c in enumerate(P["checks"]))
    return head(ctx, "Prepare a contribution", "Prepare a correction, a source, a transcription or a translation, check it, and save it as a file that you send yourself.", "missions/prepare.html", root) + f'''<main class="aca ms pr" id="main">
<header class="ms-top"><p class="aca-crumb"><a href="{root}missions.html" data-es="Misiones de conservación">Preservation Missions</a></p><p class="ms-kind">{es("Real work, sent by you", "Trabajo real, que envías tú")}</p>
<h1 data-es="Prepara una contribución">Prepare a contribution</h1><p class="aca-lead" data-es="Escríbela, revísala y guárdala como archivo. Después la envías tú.">Write it, check it, and save it as a file. Then you send it.</p>
<p class="ms-not">{es("This page sends nothing. What you write stays in this tab until you close it, so save the file to keep it.", "Esta página no envía nada. Lo que escribes queda en esta pestaña hasta que la cierres, así que guarda el archivo para conservarlo.")}</p></header>
<form id="pr-form" novalidate><fieldset class="pr-pick"><legend>{es("What are you preparing?", "¿Qué vas a preparar?")}</legend>{picks}</fieldset>
<div class="ms-desk"><div>{forms}<div class="ms-field pr-name"><label for="pr-name" data-es="Nombre para el crédito (opcional)">Name to credit (optional)</label><small id="pr-name-hint">{es("Leave it empty to stay unnamed. The file holds nothing about you that you do not type.", "Déjalo vacío para no dar tu nombre. El archivo no contiene nada sobre ti que no escribas.")}</small><input id="pr-name" type="text" autocomplete="off" aria-describedby="pr-name-hint"></div></div>
<aside class="ms-work"><h2 data-es="Antes de enviarla">Before you send it</h2><fieldset class="ms-checks"><legend>{es("Check it yourself", "Revísalo tú")}</legend>{checks}</fieldset>
<h3 data-es="Lo que queda abierto">Still open</h3><ul class="pr-open" id="pr-open"></ul>
<p class="ms-do"><button type="submit" class="btn primary" data-es="Guardar el archivo">Save the file</button><button type="button" class="btn secondary" id="pr-copy" data-es="Copiar el texto">Copy the text</button></p><p class="ms-say" id="pr-say" role="status"></p><p><button type="button" class="pr-clear" id="pr-clear" data-es="Empezar de nuevo">Start again</button></p></aside></div></form>
<section class="ms-next" aria-labelledby="send-h"><h2 id="send-h" data-es="Cómo enviarla">How to send it</h2><div class="aca ms-two pr-two">
<div class="is-real"><h3 data-es="A este archivo">To this archive</h3><p>{es("Copy the text, then paste it into the ", "Copia el texto y pégalo en el ")}<a id="pr-report" href="{root}report.html">{es("report form", "formulario de avisos")}</a>{es(". It needs no account. It holds 5,000 characters. A longer text can go on ", ". No hace falta una cuenta. Admite 5000 caracteres. Un texto más largo puede ir en ")}<a href="https://github.com/joshuadeworden-warthrone/Our-Atrocities/issues/new?template=report-error.yml"{OUT}>GitHub</a>{es(", which is public and needs an account.", ", que es público y requiere una cuenta.")}</p><p>{es("We check it against the sources. Sending it does not mean it will be published.", "La comprobamos con las fuentes. Enviarla no significa que se vaya a publicar.")}</p></div>
<div class="is-real"><h3 data-es="A otro archivo">To another archive</h3><p>{es("A copy of a paper helps most where the paper is kept. Ask its keeper, or work on its own site. ", "La copia de un documento es más útil donde se guarda el documento. Pregunta a quien lo guarda o trabaja en su propio sitio. ")}<a href="{root}missions.html#real">{es("See real projects", "Ver proyectos reales")}</a>.</p></div></div>
<p class="pr-warn">{es("Do you have inside knowledge? Do not put it here. Details that only an insider would know can identify you, even without your name. ", "¿Tienes información interna? No la pongas aquí. Los detalles que solo conoce alguien de dentro pueden identificarte, aunque no des tu nombre. ")}<a href="{root}about.html#speak-up">{es("Read this first", "Lee esto primero")}</a>.</p></section>
<noscript><p>Saving the file needs JavaScript. Without it, use the questions above as a list and write your answers in any program.</p></noscript></main>
''' + tail(ctx, root, ("prepare",))


def home(ctx, d):
    def card(m):
        p = m["_pages"][0]
        return (f'<li class="ms-card" data-lesson-key="mission:{m["id"]}"><a href="missions/{m["id"]}.html"><span class="ms-thumb"><img src="{e_(p["small"])}" width="{p["w"]}" height="{p["h"]}" alt="" loading="lazy"></span><span class="ms-stamp">{es("Practice", "Práctica")}</span>'
                f'<h3 data-es="{e_(m["title"]["es"])}">{e_(m["title"]["en"])}</h3></a>{tag("p", m["line"])}<p class="ms-read">{es(f"About {m['minutes']} minutes", f"Unos {m['minutes']} minutos")}</p></li>')
    title = "Preservation Missions"; desc = "Practice the work that keeps history readable: copy a letter, catalog a document, describe a picture. Then join a real project at an archive."
    return head(ctx, title, desc, "missions.html", "") + f'''<main class="aca ms ms-home" id="main">
<header class="aca-hero"><p class="aca-crumb"><a href="academy.html" data-es="Academia de Alfabetización Histórica">Historical Literacy Academy</a></p><h1 data-es="Misiones de conservación">Preservation Missions</h1>
<p class="aca-lead" data-es="Un documento que nadie puede leer, encontrar ni oír está casi perdido.">A document that no one can read, find or hear is almost lost.</p>
<p class="aca-sub" data-es="Aprende aquí el trabajo que lo evita. Luego hazlo de verdad, en un archivo que lo necesite.">Learn here the work that prevents it. Then do it for real, at an archive that needs it.</p></header>
<section class="ms-two" aria-label="Practice and real projects" data-es-label="Práctica y proyectos reales"><div class="is-practice"><p class="ms-stamp">{es("Practice", "Práctica")}</p><p>{es("Here, on this site. We already know the answer, so you can compare. ", "Aquí, en este sitio. Ya sabemos la respuesta, así que puedes comparar. ")}{NOT_REAL}</p></div>
<div class="is-real"><p class="ms-kind">{es("Real project, run by others", "Proyecto real, dirigido por otros")}</p><p>{es("There, on an archive’s own site. What you do is kept and used. We are not part of these projects and send them nothing.", "Allí, en el sitio del propio archivo. Lo que haces se conserva y se usa. No formamos parte de esos proyectos ni les enviamos nada.")}</p></div></section>
<section aria-labelledby="practice-h" id="practice"><h2 id="practice-h" data-es="Practica aquí">Practice here</h2><ol class="ms-cards">{"".join(card(m) for m in d["practice"])}</ol><div data-learned-box></div>
<p class="aca-small">{es("What you finish is listed in your ", "Lo que terminas aparece en tu ")}<a href="workspace.html#portfolio" data-es="portafolio">portfolio</a>{es(" as practice. It is not a certificate, and it is not a contribution.", " como práctica. No es un certificado ni una contribución.")}</p></section>
<section aria-labelledby="real-h" id="real"><h2 id="real-h" data-es="Ayuda a un archivo de verdad">Help a real archive</h2><p class="aca-small">{es("Each link leaves this site. Rules change, so read the project’s own page before you begin.", "Cada enlace sale de este sitio. Las reglas cambian, así que lee la página del proyecto antes de empezar.")}</p><ul class="ms-list">{"".join(project(x) for x in d["history"])}</ul>
<p>{es("Would you rather watch the sky or the living world? ", "¿Prefieres observar el cielo o la naturaleza? ")}<a href="observatory.html#real-science">{es("Real science projects are in the Observatory", "Los proyectos reales de ciencia están en el Observatorio")}</a>.</p></section>
<section aria-labelledby="us-h"><h2 id="us-h" data-es="Ayuda a este archivo">Help this archive</h2><p>{es("Did you find a mistake in one of our records? ", "¿Encontraste un error en uno de nuestros registros? ")}<a href="report.html">{es("Report it", "Avísanos")}</a>{es(". Corrections are listed on the ", ". Las correcciones figuran en la ")}<a href="corrections.html">{es("corrections page", "página de correcciones")}</a>.</p>
<p>{es("Do you have a source, a transcription or a translation? ", "¿Tienes una fuente, una transcripción o una traducción? ")}<a href="missions/prepare.html">{es("Prepare it as a file", "Prepárala como archivo")}</a>{es(" that you can check and then send yourself.", " que puedes revisar y después enviar tú.")}</p></section></main>
''' + tail(ctx, "")


def write(ctx):
    d = load(); (ROOT / "missions").mkdir(exist_ok=True)
    for m in d["practice"]: (ROOT / "missions" / f'{m["id"]}.html').write_text(practice_page(ctx, m), encoding="utf-8")
    (ROOT / "missions/prepare.html").write_text(prepare_page(ctx, d), encoding="utf-8")
    (ROOT / "missions.html").write_text(home(ctx, d), encoding="utf-8")
    return paths()


def paths(): return ["missions.html", "missions/prepare.html"] + [f'missions/{m["id"]}.html' for m in read("missions.json")["practice"]]


if __name__ == "__main__":
    if "--check" in sys.argv:
        d = load(); print(f'Missions: {len(d["practice"])} for practice, {len(d["history"]) + len(d["science"])} projects run by others')
    else: raise SystemExit("Run scripts/build_pages.py, or this file with --check.")
