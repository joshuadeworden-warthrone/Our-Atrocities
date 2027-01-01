// The body of every record page (events/<id>.html), written with the same code the Atlas uses to show a story (assets/js/story.js).
// scripts/build_pages.py runs this and adds the page around it. It prints JSON: {id: html}.
import {readFileSync, existsSync} from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {verifyPanel} from './verify_panel.mjs';
const root = new URL('../', import.meta.url), read = p => readFileSync(new URL(p, root), 'utf8');
const data = (name, none) => existsSync(new URL(`data/${name}.json`, root)) ? JSON.parse(read(`data/${name}.json`)) : none;
const page = vm.createContext({});
page.window = page;
for (const f of ['type-icons', 'atlas-ux', 'research-tools', 'accountability', 'classification', 'story']) vm.runInContext(read(`assets/js/${f}.js`), page, {filename: f});
const {OAStory: Story, OAResearch: Research, OAClasses: Classes} = page, {esc} = Story;

// A line icon from the site's one set (data/icons.json, docs/icons.md).
const iconSet = createHash('sha1').update(readFileSync(new URL('data/icons.json', root))).digest('hex').slice(0, 8);
const ico = name => `<svg class="ico" aria-hidden="true"><use href="assets/img/icons.svg?v=${iconSet}#${name}"/></svg>`;

const events = Story.merge(data('events'), data('expansion', []), data('good', null), data('current-patches', null));
// Main claims with their own ratings (data/evidence/<id>.json, evidence standard section 23) are written into the page itself.
for (const e of events) {
  if (!e.claim_ratings) continue;
  const proof = data(`evidence/${e.id}`, null);
  if (proof && Array.isArray(proof.key_claims)) { e.key_claims = proof.key_claims; e.key_claims_checked = proof.checked; }
}
const people = data('people', {people: []}).people, media = data('media', {}).events || {}, learning = data('learning', {}).events || {};
const portraits = data('portraits', {}), photoFiles = data('photos', {}), near = data('web-near', {near: {}, webs: {}});
const base = (data('site', {}).base_url || '').replace(/\/*$/, '/');
people.forEach(p => { if (portraits[p.id]) p.portrait = portraits[p.id]; });
const S = Story.create({events, people, media, learning, page: true, base});

const COVERT = ['covert-program', 'covert-intervention', 'human-experimentation', 'concealment', 'criminal-case'];
// The same five groups as the buttons above the Vault's results.
function section(e) {
  if (Story.isTheory(e)) return ['claims', 'Claims Observatory'];
  if (Story.isGood(e)) return ['good', 'Acts of Humanity'];
  if ([e.type.primary, ...(e.type.secondary || [])].some(t => COVERT.includes(t)) || e.corporate || e.theory) return ['covert', 'Secrets Exposed'];
  return ['history', 'History'];
}
// The specific acts a record documents. Allegations are never listed among them.
function acts(e) {
  const done = Classes.conductList(e), said = Classes.conductList(e, true);
  return (done.length ? esc(done.join('; ')) : said.length ? 'None established' : 'None listed') + (said.length ? `<span class="record-hint">Alleged, not established: ${esc(said.join('; '))}</span>` : '');
}
const plain = html => html.replace(/<[^>]*>/g, '').trim();
const fact = (name, value, cls) => value ? `<div${cls ? ` class="${cls}"` : ''}><dt>${name}</dt><dd>${value}</dd></div>` : '';

// The records that share one timeline, map and chart (gaza-timeline.html). On these, every passage with a number says when its sources were last read.
const shared = data('gaza-timeline', {records: [], number_dates: {}});
const day = iso => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', {year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC'});
function checkedLine(dates) {
  const d = [...new Set(dates.filter(Boolean))].sort();
  return d.length ? `Numbers last checked ${day(d[0])}${d.length > 1 ? ` to ${day(d[d.length - 1])}` : ''}` : '';
}
function withDates(e, html) {
  const read = Object.fromEntries((e.sources || []).map(s => [`src-${e.id}-${s.id}`, s.checked]));
  return html.replace(/<(p|li|blockquote)( [^>]*)?>((?:(?!<\/?(?:p|li|blockquote|ol|ul)[ >]).)*)<\/\1>/gs, (all, tag, attrs = '', text) => {
    const refs = [...text.matchAll(/data-source-ref="([^"]+)"/g)].map(m => read[m[1]]);
    if (!refs.length || !/\d/.test(text.replace(/<a [^>]*class="ref".*?<\/a>/gs, '').replace(/<cite>.*?<\/cite>/gs, '').replace(/<[^>]*>/g, ''))) return all;
    return `<${tag}${attrs}>${text}<small class="num-checked">${checkedLine(refs)}</small></${tag}>`;
  });
}
function timelineBox(e) {
  return `<nav class="record-timeline" aria-label="Shared timeline"><b>One story across four records</b><ol>` +
    shared.records.map(r => `<li>${r.id === e.id ? `<span aria-current="page">${esc(r.short)}</span>` : `<a href="events/${esc(r.id)}.html">${esc(r.short)}</a>`}</li>`).join('') +
    `</ol><a class="record-timeline-go" href="gaza-timeline.html">See the shared timeline, map and yearly chart</a></nav>`;
}

// Gives each heading an address (#what-happened) and lists it for the menu, with the number of sources that section cites.
function sections(html, menu, used) {
  return html.split(/(?=<h3>)/).map(part => {
    const m = /^<h3>(.*?)<\/h3>/.exec(part);
    if (!m) return part;
    const text = plain(m[1]), slug = text.toLowerCase().replace(/&[^;]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
    let id = slug, n = 2;
    while (used.has(id)) id = `${slug}-${n++}`;
    used.add(id);
    menu.push([id, m[1], new Set([...part.matchAll(/data-source-ref="([^"]+)"/g)].map(x => x[1])).size]);
    return part.replace('<h3>', `<h3 id="${id}" tabindex="-1">`);
  }).join('');
}

function photo(e) {
  const m = (media[e.id] || [])[0];
  if (!m) return '';
  // Our own copy (scripts/build_photos.py). Phones get the small one.
  const own = photoFiles[m.src];
  const src = own ? `src="${esc(m.src)}" srcset="${esc(m.src.replace('.webp', '-small.webp'))} ${Math.round(own.w * Math.min(1, 640 / own.w, 1280 / own.h))}w, ${esc(m.src)} ${own.w}w" sizes="100vw" width="${own.w}" height="${own.h}" fetchpriority="high"` : `src="${esc(m.src)}" referrerpolicy="no-referrer" fetchpriority="high"`;
  return `<figure class="record-photo"><img ${src} alt="${esc(m.alt || '')}" onerror="var h=this.closest('header');if(h)h.classList.remove('has-photo');this.closest('figure').remove()"><figcaption>${esc(m.caption || '')} <a href="${esc(m.link)}" target="_blank" rel="noopener">${esc(m.credit || 'Source')}</a></figcaption></figure>`;
}

const sources_checked = e => ((e.sources || []).find(s => s.id === shared.number_dates[e.id]) || {}).checked;

function render(e) {
  const good = Story.isGood(e), parts = S.storyParts(e), [cat, catName] = section(e);
  const inShared = shared.records.some(r => r.id === e.id);
  if (inShared) for (const k of ['intro', 'body']) parts[k] = withDates(e, parts[k]);
  const killedRead = inShared && sources_checked(e);
  const parent = e.parent && events.find(x => x.id === e.parent), sources = e.sources || [], place = Research.precision(e), web = near.near[e.id];
  const killed = Story.killedText(e), helped = good && Story.amountText(e.scale && e.scale.affected);
  const primary = sources.filter(s => s.tier === 1).length, archived = sources.filter(s => s.archived_url).length;
  const menu = [], used = new Set(['main', 'story', 'record-data', 'verify', 'verify-title']);
  const intro = sections(parts.intro, menu, used), body = sections(parts.body, menu, used), list = sections(parts.sources, menu, used), next = [];
  let links = parts.links;
  // The small web is drawn by event-web.js. Leave it out, with its menu line and button, where there is nothing to draw.
  if (!web) links = links.replace(/<div class="oa-mini-web"[^>]*><\/div>/, '');
  const more = sections(links, next, used).replace('<div class="oa-mini-web"', '<div id="how-this-connects" tabindex="-1" class="oa-mini-web"') + sections(parts.learn, next, used);
  if (web && more.includes('id="how-this-connects"')) next.splice(next.length - (parts.learn ? 1 : 0), 0, ['how-this-connects', 'How this connects', 0]);
  const here = `events/${esc(e.id)}.html`;
  const classesLink = `<a class="record-hint" href="${here}#how-this-record-is-classified">See the words behind each label</a>`;
  const line = ([id, text, n]) => `<li><a href="${here}#${id}"><span>${text}</span>${n ? `<small>${n} ${n === 1 ? 'source' : 'sources'}</small>` : ''}</a></li>`;
  const keep = {id: e.id, came_out: e.came_out, learning: learning[e.id], card: S.eventCardData(e)};
  if (e.claim_evidence) Object.assign(keep, {title: e.title, claim_evidence: true, sections: e.sections, sources});
  const note = e.content_warning;
  const webLink = web && `web.html#node=${encodeURIComponent(e.id)}`;

  let h = `<nav class="record-crumbs" aria-label="Breadcrumb"><a id="record-back" class="record-back" href="index.html" hidden><span aria-hidden="true">←</span> <span>Back to results</span></a>` +
    `<ol><li><a href="index.html">Evidence Vault</a></li><li><a href="index.html?category=${cat}">${catName}</a></li></ol>` +
    `<form class="record-search" action="index.html" role="search"><label class="oa-visually-hidden" for="record-q">Ask Theia: search the Evidence Vault</label><span class="theia-input-wrap"><span class="theia-eye" aria-hidden="true"></span><input id="record-q" type="search" name="q" placeholder="Search the Evidence Vault…" autocomplete="off"></span><button type="submit">Search</button></form></nav>` +
    `<script>window.OARecordBack&&OARecordBack()</script>` +
    `<article id="story" class="story record${note ? ' is-noted' : ''}" data-story="${esc(e.id)}">` +
    (note ? `<script>window.OARecordNote&&OARecordNote()</script>` : '');
  // A record with a picture opens on it, full width, with the title over it (the editor chose this look, Dec 29).
  h += `<header class="record-head${(media[e.id] || [])[0] ? ' has-photo' : ''}"><div class="record-title"><div class="oa-story-tags">${[e.type.primary, ...(e.type.secondary || [])].map(t => { const i = Story.typeInfo[t] || {label: t, color: '#888'}; return `<span class="tag" style="border-color:${i.color}">${esc(i.label)}</span>`; }).join('')}</div>` +
    `<h1>${esc(e.title)}</h1>` +
    (parent ? `<p class="part-of">Part of <a href="events/${esc(parent.id)}.html">${esc(parent.title)}</a></p>` : '') +
    `<p class="record-when">${esc(e.date.display)} <span aria-hidden="true">·</span> ${esc(e.location.name)}</p>` +
    `<div class="record-actions"><a class="record-go" href="atlas.html#event=${encodeURIComponent(e.id)}">${ico('atlas')}<span>See it on the Atlas</span></a>` +
    (webLink ? `<a class="record-go" href="${webLink}">${ico('web')}<span>See it on the Historical Web</span></a>` : '') +
    `<a class="record-go" href="${here}#verify" data-verify>${ico('lens')}<span>Verify this</span></a></div>` +
    `<div class="record-tools">${Research.saveButton('record', e.id)}<button type="button" data-share="1">Share link</button><button type="button" data-card="1">Share card</button><button type="button" data-print="1">Print</button><button type="button" data-cite-title="${esc(e.title)}" data-cite-path="events/${esc(e.id)}.html" data-cite-date="${esc((e.changelog || []).map(c => c.date || '').sort().pop() || '')}">Cite this page</button><a class="record-board" href="workspace.html#board&add=${encodeURIComponent(e.id)}">Use as evidence</a></div></div>` +
    photo(e) + `</header>`;
  h += `<section class="record-facts" aria-label="Key facts"><dl>` +
    (good ? fact('Helped', esc(helped)) : fact('Killed', esc(killed) + (killedRead ? `<small class="num-checked">${checkedLine([killedRead]).replace('Numbers last', 'Last')}</small>` : ''), killed === 'Not estimated' ? 'is-none' : 'is-toll')) +
    fact(good ? 'Done by' : 'Responsible', esc((e.responsible || []).map(r => r.party + (r.unit ? ` (${r.unit})` : '')).join('; ')), 'is-wide') +
    fact('Location', `<span class="${place.exact ? 'exact' : 'uncertain'}">${esc(place.label)}</span> <a class="record-hint" href="glossary.html">What location precision means</a>`) +
    fact('Subject type', esc(Classes.subject(e))) +
    (Classes.detailed(e) ? fact('Documented misconduct', acts(e) + classesLink, 'is-wide') + fact('Legal status', esc(Classes.legalList(e).join('; '))) : '') +
    fact('Evidence', esc(Story.evidenceLabel[e.evidence_strength] || 'Not assessed')) +
    fact('Editorial status', Classes.editorial(e)) +
    fact('Source citations', `${sources.length} <span class="record-hint">${primary} ${primary === 1 ? 'primary record' : 'primary records'}</span> <span class="record-hint">${archived} ${archived === 1 ? 'archived link' : 'archived links'}</span>`, 'is-sources') + `</dl>` +
    `<details class="oa-evidence-explainer"><summary>Understand these classifications</summary>${Story.CLASS_NOTE}<p>Source counts are not a measure of certainty.</p>` +
    `<p>${e.last_checked ? `Recorded review date: ${esc(e.last_checked)}. ` : 'No recorded review date. '}</p><a href="methodology.html">Read our methodology</a></details></section>`;
  if (inShared) h += timelineBox(e);
  if (note) h += `<div class="warning"><p><b>Content note.</b> <span>This account describes killing and abuse in factual detail.</span></p><button type="button" id="ack">Continue reading</button></div>`;
  h += `<div class="oa-reading-progress" role="progressbar" aria-label="Reading position in this record" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span><small>0% through article</small></div>`;
  h += `<div class="record-body"><details class="record-menu" open><summary>In this record</summary><nav aria-label="In this record"><a class="menu-verify" href="${here}#verify" data-verify>Verify this</a><ol>${menu.map(line).join('')}</ol>` +
    (next.length ? `<p>Where to go next</p><ol>${next.map(line).join('')}</ol>` : '') + `</nav></details><script>if(matchMedia('(max-width:900px)').matches)document.querySelector('.record-menu').open=false</script>`;
  h += `<div class="record-text">${intro}${body}<section class="record-sources">${list}${parts.foot}` +
    `<details class="oa-citation-coverage"><summary>Citation coverage in this record</summary><p></p></details></section></div></div>`;
  if (more) h += `<section class="record-next" aria-label="Where to go next">${more}</section>`;
  h += `</article>${verifyPanel(e, Story)}<script type="application/json" id="record-data">${JSON.stringify(keep).replace(/</g, '\\u003c')}</script>`;
  // The page title is the h1, so the story's own h3 and h4 headings are read out as the levels below it.
  return h.replace(/<h3(?=[ >])/g, '<h3 aria-level="2"').replace(/<h4(?=[ >])/g, '<h4 aria-level="3"');
}
process.stdout.write(JSON.stringify(Object.fromEntries(events.map(e => [e.id, render(e)]))));
