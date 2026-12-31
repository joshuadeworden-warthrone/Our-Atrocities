"""The two reading rooms of the Sanctuary, as pages of their own: sanctuary-texts.html and sanctuary-manuscripts.html. Called by build_sanctuary.py.

Nothing is written here a second time. The sacred texts come from data/sanctuary-practices.json (what each tradition reads, and the passages our practices quote) and data/sanctuary-iching.json,
the old books from data/books/. Both rooms can be read without entering the 3D room, without scripts, and keep nothing about the reader.
"""
import hashlib, re
from build_now import ROOT, e_, es, read
from build_belief import LANGUAGE, shell

TEXTS = ("Sacred texts", "What seventeen traditions read, recite or keep in speech, with short passages, their sources, and the whole I Ching in James Legge’s translation of 1882.", "sanctuary-texts.html")
BOOKS = ("Old books and manuscripts", "Three old books of magic, page by page: the page itself, what is printed on it, what it means in plain words, and who wrote it as far as anyone knows.", "sanctuary-manuscripts.html")
RECORD = {"title": ("Full title", "Título completo"), "author": ("Who it names as its author", "A quién nombra como autor"), "certain": ("Who wrote it, as far as we know", "Quién lo escribió, hasta donde sabemos"), "written": ("When it was written", "Cuándo se escribió"), "printed": ("When it was printed", "Cuándo se imprimió"), "earliest": ("Oldest copy known", "La copia más antigua que se conoce"), "language": ("Language and translator", "Lengua y traductor"), "origin": ("Where it comes from", "De dónde viene"), "matters": ("Why it matters", "Por qué importa"), "context": ("Its time", "Su época"), "pictures": ("Its pictures", "Sus imágenes"), "copy": ("The copy shown here", "El ejemplar que se muestra"), "disputes": ("What is disputed", "Qué se discute"), "evidence": ("How good the evidence is", "Qué valor tiene como prueba"), "rights": ("Rights", "Derechos")}
KIND = {"text": ("printed page", "página impresa"), "plate": ("page with pictures", "página con imágenes"), "hand": ("written by hand", "escrita a mano")}

two = lambda pair: es(e_(pair[0]), pair[1])
link = lambda href, en, es_: f'<a href="{e_(href)}">{es(en, es_)}</a>'
out = lambda s: f'<a href="{e_(s[2])}" target="_blank" rel="noopener">{e_(s[0])}</a>, {e_(s[1])}'

def page(which, name, seo, header, version, body, picture):
    title, desc, path = which
    css = ROOT / "assets/css/sanctuary-rooms.css"; v = hashlib.sha256(css.read_bytes()).hexdigest()[:10]
    html = shell(title, desc, header, seo(title, desc, path), version, f"""{header}
<main class="now-page sr-page" id="main">
<nav class="sr-up" aria-label="Where you are">{link("sanctuary.html", "The Sanctuary", "El Santuario")}</nav>
{body}
<section class="sr-end"><h2>{es("Keep reading", "Seguir leyendo")}</h2><p>{name} {link("sanctuary.html#library", "The Sanctuary’s library", "La biblioteca del Santuario")} {link("belief.html", "Belief & Power", "Creencia y poder")} {link("report.html", "Report a mistake", "Avisar de un error")}</p></section>
</main>""", ["research-tools", "belief", "shared-navigation"])
    html = html.replace("</head>", f'<link rel="stylesheet" href="assets/css/sanctuary-rooms.css?v={v}"></head>', 1).replace("scripts/build_belief.py from data/belief.json", "scripts/build_sanctuary_rooms.py")
    (ROOT / path).write_text(html, encoding="utf-8")

def texts(practices, spanish, iching, header, seo, version):
    rows, jump = [], []
    for t in practices["traditions"]:
        own = t["text"]["texts"]; used = sorted({int(n) for n in re.findall(r"\[(\d+)\]", own)}); told = spanish.get(own)
        if not told: raise SystemExit(f"build_sanctuary_rooms.py: no Spanish for the texts of {t['id']}")
        quotes = [(s["quote"], s["by"], r) for r in practices["rituals"] if r["for"] == t["id"] for s in r["steps"] if s.get("quote")]
        passages = "".join(f'<figure><blockquote lang="en"><p>{e_(q)}</p></blockquote><figcaption>{e_(by)}. {es("Quoted in our practice", "Citado en nuestra práctica")} <a href="sanctuary.html#practice={r["id"]}">{es(e_(r["title"]), r["es"] if isinstance(r["es"], str) else r["title"])}</a></figcaption></figure>' for q, by, r in quotes)
        listed = "".join("<li value=%d><span>%s</span></li>" % (n, out(t["sources"][n - 1])) for n in used)
        sources = f'<ol class="sr-from">{listed}</ol>' if used else ""
        more = " ".join([link(f"sanctuary.html#about-{t['id']}", "The whole entry", "La entrada completa"), *(f'<a href="{e_(u)}">{es("Its history on this site", "Su historia en este sitio")}</a>' for u, _ in t["links"][:1])])
        rows.append(f'<article id="{t["id"]}"><h2>{es(e_(t["name"]), t["es"])}</h2><div><p>{es(e_(own), told)}</p>{passages}{sources}<p class="sr-more">{more}</p></div></article>'); jump.append(f'<a href="#{t["id"]}">{es(e_(t["name"]), t["es"])}</a>')
    figures = "".join(f'<details id="hexagram-{i}"><summary><span aria-hidden="true">{chr(0x4DBF + i)}</span> {i}. {es(e_(h["name"]), h["es"])} <small lang="zh">{h["zh"]}</small> <small>{e_(h["py"])}</small></summary><div lang="en"><p>{e_(h["judgment"])}</p><ol>{"".join(f"<li>{e_(x)}</li>" for x in h["text"])}</ol></div></details>' for i, h in enumerate(iching["hexagrams"], 1))
    body = f"""<header class="sr-head"><h1>{es("Sacred texts", "Textos sagrados")}</h1><p>{es("What people of different traditions read, recite, or keep in speech alone. This room is for reading. Nothing here is a practice, and you do not have to enter the Sanctuary.", "Lo que la gente de distintas tradiciones lee, recita o guarda solo en la palabra hablada. Esta sala es para leer. Nada de lo que hay aquí es una práctica, y no hace falta entrar en el Santuario.")}</p>
<p>{es("We quote only passages that we could check, and say whose translation it is. For the whole of a scripture, follow the source. Not every tradition has a book, and some teachings are not ours to print. No one from these communities has checked our words yet, so this page is under review.", "Citamos solo pasajes que pudimos comprobar y decimos de quién es la traducción. Para leer una escritura completa, sigue la fuente. No toda tradición tiene un libro, y algunas enseñanzas no nos corresponde imprimirlas. Nadie de estas comunidades ha comprobado aún nuestras palabras, así que esta página está en revisión.")}</p>
<nav class="sr-jump" aria-label="Traditions">{"".join(jump)}<a href="#iching">{es("The I Ching, complete", "El I Ching, completo")}</a></nav></header>
<section class="sr-list">{"".join(rows)}</section>
<section class="sr-iching" id="iching"><h2>{es("The I Ching, complete", "El I Ching, completo")}</h2><p>{es("The 64 figures with the judgment of each and the words for its lines, from the bottom up, as James Legge put them into English in 1882. His words in brackets are his own additions. The names in English are ours.", "Las 64 figuras con el dictamen de cada una y las palabras de sus líneas, de abajo arriba, tal como James Legge las puso en inglés en 1882. Las palabras entre paréntesis las añadió él. Los nombres en español son nuestros, y el texto está solo en inglés.")} {link("sanctuary.html#about-sign-iching", "Where the book comes from", "De dónde viene el libro")}</p>{figures}</section>"""
    page(TEXTS, link("sanctuary-manuscripts.html", "Old books and manuscripts", "Libros antiguos y manuscritos"), seo, header, version, body, None)

def books(shelf, header, seo, version):
    rows, jump = [], []
    for b in shelf:
        record = "".join(f"<div><dt>{es(*RECORD[k])}</dt><dd>{two(b['record'][k])}</dd></div>" for k in RECORD)
        leaves = []
        for p in b["pages"]:
            src = f"assets/sanctuary/books/{b['id']}-{p['n']}"
            said = "".join(f'<p dir="auto">{e_(x)}</p>' for x in p["text"]).replace("\n", "<br>")
            notes = "".join(f"<li>{two(n[2])}</li>" for n in p.get("notes") or []); words = "".join(f"<div><dt>{two(w)}</dt><dd>{two(m)}</dd></div>" for w, m in p.get("words") or [])
            leaves.append(f'<article id="{b["id"]}-{p["n"]}"><h3>{two(p["name"])} <small>{two(p["printed"])}, {es(*KIND[p["kind"]])}</small></h3><div class="sr-leaf"><a href="{src}.webp"><img src="{src}-small.webp" alt="{e_(p["alt"][0])}" loading="lazy" decoding="async"></a><div>'
                f'<h4>{es("In plain words", "En palabras sencillas")}</h4>{"".join(f"<p>{two(x)}</p>" for x in p["plain"])}'
                f'<details><summary>{es("What is written by hand there" if p["kind"] == "hand" else "What is printed there" if not p.get("partial") else "Part of what is printed there", "Lo que hay escrito a mano" if p["kind"] == "hand" else "Lo que está impreso ahí" if not p.get("partial") else "Parte de lo que está impreso ahí")}</summary><div class="sr-said" lang="{p["lang"]}">{said}</div></details>'
                + (f'<details><summary>{es("What to look at", "En qué fijarse")}</summary><ul>{notes}</ul></details>' if notes else "") + (f'<details><summary>{es("Old words", "Palabras antiguas")}</summary><dl>{words}</dl></details>' if words else "") + "</div></div></article>")
        sources = "".join(f'<li><a href="{e_(s["url"])}" target="_blank" rel="noopener">{e_(s["title"])}</a>, {e_(s["who"])}</li>' for s in b["sources"])
        whole = es(f"Look through all {b['count']} pictures of this book", f"Mirar las {b['count']} imágenes de este libro")
        rows.append(f'<section class="sr-book" id="{b["id"]}"><header><h2>{two(b["title"])}</h2><p><b>{two(b["by"])}, {b["year"]}.</b> {two(b["line"])}</p><p><a class="sr-whole" href="sanctuary.html#book={b["id"]}">{whole}</a></p></header><details><summary>{es("About this book", "Sobre este libro")}</summary><dl class="sr-record">{record}</dl><h3>{es("Sources", "Fuentes")}</h3><ol class="sr-from">{sources}</ol></details>{"".join(leaves)}</section>')
        jump.append(f'<a href="#{b["id"]}">{two(b["title"])} <small>{b["year"]}</small></a>')
    n = sum(len(b["pages"]) for b in shelf)
    body = f"""<header class="sr-head"><h1>{es("Old books and manuscripts", "Libros antiguos y manuscritos")}</h1><p>{es(f"Three printed books of magic from 1651, 1801 and 1889, with {n} of their pages copied out and explained. One of those pages was written by hand by someone who owned the book. We have no whole handwritten book yet.", f"Tres libros de magia impresos en 1651, 1801 y 1889, con {n} de sus páginas transcritas y explicadas. Una de esas páginas la escribió a mano alguien que tuvo el libro. Todavía no tenemos ningún libro manuscrito completo.")}</p>
<p>{es("These books are here as history. That someone printed a thing does not make it true, and we do not recommend trying what they describe. No scholar of these books has checked our words yet.", "Estos libros están aquí como historia. Que alguien imprimiera algo no lo hace cierto, y no recomendamos probar lo que describen. Ningún especialista en estos libros ha comprobado aún nuestras palabras.")}</p><nav class="sr-jump" aria-label="Books">{"".join(jump)}</nav></header>
{"".join(rows)}"""
    page(BOOKS, link("sanctuary-texts.html", "Sacred texts", "Textos sagrados"), seo, header, version, body, None)

def write(practices, shelf, header, seo, version):
    texts(practices, read("sanctuary-es.json"), read("sanctuary-iching.json"), header, seo, version); books(shelf, header, seo, version)
