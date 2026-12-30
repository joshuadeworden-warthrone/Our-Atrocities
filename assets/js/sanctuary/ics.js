// Calendar files (.ics, RFC 5545), as Google, Apple and Outlook read and write them. Everything happens on the visitor's device. Fetched only when someone opens or saves such a file.
// What a file asks for and our own days cannot do is counted and told, never quietly changed.
import { reminder, zoned, MOST_REMINDERS } from './state.js';
import { rule, plus, weekday, moment, lag, key } from './calendar.js';

const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], LAST = '2050-12-31', bare = k => k.replace(/-/g, ''), two = n => String(n).padStart(2, '0');
const utc = ms => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, ''), safe = s => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, '\\$&').replace(/[\u0000-\u0008\u000b-\u001f]/g, '');
const fold = line => { const out = []; let now = '', size = 0; for (const c of line) { const n = new TextEncoder().encode(c).length; if (size + n > 74) { out.push(now); now = ' '; size = 1; } now += c; size += n; } return [...out, now].join('\r\n'); };
const mark = s => { let a = 0x811c9dc5, b = 5381; for (const c of s) { a = Math.imul(a ^ c.codePointAt(0), 16777619) >>> 0; b = Math.imul(b, 33) + c.codePointAt(0) >>> 0; } return a.toString(36) + b.toString(36); };  // The same day gets the same name in every file, so another calendar does not take it in twice

// The clock of a place, as a file has to spell it out: every change of its time between two years
function clock(zone, from, to) {
  const step = 864e5, shift = m => `${m < 0 ? '-' : '+'}${two(Math.floor(Math.abs(m) / 60))}${two(Math.abs(m) % 60)}`, off = ms => lag(ms, zone) / 6e4, a = Date.UTC(from, 0, 1), z = Date.UTC(to + 1, 0, 1), all = [[a, off(a), off(a)]];
  for (let ms = a, now = off(a); ms < z; ms += step) { const next = off(ms + step); if (next === now) continue; let lo = ms, hi = ms + step; while (hi - lo > 6e4) { const mid = Math.floor((lo + hi) / 12e4) * 6e4; off(mid) === now ? lo = mid : hi = mid; } all.push([hi, now, next]); now = next; }
  const most = Math.max(...all.map(x => x[2])), least = Math.min(...all.map(x => x[2]));
  return ['BEGIN:VTIMEZONE', `TZID:${zone}`, ...all.flatMap(([ms, was, is]) => { const kind = is === most && most > least ? 'DAYLIGHT' : 'STANDARD'; return [`BEGIN:${kind}`, `DTSTART:${utc(ms + was * 6e4).slice(0, -1)}`, `TZOFFSETFROM:${shift(was)}`, `TZOFFSETTO:${shift(is)}`, `END:${kind}`]; }), 'END:VTIMEZONE'];
}

function repeats(r) {  // The rule in the words of the file. Our days at the end of a month and on the 29th of February come on the last day of a shorter month, which has to be said.
  const D = +r.day.slice(8), M = +r.day.slice(5, 7), ends = !r.until ? '' : ';UNTIL=' + (!r.time ? bare(r.until) : r.zone ? utc(moment(r.until, '23:59', r.zone)) : bare(r.until) + 'T235959'), on = `;BYDAY=${(r.on?.length ? r.on : [weekday(r.day)]).map(n => DAYS[n]).join(',')}`, late = D > 28 ? `;BYMONTHDAY=${Array.from({ length: D - 27 }, (_, i) => 28 + i).join(',')};BYSETPOS=-1` : '';
  return { day: 'FREQ=DAILY', week: 'FREQ=WEEKLY' + on, weeks: `FREQ=WEEKLY;INTERVAL=2;WKST=MO${on}`, month: 'FREQ=MONTHLY' + (late || `;BYMONTHDAY=${D}`), year: 'FREQ=YEARLY' + (M === 2 && D === 29 ? `;BYMONTH=2${late}` : '') }[r.every] + ends;
}
// list: the visitor's own days. shared: single days of the calendar, as { day, title, text }. ring: let the other calendar remind them.
export function write(list, shared, { ring = false, name = 'Our Atrocities' } = {}) {
  const stamp = utc(Date.now()), year = new Date().getFullYear(), out = [], zones = new Map();
  const event = (id, title, text, more, alarm) => out.push('BEGIN:VEVENT', `UID:${mark(id)}@sanctuary`, `DTSTAMP:${stamp}`, ...more, `SUMMARY:${safe(title)}`, ...(text ? [`DESCRIPTION:${safe(text)}`] : []), ...(alarm ? ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${safe(title)}`, `TRIGGER:${alarm}`, 'END:VALARM'] : []), 'END:VEVENT');
  for (const r of list) {
    const zone = r.time && r.zone, at = k => !r.time ? `;VALUE=DATE:${bare(k)}` : zone === 'UTC' ? `:${bare(k)}T${bare(r.time).replace(':', '')}00Z` : `${zone ? `;TZID=${zone}` : ''}:${bare(k)}T${r.time.replace(':', '')}00`, moon = r.every === 'new' || r.every === 'full';
    if (zone && zone !== 'UTC') { const y = +r.day.slice(0, 4), was = zones.get(zone); zones.set(zone, [Math.min(y, was?.[0] ?? y), Math.max(r.every === 'once' ? y : r.until ? +r.until.slice(0, 4) : year + 10, was?.[1] ?? y)]); }
    const days = moon ? rule(r, r.day, `${Math.min(2050, Math.max(year, +r.day.slice(0, 4)) + 2)}-12-31`) : [], first = moon ? days[0] || r.day : ['week', 'weeks'].includes(r.every) ? rule({ ...r, skip: null, until: null }, r.day, plus(r.day, 14))[0] : r.day;
    event([r.title, r.day, r.time, r.every].join('|'), r.title, r.text, [`DTSTART${at(first)}`, r.time ? `DURATION:PT${r.long || 0}M` : `DTEND;VALUE=DATE:${bare(plus(first, 1))}`, ...(moon ? [...days.slice(1).map(k => `RDATE${at(k)}`), `X-SANCTUARY-EVERY:${r.every}`, `X-SANCTUARY-FROM:${r.day}`, ...(r.until ? [`X-SANCTUARY-UNTIL:${r.until}`] : [])] : r.every === 'once' ? [] : [`RRULE:${repeats(r)}`]), ...(r.skip || []).map(k => `EXDATE${at(k)}`)], ring && (r.time ? '-PT15M' : 'PT9H'));
  }
  for (const e of shared) event(['shared', e.day, e.title].join('|'), e.title, e.text, [`DTSTART;VALUE=DATE:${bare(e.day)}`, `DTEND;VALUE=DATE:${bare(plus(e.day, 1))}`, 'TRANSP:TRANSPARENT']);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Our Atrocities//Sanctuary//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${safe(name)}`, ...[...zones].flatMap(([z, [a, b]]) => clock(z, a, b)), ...out, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}

const open = s => s.replace(/\\([\\,;nN])/g, (_, c) => c === 'n' || c === 'N' ? '\n' : c);
function parse(text) {  // Lines as { name, with, value }, by event. What stands inside an alarm is left out.
  const lines = text.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n'), events = []; let now = null, deep = 0, zone = ''; if (!/^BEGIN:VCALENDAR/i.test(lines.find(l => l.trim()) || '')) throw new Error('not a calendar');
  for (const line of lines) {
    const m = /^([A-Za-z0-9-]+)((?:;[A-Za-z0-9-]+=(?:"[^"]*"|[^":;]*))*):(.*)$/.exec(line); if (!m) continue; const name = m[1].toUpperCase(), value = m[3].trim(), kind = value.toUpperCase();
    if (name === 'BEGIN') { if (kind === 'VEVENT' && !now) { now = []; deep = 0; } else if (now) deep++; continue; } if (name === 'END') { if (kind === 'VEVENT' && now && !deep) { events.push(now); now = null; } else if (now && deep) deep--; continue; }
    if (name === 'X-WR-TIMEZONE' && !now) zone = value; if (now && !deep) now.push({ name, with: Object.fromEntries([...m[2].matchAll(/;([A-Za-z0-9-]+)=("[^"]*"|[^":;]*)/g)].map(x => [x[1].toUpperCase(), x[2].replace(/"/g, '')])), value });
  } return { events, zone };
}
// A day or a moment. zone: the clock it is written in, '' for the clock of the device. strange: a clock whose name we do not know.
function read1(value, tz, usual) {
  const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(?:\d\d)?(Z)?)?$/.exec(value.trim()); if (!m) return null; const out = { day: `${m[1]}-${m[2]}-${m[3]}` }; if (!m[4]) return out;
  out.time = `${m[4]}:${m[5]}`; const named = tz && tz.replace(/^\/[^/]+\/[^/]+\//, ''), zone = m[6] ? 'UTC' : named || ''; if (zone && zoned(zone)) out.zone = zone; else if (zone) zoned(usual) ? out.zone = usual : out.strange = true; return out;
}
const on = (x, zone) => { if (!x.time || (x.zone || '') === (zone || '')) return x.day; const ms = moment(x.day, x.time, x.zone); return zone ? new Date(ms + lag(ms, zone)).toISOString().slice(0, 10) : key(new Date(ms)); };  // The same moment as a day by another clock
function every(text, r) {  // Our own kind of repeat for a rule, or null when we have none that gives the same days
  const R = Object.fromEntries(text.toUpperCase().split(';').map(p => p.split('='))), D = +r.day.slice(8), M = +r.day.slice(5, 7), n = +(R.INTERVAL || 1), left = new Set(Object.keys(R).filter(k => !['FREQ', 'INTERVAL', 'UNTIL', 'COUNT', 'WKST'].includes(k))), by = k => { left.delete(k); return R[k]; }, tail = Array.from({ length: Math.max(0, D - 27) }, (_, i) => 28 + i).join(','); let out = null;
  if (R.FREQ === 'DAILY' && !left.size) out = { 1: { every: 'day' }, 7: { every: 'week' }, 14: { every: 'weeks' } }[n];
  else if (R.FREQ === 'WEEKLY' && n < 3) { const l = (by('BYDAY') || DAYS[weekday(r.day)]).split(',').map(x => DAYS.indexOf(x)); if (!l.includes(-1) && !(n === 2 && R.WKST && R.WKST !== 'MO' && l.length > 1)) out = { every: n === 1 ? 'week' : 'weeks', ...(l.length > 1 || l[0] !== weekday(r.day) ? { on: l } : {}) }; }
  else if (R.FREQ === 'MONTHLY' || R.FREQ === 'YEARLY') {
    const months = R.FREQ === 'YEARLY' ? n * 12 : n, short = D > (months === 12 && M !== 2 ? 31 : 28), days = by('BYMONTHDAY'), last = by('BYSETPOS'), month = by('BYMONTH'); if (months !== 1 && months !== 12 || month && (+month !== M || months === 1)) return null;
    if (short ? days === tail && last === '-1' : (days === undefined || +days === D) && !last) out = { every: months === 1 ? 'month' : 'year' };
  }
  return left.size || !out ? null : { ...out, count: +R.COUNT || 0, ends: R.UNTIL };
}
// What a file would add to the days that are here: list, and how many are over, here already, too many, unreadable, or simpler than they were.
export function read(text, have, today) {
  const { events, zone: usual } = parse(text), out = { list: [], over: 0, same: 0, full: 0, odd: 0, plain: 0 }, name = r => [r.title, r.day, r.time || '', r.every].join('|'), seen = new Set(have.map(name)), moved = new Map(), one = (e, k) => e.find(x => x.name === k);
  for (const e of events) { const id = one(e, 'RECURRENCE-ID'), uid = one(e, 'UID')?.value; if (id && uid) moved.set(uid, [...(moved.get(uid) || []), id]); }
  for (const e of events.slice(0, 20000)) {
    if (/^cancelled$/i.test(one(e, 'STATUS')?.value || '')) continue; const s = one(e, 'DTSTART'), a = s && read1(s.value, s.with.TZID, usual); if (!a) { out.odd++; continue; }
    const r = { title: open(one(e, 'SUMMARY')?.value || '').replace(/\s+/g, ' ').trim().slice(0, 80) || '…', day: a.day, every: 'once', text: open(one(e, 'DESCRIPTION')?.value || '').replace(/<[^>]{1,200}>/g, ' ').trim(), ...(a.time && { time: a.time }), ...(a.zone && { zone: a.zone }) }, of = x => { const v = x.value.split(',').map(v => read1(v, x.with.TZID, usual)).filter(Boolean); return v.map(v => on(v, r.zone)); };
    if (a.time) { const z = one(e, 'DTEND'), b = z && read1(z.value, z.with.TZID, usual), d = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:\d+S)?)?$/.exec(one(e, 'DURATION')?.value || ''), long = b?.time ? Math.round((moment(b.day, b.time, b.zone) - moment(a.day, a.time, a.zone)) / 6e4) : d ? (+d[1] || 0) * 1440 + (+d[2] || 0) * 60 + (+d[3] || 0) : 0; if (long > 0 && long <= 1440) r.long = long; }
    const how = one(e, 'RRULE'), ours = one(e, 'X-SANCTUARY-EVERY')?.value; let simple = a.strange;
    if (ours === 'new' || ours === 'full') { r.every = ours; r.day = one(e, 'X-SANCTUARY-FROM')?.value || r.day; r.until = one(e, 'X-SANCTUARY-UNTIL')?.value; }
    else if (how) {
      const w = e.filter(x => x.name === 'RRULE').length === 1 && !one(e, 'RDATE') && every(how.value, r); if (!w) simple = true; else { r.every = w.every; if (w.on) r.on = w.on;
        if (w.ends) { const u = read1(w.ends, '', ''); if (u) { let k = on(u, r.zone); if (u.time && r.time && moment(k, r.time, r.zone) > moment(u.day, u.time, u.zone)) k = plus(k, -1); r.until = k < r.day ? r.day : k; } }
        else if (w.count) r.until = rule(r, r.day, LAST)[w.count - 1]; }
    } else if (one(e, 'RDATE')) simple = true;
    if (r.every !== 'once') r.skip = [...e.filter(x => x.name === 'EXDATE').flatMap(of), ...(one(e, 'RECURRENCE-ID') ? [] : moved.get(one(e, 'UID')?.value) || []).flatMap(of)];
    const made = reminder(r); if (!made) { out.odd++; continue; } if (!rule(made, plus(today, -1), LAST).length) { out.over++; continue; } if (seen.has(name(made))) { out.same++; continue; }
    if (have.length + out.list.length >= MOST_REMINDERS) { out.full++; continue; } seen.add(name(made)); out.list.push(made); if (simple) out.plain++;
  } return out;
}
