"""Write belief.html (Belief & Power) and belief/<tradition>.html, one full profile for each tradition that has been researched.

Everything shown comes from data/belief.json. A profile always has the nine parts in PARTS, in that order, and the build stops if one is
missing, if a citation has no source, or if a linked record does not exist. scripts/build_pages.py runs this.
Rules: docs/evidence-standard.md, section 18. Test: node scripts/test_belief.mjs.
"""
import re, unicodedata
from build_now import ROOT, day, e_, es, read

PARTS = {  # key: name, Spanish, what it covers
    "origins": ("Origins and development", "Orígenes y desarrollo", "The earliest evidence, the founders and the place it began."),
    "scriptures": ("Scriptures and sacred texts", "Escrituras y textos sagrados", "Who wrote them, how they reached us and how readings differ."),
    "beliefs": ("Beliefs and practices", "Creencias y prácticas", "Worship, ritual, moral teaching and variation."),
    "expansion": ("Historical expansion", "Expansión histórica", "Migration, missions, conversion, conquest and exchange."),
    "dark": ("Dark chapters", "Capítulos oscuros", "Persecution, coercion, violence and misconduct."),
    "contributions": ("Contributions to humanity", "Aportes a la humanidad", "Charity, learning, art and reform."),
    "controversies": ("Controversies and contradictions", "Controversias y contradicciones", "Disputed teachings and unresolved evidence."),
    "today": ("Modern-day influence", "Influencia actual", "Followers, politics and freedom of belief."),
    "evidence": ("Evidence and assessment", "Evidencia y evaluación", "What is well proven, what is not, and what we conclude."),
}
ROLES = {  # What part religion played in a dark chapter: label, Spanish, what it means
    "motive": ("Religion was the motive", "La religión fue el motivo", "People acted because of what they believed."),
    "justification": ("Religion was the excuse", "La religión fue la excusa", "The aim was something else, and belief was used to defend it."),
    "both": ("Motive and excuse", "Motivo y excusa", "Belief and another aim, such as conquest, worked together."),
    "context": ("Part of the setting", "Parte del contexto", "Something else drove it, and religious bodies went along or stayed silent."),
    "institution": ("The institution’s failure", "Fallo de la institución", "No belief called for it, but a religious body allowed or hid it."),
}
TIERS = {1: "Primary record", 2: "Investigation or scholarship", 3: "Reference"}
TITLE, DESC = "Belief & Power", "How religious and nonreligious beliefs have shaped civilizations, conflict, compassion and human rights, with a source for every claim."
slug = lambda t: re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFKD", t.replace("’", "").replace("'", "")).encode("ascii", "ignore").decode().lower()).strip("-")  # a dark chapter's own address
small = lambda src: re.sub(r"^(assets/photos/.+)\.webp$", r"\1-small.webp", src)

def curly(node):
    """Straight apostrophes in the data become curly ones on the page. Addresses are left alone."""
    if isinstance(node, dict): return {k: v if k in ("src", "link", "url", "license_url") else curly(v) for k, v in node.items()}
    if isinstance(node, list): return [curly(v) for v in node]
    return re.sub(r"(?<=\w)'(?=\w|\s|$)", "’", node) if isinstance(node, str) and not node.startswith("http") else node

def load():
    data = curly(read("belief.json"))
    records = {ev["id"]: ev for name in ("events.json", "good.json") for ev in read(name)}
    stop = lambda why: (_ for _ in ()).throw(SystemExit(f"data/belief.json: {why}"))
    profiles = {p["id"]: p for p in data["profiles"]}
    for group in data["archive"]:
        for i, _ in group["records"]:
            if i not in records: stop(f"there is no record {i}")
    for s in data["subjects"]:
        for t in s.get("traditions", []):
            if t.get("profile") and t["profile"] not in profiles: stop(f"{t['name']} has no profile {t['profile']}")
    for p in data["profiles"]:
        if [part["id"] for part in p["parts"]] != list(PARTS): stop(f"{p['id']} must have the nine parts, in order")
        text, known = str(p["parts"]), {s["id"] for s in p["sources"]}
        used = set(re.findall(r"\[(s\d+)\]", text))
        if used != known: stop(f"{p['id']}: cited without a source {sorted(used - known)}, never cited {sorted(known - used)}")
        for c in next(part for part in p["parts"] if part["id"] == "dark")["chapters"]:
            if c["role"] not in ROLES: stop(f"{c['title']} has no known role")
            for i in c.get("records", []):
                if i not in records: stop(f"there is no record {i}")
        ids = [*PARTS, *known, "main", "sources"] + [slug(c["title"]) for part in p["parts"] for c in part.get("chapters", [])]
        if len(ids) != len(set(ids)): stop(f"{p['id']}: two chapters share an address")
    return data, records, profiles

def cited(p, text):
    names = {s["id"]: s for s in p["sources"]}
    link = lambda m: f'<a class="bp-ref" href="belief/{p["id"]}.html#{m[1]}" title="{e_(names[m[1]]["publisher"])}: {e_(names[m[1]]["title"])}">{m[1][1:]}</a>'
    # A citation stays on the line with the word it follows.
    return re.sub(r"(\S+)((?:\s*\[s\d+\])+)([.,;]?)", lambda m: f'<span class="bp-cited">{m[1]}{re.sub(r"\s*\[(s\d+)\]", link, m[2])}{m[3]}</span>', e_(text))

def lead(p, text):
    """Contributions and the assessment open each paragraph with a short name for it: "Learning. Europe's ..." """
    head, rest = text.split(". ", 1)
    return f"<p><b>{e_(head)}.</b> {cited(p, rest)}</p>"

review = lambda ev: "" if ev.get("status") == "published" else f' <span class="now-review" title="We are still checking this record">{es("Under review", "En revisión")}</span>'
by = lambda m: f'<a href="{e_(m["link"])}" target="_blank" rel="noopener">{e_(m["credit"])}</a>, ' + (f'<a href="{m["license_url"]}" target="_blank" rel="noopener">{m["license"]}</a>' if m["license_url"] else m["license"])
PHOTOS = read("photos.json")
def shape(m):
    """The photo's width over its height. The page keeps room for it, so a link to a chapter still lands there once photos load."""
    p = PHOTOS.get(m["src"]) or {}
    return f';--r:{p["w"] / p["h"]:.4f}' if p.get("w") and p.get("h") else ""
image = lambda m, src=None, more=' loading="lazy"': f'<img src="{e_(src or m["src"])}" alt="{e_(m["alt"])}" style="object-position:{m["focus"]}{shape(m)}"{more}>'
outside = lambda s: f'<a class="now-source" href="{e_(s["url"])}" target="_blank" rel="noopener" title="{e_(s["title"])}">{e_(s["publisher"])}</a>'

def shell(title, desc, header, seo, version, body, scripts, root=""):
    v = f"?v={version}"
    base = f'<base href="{root}">' if root else ""
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8">{base}<meta name="viewport" content="width=device-width,initial-scale=1"><title>{e_(title)} | Our Atrocities</title><meta name="description" content="{e_(desc)}">
{seo}
<link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png"><link rel="stylesheet" href="assets/css/research.css{v}"><link rel="stylesheet" href="assets/css/now.css{v}"><link rel="stylesheet" href="assets/css/belief.css{v}"></head>
<body><!-- Written by scripts/build_belief.py from data/belief.json. Do not edit by hand. -->{body}<footer class="footer"><span>Our Atrocities · Independent, evidence-led public archive</span><nav aria-label="Footer"><a href="methodology.html">Methodology</a><a href="transparency.html">Transparency</a><a href="research.html">Research sources</a><a href="about.html#support">Support</a><a href="report.html">Report a mistake</a><a href="corrections.html">Corrections</a></nav></footer>{"".join(f'<script defer src="assets/js/{s}.js{v}"></script>' for s in scripts)}</body></html>
"""

LANGUAGE = '<label class="now-language">Language / Idioma <select id="now-language"><option value="en">English</option><option value="es">Español</option></select></label>'

def main_page(data, records, profiles, header, seo, version):
    hero, first = data["hero"], data["profiles"][0]
    subjects = []
    for s in data["subjects"]:
        if "groups" in s:
            names = '<dl class="bp-peoples">' + "".join(f'<div><dt>{es(a, b)}</dt><dd>{", ".join(map(e_, who))}</dd></div>' for a, b, who in s["groups"]) + "</dl>"
        else:
            names = '<ul class="bp-names">' + "".join(f'<li><a href="belief/{t["profile"]}.html">{e_(t["name"])}</a></li>' if t.get("profile") else f'<li>{e_(t["name"])}</li>' for t in s["traditions"]) + "</ul>"
        m = s["photo"]
        subjects.append(f'<li id="{s["id"]}"><figure>{image(m, small(m["src"]))}</figure><div><h3>{es(s["name"], s["es"])}</h3>{names}<p>{es(s["text"], s["text_es"])}</p><p class="now-credit">{e_(m["caption"])} {by(m)}</p></div></li>')
    parts = "".join(f'<li><a href="belief/{first["id"]}.html#{k}">{es(a, b)}</a><span>{c}</span></li>' for k, (a, b, c) in PARTS.items())
    archive = "".join(f'<div><h3>{es(g["name"], g["es"])}</h3><p>{es(g["text"], g["text_es"])}</p><ul>' + "".join(f'<li><a href="events/{i}.html">{e_(records[i]["title"])}</a>{review(records[i])}<span>{e_(line)}</span></li>' for i, line in g["records"]) + "</ul></div>" for g in data["archive"])
    world, harassed = data["world"], data["world"]["harassed"]
    share = lambda n: f"{n:g}%"
    band = "".join(f'<li style="--n:{n}"{"" if n > 10 else " class=is-thin"}><b>{share(n)}</b><span>{es(a, b)}</span></li>' for a, b, n in world["rows"])
    thin = "".join(f"<li><b>{share(n)}</b> {es(a, b)}</li>" for a, b, n in world["rows"] if n <= 10)
    bars = "".join(f'<li><span>{es(a, b)}</span><i style="--n:{n / harassed["of"]:.4f}"></i><b>{n}</b></li>' for a, b, n in harassed["rows"])
    nxt = "".join(f"<li><h3>{es(a, b)}</h3><p>{e_(c)}</p></li>" for a, b, c in data["next"])
    look = "".join(f'<li><h3><a href="{e_(u)}" target="_blank" rel="noopener">{e_(a)}</a></h3><p class="now-place">{e_(who)}</p><p>{e_(text)}</p></li>' for a, who, text, u in data["look"])
    m = first["photo"]
    body = f"""<a class="skip" href="#main">Skip to content</a>{header}
<main class="now-page bp-page" id="main">
<section class="bp-hero" aria-labelledby="bp-title">{image(hero, "assets/img/belief-hero.webp", ' fetchpriority="high"')}
<div class="bp-intro"><h1 id="bp-title" data-es="Creencia y poder">Belief &amp; Power</h1><p class="bp-line" data-es="Fe · Civilización · Conflicto · Humanidad">Faith · Civilization · Conflict · Humanity</p>
<p class="now-lede" data-es="Las creencias de la humanidad, las instituciones que crearon y las consecuencias que dejaron.">Humanity’s beliefs, the institutions they created, and the consequences they left behind.</p></div>
<p class="bp-caption">{e_(hero["caption"])} {es("Source:", "Fuente:")} {outside(data["hero_source"])}. {es("Photo:", "Foto:")} {by(hero)}</p></section>
<section class="bp-rule" aria-label="Our rule"><p data-es="La evidencia por encima de la lealtad. Cada tradición, religiosa o no, se estudia con las mismas nueve preguntas. Contamos sus peores capítulos y a quienes, dentro de ella, se opusieron.">Evidence above allegiance. Every tradition, religious or not, is studied in the same nine parts. We tell its worst chapters, and we tell who inside it stood against them.</p></section>
<section class="bp-subjects" aria-labelledby="subjects-h"><header><h2 id="subjects-h" data-es="Once colecciones">Eleven collections</h2><p data-es="Los nombres subrayados ya tienen un perfil completo. Los demás están por escribir.">Underlined names have a full profile. The others are still to be written.</p></header><ul>{"".join(subjects)}</ul></section>
<section class="bp-first" aria-labelledby="first-h"><figure>{image(m)}<figcaption>{e_(m["caption"])} {by(m)}</figcaption></figure>
<div><h2 id="first-h"><a href="belief/{first["id"]}.html">{es(first["name"], first["es"])}</a></h2><p class="bp-kind">{es("The first full profile", "El primer perfil completo")}{review(first)}</p><p class="now-lede">{e_(first["lede"])}</p><p>{e_(first["why"])}</p><ol>{parts}</ol><a class="btn" href="belief/{first["id"]}.html" data-es="Leer el perfil">Read the profile</a></div></section>
<section class="bp-archive" aria-labelledby="archive-h"><header><h2 id="archive-h" data-es="Ya en el archivo">Already in the archive</h2><p data-es="Registros en los que la creencia tuvo un papel.">Records where belief played a part.</p></header><div>{archive}</div></section>
<section class="bp-world" aria-labelledby="world-h"><header><h2 id="world-h" data-es="En qué creía el mundo en {world["year"]}">What the world believed in {world["year"]}</h2><p data-es="Porcentaje de la población mundial.">Share of the world’s people.</p></header><ol class="bp-band">{band}</ol><ul class="bp-small" aria-hidden="true">{thin}</ul>
<p class="now-from">{es("These are estimates of how people identify, not of how they live or what they do. “No religion” includes atheists, agnostics and people who say “nothing in particular.”", "Son estimaciones de cómo se identifica la gente, no de cómo vive.")} {es("Source:", "Fuente:")} {outside(world["source"])}</p>
<div class="bp-harassed"><div><h3 data-es="Dónde sufrió acoso cada grupo">Where each group was harassed</h3><p>Countries and territories, of the {harassed["of"]} studied, where a government or other people harassed members of the group in {harassed["year"]}. One reported case is enough to count a country, so this shows how widespread harassment was. It does not show how severe it was, or who suffered most.</p><p class="now-from">{es("Source:", "Fuente:")} {outside(harassed["source"])}</p></div><ol>{bars}</ol></div></section>
<section class="bp-next" aria-labelledby="next-h"><header><h2 id="next-h" data-es="Lo que sigue">What comes next</h2><p data-es="En este orden.">In this order.</p></header><ol>{nxt}</ol></section>
<section class="bp-look" aria-labelledby="look-h"><h2 id="look-h" data-es="Dónde investigamos">Where we look</h2><ul>{look}</ul></section>
<section class="now-how" aria-labelledby="how-h"><h2 id="how-h" data-es="Cómo se mantiene esta página">How this page is kept</h2>
<div><p>We do not decide whether a god exists, and we give no religion a score. We judge what named people and institutions did, in a place and a time, and we say whether belief was the motive, the excuse or only part of the setting.</p><p>That people believed in something is not evidence that it was true. A supernatural claim that can be tested belongs with our <a href="index.html?category=claims">Claims</a>.</p></div>
<div><p>A profile stays under review until every sentence has been checked against its source.</p><p><a href="report.html">Report a mistake</a> <a href="corrections.html">See our corrections</a> <a href="methodology.html">How we check records</a></p>{LANGUAGE}</div></section>
</main>"""
    return shell(TITLE, DESC, header, seo, version, body, ["research-tools", "theia", "belief", "shared-navigation"])

def profile_page(p, subject, records, header, seo, version):
    out = []
    here = f"belief/{p['id']}.html"
    for part in p["parts"]:
        k = part["id"]; name, spanish, _ = PARTS[k]
        inner = "".join((lead(p, t) if k in ("contributions", "evidence") else f"<p>{cited(p, t)}</p>") for t in part.get("blocks", []))
        if part.get("figure"):
            m = part["figure"]
            inner = f'<figure class="bp-figure">{image(m)}<figcaption>{e_(m["caption"])} {by(m)}</figcaption></figure>' + inner
        for c in part.get("chapters", []):
            label, label_es, _ = ROLES[c["role"]]
            m = c.get("figure")
            inner += (f'<article class="bp-chapter" id="{slug(c["title"])}"><p class="bp-when">{e_(c["when"])}</p><h3>{e_(c["title"])}</h3>' + "".join(f"<p>{cited(p, t)}</p>" for t in c["text"])
                      + (f'<figure class="bp-figure">{image(m)}<figcaption>{e_(m["caption"])} {by(m)}</figcaption></figure>' if m else "")
                      + f'<div class="bp-sides"><div class="bp-role is-{c["role"]}"><h4>{es(label, label_es)}</h4><p>{e_(c["why"])}</p></div>'
                      + (f'<div class="bp-against"><h4>{es("Who stood against it", "Quién se opuso")}</h4><p>{cited(p, c["against"])}</p></div>' if c.get("against") else "") + "</div>"
                      + (f'<p class="bp-records">{es("In the archive:", "En el archivo:")} ' + ", ".join(f'<a href="events/{i}.html">{e_(records[i]["title"])}</a>{review(records[i])}' for i in c["records"]) + "</p>" if c.get("records") else "") + "</article>")
        for q, a in part.get("questions", []): inner += f"<div class=\"bp-question\"><h3>{e_(q)}</h3><p>{cited(p, a)}</p></div>"
        if k == "dark": inner = f'<p class="bp-key">{es("After each chapter we give our own reading of what part religion played, and name people of the same faith who objected, where we have found them.", "Tras cada capítulo damos nuestra lectura del papel de la religión y nombramos a creyentes que se opusieron, si los hemos hallado.")}</p>' + inner
        out.append(f'<section id="{k}" aria-labelledby="{k}-h"><h2 id="{k}-h">{es(name, spanish)}</h2>{inner}</section>')
    index = "".join(f'<li><a href="{here}#{k}">{es(a, b)}</a></li>' for k, (a, b, _) in PARTS.items())
    sources = "".join(f'<li id="{s["id"]}" value="{s["id"][1:]}"><a href="{e_(s["url"])}" target="_blank" rel="noopener">{e_(s["title"])}</a><span>{e_(s["publisher"])}. {TIERS[s["tier"]]}</span></li>' for s in p["sources"])
    m = p["photo"]
    body = f"""<a class="skip" href="{here}#main">Skip to content</a>{header}
<main class="now-page bp-profile" id="main"><header>{image(m, None, ' fetchpriority="high"')}<div><a class="bp-back" href="belief.html#{subject["id"]}">{es("Belief &amp; Power", "Creencia y poder")}: {es(subject["name"], subject["es"])}</a><h1>{es(p["name"], p["es"])}</h1><p class="now-lede">{e_(p["lede"])}</p><p class="bp-state">{"" if p["status"] == "published" else f'<b>{es("Under review.", "En revisión.")}</b> {es("We are still checking every sentence.", "Aún comprobamos cada frase.")} '}{es("Sources opened", "Fuentes abiertas")} {day(p["checked"])}.</p></div><p class="bp-caption">{e_(m["caption"])} {by(m)}</p></header>
<div class="bp-body"><nav class="bp-index" aria-label="The nine parts"><details open><summary>{es("The nine parts", "Las nueve partes")}</summary><ol>{index}</ol></details></nav>
<div class="bp-text">{"".join(out)}<section class="bp-sources" id="sources" aria-labelledby="sources-h"><h2 id="sources-h" data-es="Compruébelo usted">Check for yourself</h2><ol>{sources}</ol><p><a href="report.html">Report a mistake</a></p>{LANGUAGE}</section></div></div></main>"""
    return shell(p["name"] + ", in nine parts", p["lede"], header, seo, version, body, ["research-tools", "belief", "shared-navigation"], "../")

def search_index():
    """What the site's search needs to find a profile, or one dark chapter of it. scripts/build_theia_index.py stores this.

    A chapter marked own_record is about an event the archive already has a full record of. A search for that event finds the
    record, and does not put a religion's name beside it."""
    out = []
    for p in curly(read("belief.json"))["profiles"]:
        here = f"belief/{p['id']}.html"
        out.append({"name": p["name"], "url": here, "find": f'{p["es"]} {p.get("find", "")}', "note": "A full profile in nine parts"})
        out += [{"name": c["title"], "url": f"{here}#{slug(c['title'])}", "find": p["name"], "note": f'{p["name"]}, {c["when"][0].lower() + c["when"][1:]}'} for part in p["parts"] for c in part.get("chapters", []) if not c.get("own_record")]
    return out

def write(header, seo, version):
    """seo(title, desc, path) writes the preview tags. Returns the paths written, for the sitemap."""
    data, records, profiles = load()
    (ROOT / "belief.html").write_text(main_page(data, records, profiles, header, seo(TITLE, DESC, "belief.html"), version), encoding="utf-8")
    out = ROOT / "belief"; out.mkdir(exist_ok=True)
    for old in out.glob("*.html"):
        if old.stem not in profiles: old.unlink()
    subjects = {s["id"]: s for s in data["subjects"]}
    for i, p in profiles.items():
        path = f"belief/{i}.html"
        (ROOT / path).write_text(profile_page(p, subjects[p["subject"]], records, header, seo(p["name"], p["lede"], path), version), encoding="utf-8")
    return ["belief.html"] + [f"belief/{i}.html" for i in profiles]
