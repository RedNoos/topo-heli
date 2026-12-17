// Text snapshot of the menu, HUD and end screen for many maps × modes × languages, to prove a
// change leaves the UI as it was: take one on `main` and one on the branch, then diff them (see
// the compare-main skill). Screenshots cannot do this: the menu's map moves.
//
//   npm run snapshot -- --out .shots/branch.txt
//   TOPO_URL=http://localhost:5190/ npm run snapshot -- --out .shots/main.txt
//   npm run snapshot -- --maps serbia,nl-utrecht --modes list --langs en --out .shots/x.txt
//
// What differs between runs by chance is blanked out: the target (random), its kind and hint,
// the river progress bar, the names on the end screen and the flags' SVG id counters.

import fs from 'node:fs';
import path from 'node:path';
import { args, launch, openGame, startGame, wait } from './browser.mjs';

const MAPS = ['serbia', 'netherlands', 'germany', 'finland', 'new-zealand', 'poland', 'usa', 'usa-topo', 'europe', 'nl-utrecht', 'nl-noord', 'rs-vojvodina', 'de-bayern'];
const opt = args({
  out: '.shots/snapshot.txt',
  maps: MAPS.join(','),
  modes: 'free,physical,list,discover',
  langs: 'nl,sr-Cyrl,en',
  jobs: '4',
});
const list = (s) => String(s).split(',').filter(Boolean);
const cases = list(opt.maps).flatMap((map) => list(opt.modes).flatMap((mode) => list(opt.langs).map((lang) => ({ map, mode, lang }))));

/** Outer HTML on one line, with what varies by chance blanked out. */
const SNAPSHOT = (el) =>
  el.outerHTML
    .replace(/\s+/g, ' ')
    .replace(/(id="target-name">)[^<]*/, '$1·')
    .replace(/(id="target-label">)[^<]*/, '$1·')
    .replace(/(id="target-hint">)[^<]*/, '$1·')
    .replace(/<span class="kind[^"]*">[^<]*<\/span>/g, '')
    .replace(/id="river-progress"( hidden="")?/, 'id="river-progress"')
    .replace(/(<span class="(?:found|missed|practise)">)[^<]*/g, '$1·')
    .replace(/\d+:\d\d/g, 'm:ss')
    .replace(/([a-z]+-clip-)\d+/g, '$1N');

async function snapshot(browser, { map, mode, lang }) {
  const out = [];
  let page;
  try {
    page = await openGame(browser, { map, mode, lang });
    // A best score for every score id, then pick the map again so the menu shows it.
    await page.evaluate((map) => {
      for (const p of ['topo-heli:', 'topo-heli-test:'])
        for (const id of [map, `${map}+physical`, `${map}+list`]) {
          localStorage.setItem(`${p}best:${id}`, '17');
          localStorage.setItem(`${p}besttime:${id}`, '321');
        }
    }, map);
    const sub = /^(nl|rs|de|usa)-/.test(map);
    if (sub) await page.select('#region', map);
    else await page.click(`#map-select button[data-map="${map}"]`);
    await page.waitForFunction((id) => window.__map().id === id && window.__map().ready, { timeout: 20000 }, map);
    await wait(150);
    out.push(`## ${map} ${mode} ${lang}: menu`, await page.$eval('#menu', SNAPSHOT));
    await startGame(page);
    out.push('## hud', await page.$eval('#hud', SNAPSHOT));
    if (!mode.startsWith('discover')) {
      // End the game as it is: two skipped names, 200 s played.
      await page.evaluate(() => {
        const g = window.__game();
        g.skip();
        g.skip();
        g.elapsed = 200;
        g.over = true;
        g.emit({ type: 'over' });
      });
      await wait(300);
      out.push('## end', await page.$eval('#over', SNAPSHOT));
    }
  } catch (e) {
    out.push(`## ${map} ${mode} ${lang}: FAILED ${e.message}`);
  }
  if (page?.errors.length) out.push(`## page errors: ${page.errors.join(' | ')}`);
  await page?.close();
  return out.join('\n');
}

// One browser per job: tabs of one browser run in the background, where frames are throttled.
const results = new Array(cases.length);
let next = 0;
let failed = 0;
await Promise.all(
  Array.from({ length: Math.max(1, Number(opt.jobs)) }, async () => {
    const browser = await launch();
    while (next < cases.length) {
      const i = next++;
      results[i] = await snapshot(browser, cases[i]);
      if (/FAILED|page errors/.test(results[i])) failed++;
    }
    await browser.close();
  }),
);
fs.mkdirSync(path.dirname(path.resolve(opt.out)), { recursive: true });
fs.writeFileSync(opt.out, results.join('\n') + '\n');
console.log(`${cases.length} cases -> ${opt.out}${failed ? ` (${failed} with errors: grep FAILED / page errors)` : ', no page errors'}`);
