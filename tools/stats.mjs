// Usage report from GoatCounter's raw data (the CSV export: one row per event with a session id),
// so games per map, finish rates and games per session are exact; the dashboard and the stats
// API count unique visitors per path instead. See the stats skill for how to read the numbers.
//
//   npm run stats                        # whole period (raw data exists from 2026-11-02)
//   npm run stats -- --since 2026-12-01 --until 2026-12-31
//   npm run stats -- --fresh             # new export even if the last one is under an hour old
//
// The API key (Read statistics + Export) is read from .cache/goatcounter-token and never printed.
// GoatCounter allows one export per hour (a failed request counts too); the last export is kept in
// .cache/goatcounter-export.csv.gz and reused when it is younger than an hour or when rate-limited.

import fs from 'node:fs';
import zlib from 'node:zlib';

const SITE = 'https://rednoos.goatcounter.com/api/v0';
const TOKEN_FILE = '.cache/goatcounter-token';
const EXPORT_FILE = '.cache/goatcounter-export.csv.gz';
const HOUR = 60 * 60 * 1000;

const opt = { since: '', until: '', fresh: false };
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a === '--fresh') opt.fresh = true;
  else if (a === '--since' || a === '--until') opt[a.slice(2)] = process.argv[++i] ?? '';
  else throw new Error(`unknown argument ${a}`);
}

// --- Export -----------------------------------------------------------------------------------

function token() {
  if (!fs.existsSync(TOKEN_FILE)) throw new Error(`no API key: put it in ${TOKEN_FILE} (Read statistics + Export)`);
  return fs.readFileSync(TOKEN_FILE, 'utf8').trim();
}

async function api(path, init = {}) {
  const res = await fetch(SITE + path, {
    ...init,
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json', ...init.headers },
  });
  return res;
}

/** Downloads a new export into EXPORT_FILE; false (with the reason printed) when it cannot. */
async function downloadExport() {
  const res = await api('/export', { method: 'POST', body: JSON.stringify({ format: 'csv' }) });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.id) {
    console.error(`export not started: ${body.error ?? res.status}`);
    return false;
  }
  for (let i = 0; i < 60; i++) {
    const st = await (await api(`/export/${body.id}`)).json();
    if (st.error) throw new Error(`export failed: ${st.error}`);
    if (st.finished_at) break;
    await new Promise((r) => setTimeout(r, 2000));
  }
  const dl = await api(`/export/${body.id}/download`);
  if (!dl.ok) throw new Error(`download failed: ${dl.status}`);
  fs.writeFileSync(EXPORT_FILE, Buffer.from(await dl.arrayBuffer()));
  return true;
}

async function loadCsv() {
  const age = fs.existsSync(EXPORT_FILE) ? Date.now() - fs.statSync(EXPORT_FILE).mtimeMs : Infinity;
  if (opt.fresh || age > HOUR) {
    const ok = await downloadExport();
    if (!ok && age === Infinity) throw new Error('no export available yet; try again in an hour');
    if (!ok) console.error(`using the export from ${new Date(fs.statSync(EXPORT_FILE).mtimeMs).toISOString().slice(0, 16)}`);
  }
  return zlib.gunzipSync(fs.readFileSync(EXPORT_FILE)).toString('utf8');
}

/** CSV with quoted fields. The header's first cell carries the export version ("2Path"). */
function parseCsv(text) {
  const rows = [];
  let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (c !== '\r') cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const head = rows.shift().map((h, i) => (i === 0 ? h.replace(/^﻿?\d*/, '') : h));
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

// --- Report -----------------------------------------------------------------------------------

const RANGES = ['0-4', '5-9', '10-19', '20-29', '30-49', '50+'];
const pad = (v, n) => String(v).padStart(n);
const pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : '-');
const count = (list) => list.reduce((m, k) => ((m[k] = (m[k] ?? 0) + 1), m), {});
const top = (m, n = 8) => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${v}`).join(' · ');
const device = (size) => { const w = +size.split(',')[0]; return !w ? '?' : w < 600 ? 'phone' : w < 1000 ? 'tablet' : 'desktop'; };
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[(s.length - 1) >> 1] : 0; };
const week = (iso) => { const d = new Date(iso.slice(0, 10)); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };

const all = parseCsv(await loadCsv()).filter((r) => r.Bot === '0' && r.Path);
const rows = all
  .filter((r) => (!opt.since || r.Date >= opt.since) && (!opt.until || r.Date.slice(0, 10) <= opt.until))
  .sort((a, b) => (a.Date < b.Date ? -1 : 1));
if (!rows.length) throw new Error('no rows in this period');

const sessions = new Map();
for (const r of rows) (sessions.get(r.Session) ?? sessions.set(r.Session, []).get(r.Session)).push(r);
const S = [...sessions.values()];
const games = (s) => s.filter((r) => r.Path.startsWith('start/')).length;

console.log(`GoatCounter export: ${rows.length} events, ${rows[0].Date.slice(0, 10)} – ${rows.at(-1).Date.slice(0, 10)}` +
  ` (raw data from ${all[0] ? all.map((r) => r.Date).sort()[0].slice(0, 10) : '?'}; earlier only in the dashboard)`);

// Sessions
const g = S.map(games);
const dist = count(g.map((n) => (n >= 6 ? '6+' : n >= 3 ? '3-5' : String(n))));
console.log(`\nSESSIONS ${S.length} · no game ${dist[0] ?? 0} (${pct(dist[0] ?? 0, S.length)}) · 1 game ${dist[1] ?? 0} · 2 ${dist[2] ?? 0} · 3-5 ${dist['3-5'] ?? 0} · 6+ ${dist['6+'] ?? 0} · games ${g.reduce((a, b) => a + b, 0)}`);
console.log(`  country  ${top(count(S.map((s) => s[0].Location.slice(0, 2) || '?')))}`);
console.log(`  region   ${top(count(S.map((s) => s[0].Location || '?')), 10)}`);
console.log(`  device   ${top(count(S.map((s) => device(s[0]['Screen size']))))}`);
console.log(`  system   ${top(count(S.map((s) => (s[0].System || '?').replace(/ [\d.]+$/, '').trim())))}`);
console.log(`  referrer ${top(count(S.map((s) => s.find((r) => r.Referrer)?.Referrer.replace(/^https?:\/\/(www\.)?/, '').split('/')[0] || '(direct)')))}`);

// Per week
console.log('\nPER WEEK (Monday)  sessions  with game  games   NL   RS  other');
const weeks = new Map();
for (const s of S) {
  const w = weeks.get(week(s[0].Date)) ?? weeks.set(week(s[0].Date), { s: 0, p: 0, g: 0, NL: 0, RS: 0, other: 0 }).get(week(s[0].Date));
  const c = s[0].Location.slice(0, 2);
  w.s++; w.p += games(s) > 0 ? 1 : 0; w.g += games(s); w[c === 'NL' || c === 'RS' ? c : 'other']++;
}
for (const [k, w] of [...weeks].sort()) console.log(`  ${k}        ${pad(w.s, 6)} ${pad(w.p, 10)} ${pad(w.g, 6)} ${pad(w.NL, 4)} ${pad(w.RS, 4)} ${pad(w.other, 6)}`);

// Per map and mode
const maps = new Map();
const entry = (id) => maps.get(id) ?? maps.set(id, { start: 0, sessions: new Set(), results: [] }).get(id);
for (const r of rows) {
  let m = r.Path.match(/^start\/(.+)$/);
  if (m) { const e = entry(m[1]); e.start++; e.sessions.add(r.Session); continue; }
  m = r.Path.match(/^finish\/(.+)\/([^/]+)$/);
  if (m) entry(m[1]).results.push(m[2]);
}
console.log('\nGAMES PER MAP     started finished  sessions  results');
for (const [id, e] of [...maps].sort((a, b) => b[1].start - a[1].start)) {
  const res = e.results;
  let detail = '';
  if (id.endsWith('+discover')) detail = '(no end screen)';
  else if (!res.length) detail = '';
  else if (res.some((x) => /^\d+m$/.test(x))) {
    const mins = res.map((x) => parseInt(x));
    detail = `minutes: ${mins.sort((a, b) => a - b).join(' ')} (median ${median(mins)})`;
  } else if (res.some((x) => /^\d+$/.test(x))) {
    const n = res.filter((x) => /^\d+$/.test(x)).map(Number);
    detail = `scores: median ${median(n)}, best ${[...n].sort((a, b) => b - a).slice(0, 5).join(' ')}`;
  } else {
    const c = count(res);
    detail = RANGES.map((k) => `${k}:${c[k] ?? 0}`).join(' ');
  }
  console.log(`  ${id.padEnd(26)} ${pad(e.start, 4)} ${pad(res.length, 6)} ${pct(res.length, e.start).padStart(5)} ${pad(e.sessions.size, 6)}   ${detail}`);
}

// Other events
const other = rows.filter((r) => r.Event === '1' && !/^(start|finish)\//.test(r.Path));
console.log(`\nOTHER EVENTS  ${top(count(other.map((r) => r.Path.replace(/^(language-on-load|language)\/.*/, '$1/*'))), 12)}`);
console.log(`  language on load ${top(count(other.filter((r) => r.Path.startsWith('language-on-load/')).map((r) => r.Path.split('/')[1])))}`);

// Sessions that weigh heavily: many games may be one player, or a classroom of identical devices
// on one school IP (a session is a hash of IP + browser).
const heavy = S.filter((s) => games(s) >= 8).sort((a, b) => games(b) - games(a));
if (heavy.length) {
  console.log('\nHEAVY SESSIONS (8+ games: one keen player, or a classroom sharing one IP and browser)');
  for (const s of heavy) {
    const maps1 = count(s.filter((r) => r.Path.startsWith('start/')).map((r) => r.Path.slice(6)));
    console.log(`  ${s[0].Date.slice(0, 16).replace('T', ' ')} ${(s[0].Location || '?').padEnd(6)} ${device(s[0]['Screen size']).padEnd(7)} ${pad(games(s), 3)} games: ${top(maps1, 4)}`);
  }
}
