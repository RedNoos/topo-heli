import './style.css';
import { Sfx } from './audio';
import hoHoHoUrl from './assets/ho-ho-ho.mp3';
import sleighBellsUrl from './assets/sleigh-bells.mp3';
import { isSleighTime } from './sleigh';
import { CONFIG } from './config';
import { STORAGE_PREFIX } from './env';
import { Game } from './game';
import { Input } from './input';
import { MAPS } from './maps';
import type { MapData, MapDefinition } from './maps/types';
import { openFeedback } from './feedback';
import { Renderer } from './renderer';
import { initStats, scoreBucket, track } from './stats';
import { flagSvg, getLang, LANGS, onLangChange, placeName, plural, setLang, setPlaceNames, t, tAll, type StringKey } from './i18n';
import type { Target } from './targets';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const canvas = $<HTMLCanvasElement>('game');
const minimap = $<HTMLCanvasElement>('minimap');
const ui = {
  hud: $('hud'),
  menu: $('menu'),
  pause: $('pause'),
  over: $('over'),
  timer: $('timer'),
  targetLabel: $('target-label'),
  targetName: $('target-name'),
  targetHint: $('target-hint'),
  progress: $('river-progress'),
  physicalOption: $<HTMLInputElement>('opt-physical'),
  modeFree: $('mode-free'),
  modeList: $<HTMLButtonElement>('mode-list'),
  modeDiscover: $('mode-discover'),
  targetCard: $('target-card'),
  stats: $('stats'),
  skip: $('btn-skip'),
  score: $('score'),
  scoreLabel: $('score-label'),
  level: $('level'),
  toast: $('toast'),
  best: $('best'),
  mute: $('btn-mute'),
};

const input = new Input(canvas);
const sfx = new Sfx();
// Christmas: sleigh bells at each find, Santa laughs at a new level. CC0 recordings from Freesound:
// "Sleigh bells hit" by Selector (freesound.org/s/369506), "santa - ho ho ho #1" by canucklovingbrit
// (freesound.org/s/110641, cut to the last three hos).
if (isSleighTime()) {
  sfx.useClips({ found: { url: sleighBellsUrl, gain: 0.3 }, levelUp: { url: hoHoHoUrl, gain: 0.4 } });
}

type State = 'menu' | 'playing' | 'paused' | 'over';
let state: State = 'menu';
let mapDef: MapDefinition = MAPS[0];
let mapData: MapData | null = null;
let game: Game | null = null;
let renderer: Renderer | null = null;
let lastFrame = performance.now();
let lastWholeSecond = 0;
let wasVisible = false;
let toastTimer = 0;
/** "Mountains, rivers & lakes" option, remembered per map. */
let physicalOn = false;
/** Basislijst mode (Dutch maps): one choice for all maps, like the physical option. */
let practiceOn = false;
/** Discover mode: no targets, no clock; names show up while flying around. */
let discoverOn = false;
/** Discover mode: the place shown in the target card. */
let shownHover: Target | undefined;
/** Discover mode: the names under the card, to redraw only when they change. */
let shownAlso = '';

// ---------- Best scores ----------

/** Stored value, or null when there is none or storage is unavailable (blocked, private mode). */
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
/** Stores a value; without storage it just isn't remembered. */
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* not remembered */
  }
}

/** Best score (places found) per score id; 0 = none yet. */
const bestKey = (id: string) => `${STORAGE_PREFIX}best:${id}`;
/** Basislijst mode: fastest time in seconds per score id (0 = none yet). */
const bestTimeKey = (id: string) => `${STORAGE_PREFIX}besttime:${id}`;
const readNumber = (key: string) => Number(read(key)) || 0;
/** Score key for the current map + mode. */
const scoreId = () => (discoverOn ? `${mapDef.id}+discover` : practiceOn ? `${mapDef.id}+list` : physicalOn ? `${mapDef.id}+physical` : mapDef.id);

/** The options (physical features, Basislijst mode) are one choice for all maps. */
const OPTION_KEY = `${STORAGE_PREFIX}physical`;
const PRACTICE_KEY = `${STORAGE_PREFIX}practice`;
const DISCOVER_KEY = `${STORAGE_PREFIX}discover`;
const loadOption = (key = OPTION_KEY) => read(key) === '1';
const saveOption = (on: boolean, key = OPTION_KEY) => write(key, on ? '1' : '0');
/** Physical data is needed for the physical option and for the Basislijst mode (waters, areas). */
const wantsPhysical = () => physicalOn || practiceOn;
/** Number of names in the Basislijst mode for the loaded map. */
function practiceCount() {
  if (!mapData) return 0;
  const p = mapData.physical;
  const all = mapDef.practiceList === 'all';
  const physical = p ? [...p.rivers, ...p.lakes, ...p.mountains, ...(p.areas ?? []), ...(p.landmarks ?? [])].filter((x) => all || x.core).length : 0;
  return mapData.cities.filter((c) => all || c.listed).length + physical;
}
/** Basislijst mode texts with the number of names, per kind of list (MapDefinition.practiceList). */
function practiceText(key: 'modeListDesc' | 'howtoPractice', extra: StringKey, n: number) {
  if (!n) return '';
  if (mapDef.practiceList === 'all') return t(`${key}All`, { n });
  if (mapDef.practiceList === 'selection') return t(`${key}Selection`, { n });
  const list = '<i>basislijst topografie</i>';
  return t(key, { n, names: plural('names', n), list, extra: mapDef.parent ? t(extra) : '' });
}

/**
 * Per kind of physical features (MapDefinition.physicalKind; the Netherlands: waters, areas):
 * the suffix of its text keys, its how-to lines and its name in the feedback form.
 */
const PHYSICAL_KINDS = {
  default: { suffix: '', howto: ['howtoPhysical'], feedback: 'bergen-rivieren' },
  waters: { suffix: 'Waters', howto: ['howtoPhysicalWaters'], feedback: 'wateren' },
  watersAreas: { suffix: 'WatersAreas', howto: ['howtoPhysicalWaters', 'howtoPhysicalAreas'], feedback: 'wateren' },
  all: { suffix: 'All', howto: ['howtoPhysical', 'howtoPhysicalAreas'], feedback: 'alles' },
} as const;
const physicalKind = () => PHYSICAL_KINDS[mapDef.physicalKind ?? 'default'];

// ---------- Screens ----------

function show(next: State) {
  const prev = state;
  state = next;
  ui.menu.hidden = next !== 'menu';
  ui.pause.hidden = next !== 'paused';
  ui.over.hidden = next !== 'over';
  ui.hud.hidden = next === 'menu';
  input.reset();
  input.active = next === 'playing';
  updateInsets();
  // Keyboard focus to the screen's main button, so it is not left on a hidden one.
  if (next === prev) return;
  if (next === 'playing') (document.activeElement as HTMLElement | null)?.blur();
  else $(next === 'paused' ? 'btn-resume' : next === 'over' ? 'btn-again' : 'btn-start').focus({ preventScroll: true });
}

/** Tells the renderer how much of the screen the HUD bars cover. */
function updateInsets() {
  if (!renderer || ui.hud.hidden) return;
  const top = document.querySelector('.hud-top')!.getBoundingClientRect().bottom;
  const bottom = window.innerHeight - document.querySelector('.hud-bottom')!.getBoundingClientRect().top;
  renderer.setInsets(top + 8, bottom + 8);
}

/** Seconds as m:ss, e.g. 90 -> "1:30". */
const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

const mapName = (m: MapDefinition) => (m.nameKey ? t(m.nameKey) : (m.name ?? m.id));
/** The top-level map a (sub-)map belongs to, e.g. the Netherlands for a province. */
const topMap = (m: MapDefinition) => MAPS.find((x) => x.id === m.parent) ?? m;

const measureCtx = document.createElement('canvas').getContext('2d')!;
const widestCache = new Map<string, number>();

/**
 * Width in px of the widest of these texts in the element's font (uppercased plus letter
 * spacing for `upper`). Cached per font: the texts are the same in every language.
 */
function widestText(el: HTMLElement, key: string, texts: () => string[], upper = false): number {
  const cs = getComputedStyle(el);
  const font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const cacheKey = `${key}|${font}`;
  let w = widestCache.get(cacheKey);
  if (w === undefined) {
    measureCtx.font = font;
    const spacing = upper ? parseFloat(cs.letterSpacing) || 0 : 0;
    w = Math.ceil(Math.max(...texts().map((s) => measureCtx.measureText(upper ? s.toUpperCase() : s).width + spacing * s.length))) + 1;
    widestCache.set(cacheKey, w);
  }
  return w;
}

/**
 * One font size for all map buttons, the same in every language: the settings label column is
 * as wide as the widest label of all languages, and the longest map name of all languages
 * (Nieuw-Zeeland) must fit a half-width button. Only narrow screens get a smaller one.
 */
function fitMapNames() {
  const box = $('map-select');
  const label = document.querySelector<HTMLElement>('.settings .row-label')!;
  const settings = label.parentElement!;
  settings.style.setProperty('--label-width', `${widestText(label, 'labels', () => (['mapLabel', 'region', 'modeLabel'] as const).flatMap((k) => tAll(k)), true)}px`);
  box.style.fontSize = '';
  const span = box.querySelector<HTMLElement>('button > span');
  if (!span?.clientWidth) return; // hidden: the ResizeObserver calls again once it is shown
  const names = () => MAPS.filter((m) => !m.parent).flatMap((m) => (m.nameKey ? tAll(m.nameKey) : [mapName(m)]));
  const widest = widestText(span, 'maps', names);
  if (widest > span.clientWidth) {
    box.style.fontSize = `${Math.max(0.75, Math.floor((100 * span.clientWidth) / widest) / 100)}em`;
  }
}
// Also when the menu first gets its size (it may be hidden while rendering) and when its width
// changes. Only the width: fitMapNames changes the height itself. Deferred to the next frame, as
// resizing the observed element inside its own callback is a ResizeObserver loop error.
let mapSelectWidth = 0;
new ResizeObserver(([entry]) => {
  if (entry.contentRect.width === mapSelectWidth) return;
  mapSelectWidth = entry.contentRect.width;
  requestAnimationFrame(fitMapNames);
}).observe($('map-select'));

function renderMapSelect() {
  const box = $('map-select');
  box.innerHTML = '';
  for (const m of MAPS.filter((x) => !x.parent)) {
    const b = document.createElement('button');
    b.dataset.map = m.id;
    b.innerHTML = `${m.flag ? flagSvg(m.flag) : ''}<span>${mapName(m)}</span>`;
    b.classList.toggle('active', m === topMap(mapDef));
    b.setAttribute('aria-pressed', String(m === topMap(mapDef)));
    b.onclick = () => void selectMap(m);
    box.append(b);
  }
  // Last in the row: not a map but the feedback form, opened on its "request a map" page.
  const request = document.createElement('button');
  request.className = 'map-request';
  request.innerHTML = `${flagSvg('request')}<span>${t('requestMap')}</span>`;
  request.onclick = () => feedback('map-request');
  box.append(request);
  fitMapNames();
  // Sub-maps (provinces, regions) of the chosen map: a list with the whole map first.
  const top = topMap(mapDef);
  const subs = MAPS.filter((x) => x.parent === top.id);
  // Every settings row is always there (what does not apply is disabled), so the menu keeps
  // its layout when switching maps and modes.
  const select = $<HTMLSelectElement>('region');
  select.innerHTML = '';
  select.disabled = subs.length === 0;
  // Sub-maps with a `group` come under its heading (landsdelen, provinces).
  const groups = new Map<string, HTMLOptGroupElement>();
  for (const m of [top, ...subs]) {
    const o = document.createElement('option');
    o.value = m.id;
    o.textContent = m !== top ? mapName(m) : subs.length && top.allKey ? t(top.allKey) : mapName(m);
    o.selected = m === mapDef;
    let parent: HTMLElement = select;
    if (m.group) {
      if (!groups.has(m.group)) {
        const g = document.createElement('optgroup');
        g.label = t(m.group);
        groups.set(m.group, g);
        select.append(g);
      }
      parent = groups.get(m.group)!;
    }
    parent.append(o);
  }
  // Time bonus per level differs per map (e.g. Flevoland: +0:30).
  $('howto-levels').innerHTML = t('howtoLevels', { bonus: clock(mapDef.time?.levelBonus ?? CONFIG.levelTimeBonus) });
  // Game mode (Dutch maps): "Find them all" (Basislijst) always has its waters and areas, so
  // no physical switch then.
  ui.modeList.disabled = !mapDef.practice;
  ui.modeList.title = mapDef.practice ? '' : t('modeListUnavailable');
  for (const [b, on] of [
    [ui.modeFree, !practiceOn && !discoverOn],
    [ui.modeList, practiceOn],
    [ui.modeDiscover, discoverOn],
  ] as const) {
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  }
  const n = practiceCount();
  $('mode-desc').innerHTML = discoverOn ? t('modeDiscoverDesc') : !practiceOn ? t('modeFreeDesc') : practiceText('modeListDesc', 'modeListExtra', n);
  $('howto-levels').hidden = practiceOn || discoverOn;
  $('howto-flash').hidden = discoverOn;
  $('howto-discover').hidden = !discoverOn;
  $('btn-skip').textContent = t(practiceOn ? 'skipPractice' : 'skip');
  // Physical features: off for maps without them; always on (fixed) in "Find them all".
  ui.physicalOption.disabled = !mapDef.loadPhysical || practiceOn;
  ui.physicalOption.checked = !!mapDef.loadPhysical && (physicalOn || practiceOn);
  // The Netherlands: "Waters" or "Waters & areas" instead of mountains, rivers & lakes.
  const kind = physicalKind();
  $('physical-label').innerHTML = t(`physicalOption${kind.suffix}`);
  $('howto-physical').innerHTML = kind.howto.map((k) => t(k)).join(' ');
  $('howto-physical').hidden = !physicalOn && !(practiceOn && mapDef.loadPhysical);
  if (discoverOn) {
    $('howto-practice').hidden = true;
    ui.best.innerHTML = '';
    return;
  }
  if (practiceOn) {
    $('howto-practice').innerHTML = practiceText('howtoPractice', 'practiceExtra', n);
    const best = readNumber(bestTimeKey(scoreId()));
    ui.best.innerHTML = best > 0 ? t('bestPractice', { map: mapName(mapDef), t: clock(best) }) : '';
    $('howto-practice').hidden = false;
    return;
  }
  $('howto-practice').hidden = true;
  const best = readNumber(bestKey(scoreId()));
  ui.best.innerHTML = best > 0 ? t(physicalOn ? `bestPhysical${kind.suffix}` : 'best', { map: mapName(mapDef), n: best }) : '';
}

async function selectMap(def: MapDefinition) {
  mapDef = def;
  mapData = null;
  physicalOn = !!def.loadPhysical && loadOption();
  discoverOn = loadOption(DISCOVER_KEY);
  practiceOn = !discoverOn && !!def.practice && loadOption(PRACTICE_KEY);
  renderMapSelect();
  const withPhysical = wantsPhysical();
  const [data, physical, serbianNames, dutchNames, germanNames, polishNames, englishNames] = await Promise.all([
    def.load(),
    withPhysical ? def.loadPhysical?.() : undefined,
    def.loadSerbianNames?.(),
    def.loadDutchNames?.(),
    def.loadGermanNames?.(),
    def.loadPolishNames?.(),
    def.loadEnglishNames?.(),
  ]);
  // Ignore if the player picked another map while this one loaded.
  if (def !== mapDef) return;
  setPlaceNames(def.placeNames, serbianNames, dutchNames, germanNames, polishNames, englishNames);
  mapData = { ...data, physical };
  // Physical ticked while the map loaded: load it now (optionChanged also renders and redraws).
  if (wantsPhysical() && !withPhysical) return optionChanged();
  renderMapSelect();
  // A non-started game gives the menu a live map in the background.
  newGame(false);
}

function newGame(start: boolean) {
  if (!mapData) return;
  const physical = wantsPhysical() ? mapData.physical : undefined;
  game = new Game(mapData, mapDef.viewKm, {
    physical: !!physical,
    pool: mapDef.pool,
    time: mapDef.time,
    reveal: mapDef.reveal,
    speed: mapDef.speed,
    practice: practiceOn,
    practiceAll: mapDef.practiceList === 'all',
    discover: discoverOn,
  });
  renderer = new Renderer(canvas, minimap, game, mapData.geo, mapDef.viewKm, physical);
  wasVisible = false;
  lastWholeSecond = Math.ceil(game.timeLeft);
  ui.toast.hidden = true;
  // Discover mode: only the card (when over a place); no clock, score or skipping.
  ui.timer.hidden = ui.stats.hidden = ui.skip.hidden = discoverOn;
  ui.targetLabel.hidden = discoverOn;
  document.querySelector('.hud-top')!.classList.toggle('discover', discoverOn);
  ui.targetHint.textContent = '';
  ui.targetCard.style.visibility = discoverOn ? 'hidden' : '';
  ui.targetHint.classList.toggle('also', discoverOn);
  shownHover = undefined;
  shownAlso = '';

  game.on((e) => {
    switch (e.type) {
      case 'target':
        setTargetLabel(e.target);
        ui.targetName.classList.remove('pop');
        void ui.targetName.offsetWidth; // restart animation
        ui.targetName.classList.add('pop');
        wasVisible = false;
        updateInsets(); // a long name may wrap and change the HUD height
        break;
      case 'found':
        renderer!.addFoundEffect(e.found);
        if (e.levelUp) {
          sfx.levelUp();
          showToast(
            t('levelUp', { n: game!.level, bonus: clock(game!.levelBonus) }),
            t(physicalOn ? 'levelUpDetailPhysical' : 'levelUpDetail'),
          );
        } else {
          sfx.found();
        }
        break;
      case 'skipped':
        sfx.skip();
        break;
      case 'over':
        endGame();
        break;
    }
  });

  if (start) {
    game.start();
    show('playing');
  }
}

/** Texts per kind of target; subkinds (canal, sea, province, ...) have their own words. */
const SUB = { canal: 'Canal', dike: 'Dike', water: 'Water', province: 'Province', voivodeship: 'Voivodeship', state: 'State', region: 'Region', island: 'Island', country: 'Country', range: 'Range', airport: 'Airport', historic: 'Historic' } as const;
const KIND = { city: 'City', river: 'River', lake: 'Lake', mountain: 'Mountain', area: 'Area', landmark: 'Airport' } as const;
const word = (t: Target) => (t.sub ? SUB[t.sub] : KIND[t.kind]);
const flyToKey = (t: Target): StringKey => (t.kind === 'city' ? 'flyTo' : `flyTo${word(t)}`) as StringKey;
const kindKey = (t: Target): StringKey => `kind${word(t)}` as StringKey;
/** Provinces, states and islands share the area hint. */
const hintKey = (t: Target): StringKey => (t.kind === 'area' ? 'hintArea' : (`hint${word(t)}` as StringKey));

/** Target card: name plus, for physical features, what kind of place it is. */
function setTargetLabel(target: Target) {
  ui.targetLabel.textContent = t(flyToKey(target));
  const name = placeName(target.name);
  ui.targetName.textContent = name;
  if (target.kind !== 'city') {
    const tag = document.createElement('span');
    tag.className = `kind kind-${target.kind} kind-${target.sub ?? target.kind}`;
    tag.textContent = t(kindKey(target));
    ui.targetName.append(' ', tag);
  }
  ui.progress.hidden = target.kind !== 'river' || discoverOn;
}

/** Discover mode: the place under the helicopter, and below it the other waters and areas there. */
function showHover() {
  setTargetLabel(shownHover!);
  const names = game?.alsoOver.slice(0, CONFIG.discover.alsoMax).map((x) => placeName(x.name)) ?? [];
  ui.targetHint.textContent = names.length ? t('alsoOver', { names: names.join(' · ') }) : '';
}

function showToast(title: string, detail: string) {
  ui.toast.innerHTML = '';
  ui.toast.append(title);
  const small = document.createElement('small');
  small.textContent = detail;
  ui.toast.append(small);
  ui.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (ui.toast.hidden = true), 2600);
}

/** End screen name groups; kept so a language switch can redraw them. */
let overGroups: { title: StringKey; names: string[]; cls: string; note?: StringKey }[] = [];
function renderOverGroups() {
  const box = $('over-groups');
  box.innerHTML = '';
  for (const g of overGroups) {
    if (g.names.length === 0 && !g.note) continue;
    const div = document.createElement('div');
    div.className = g.cls;
    const h = document.createElement('h3');
    h.textContent = t(g.title);
    const list = document.createElement('div');
    list.className = 'found-list';
    for (const n of g.names) {
      const s = document.createElement('span');
      s.className = g.cls;
      s.textContent = placeName(n);
      list.append(s);
    }
    if (g.note && g.names.length === 0) list.textContent = t(g.note);
    div.append(h, list);
    box.append(div);
  }
}

/** Basislijst mode: all names found. */
function endPractice(game: Game) {
  sfx.levelUp();
  const secs = Math.round(game.elapsed);
  track(`finish/${scoreId()}/${Math.floor(secs / 60)}m`);
  const prevBest = readNumber(bestTimeKey(scoreId()));
  if (!prevBest || secs < prevBest) write(bestTimeKey(scoreId()), String(secs));
  $('over-title').dataset.i18n = 'done';
  $('over-title').textContent = t('done');
  $('final-score').textContent = clock(secs);
  $('final-label').textContent = t('timeLabel');
  $('final-best').textContent = !prevBest || secs < prevBest ? t('newBestTime') : t('bestTime', { t: clock(prevBest) });
  // Worth practising: the skipped names and the three that took longest (if clearly long).
  const avg = game.elapsed / Math.max(1, game.found.length);
  const slow = [...game.found].sort((a, b) => b.secs - a.secs).slice(0, 3).filter((f) => f.secs > avg * 1.5).map((f) => f.target);
  const again = [...new Set([...game.skipped, ...slow])].map((c) => c.name);
  overGroups = [{ title: 'groupPractise', names: again, cls: 'practise', note: 'perfect' }];
  renderOverGroups();
  show('over');
}

function endGame() {
  if (!game) return;
  if (game.practice) return endPractice(game);
  $('over-title').dataset.i18n = 'timeUp';
  $('over-title').textContent = t('timeUp');
  sfx.over();
  const score = game.found.length;
  track(`finish/${scoreId()}/${scoreBucket(score)}`);
  const prevBest = readNumber(bestKey(scoreId()));
  if (score > prevBest) write(bestKey(scoreId()), String(score));

  $('final-score').textContent = String(score);
  $('final-label').textContent = plural('placesFound', score);
  $('final-best').textContent =
    score > prevBest && score > 0 ? t('newBest') : prevBest > 0 ? t('bestShort', { n: prevBest }) : '';
  // Not found: the skipped names and the one you were looking for when time ran out.
  const missed = [...new Set([...game.skipped, ...(game.target ? [game.target] : [])])].map((c) => c.name);
  overGroups = [
    { title: 'groupFound', names: game.found.map((f) => f.target.name), cls: 'found' },
    { title: 'groupMissed', names: missed, cls: 'missed' },
  ];
  renderOverGroups();
  show('over');
}

function start() {
  if (!mapData) return; // map still loading
  track(`start/${scoreId()}`);
  sfx.unlock();
  newGame(true);
}

function togglePause() {
  if (state === 'playing') show('paused');
  else if (state === 'paused') {
    sfx.unlock(); // the sound may have been stopped while the page was in the background
    show('playing');
  }
}

function toggleMute() {
  sfx.muted = !sfx.muted;
  updateMuteLabel();
}

function updateMuteLabel() {
  ui.mute.textContent = t(sfx.muted ? 'soundOff' : 'soundOn');
}

// ---------- Language ----------

/** Untranslated pieces used in static texts (names, links). */
const STATIC_PARAMS = {
  keys: 'WASD',
  osm: '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
  ne: '<a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a>',
  gn: '<a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a>',
  cbs: '<a href="https://www.pdok.nl/" target="_blank" rel="noopener">CBS/Kadaster (PDOK)</a>',
  // The game Topo Heli is based on (names are never translated or transliterated).
  game: '<i>Topografie Nederland</i>',
  maker: 'Radarsoft',
  platform: 'Commodore 64',
  goatcounter: '<a href="https://www.goatcounter.com/" target="_blank" rel="noopener">GoatCounter</a>',
  tally: '<a href="https://tally.so/" target="_blank" rel="noopener">Tally</a>',
};

/** Fills every [data-i18n] element with its translation. */
function translateStatic() {
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    el.innerHTML = t(el.dataset.i18n as StringKey, STATIC_PARAMS);
  }
  updateMuteLabel();
  if (game?.target) setTargetLabel(game.target);
  else if (shownHover) showHover();
  if (game) $('final-label').textContent = game.practice ? t('timeLabel') : plural('placesFound', game.found.length);
  renderOverGroups();
  renderLangPicker();
  renderMapSelect();
  updateInsets();
}

/** Flag dropdown: current language as flag + abbreviation; opens a list of all languages. */
function renderLangPicker() {
  const box = $('lang');
  const current = LANGS.find((l) => l.id === getLang())!;
  box.innerHTML = '';
  const button = document.createElement('button');
  button.className = 'lang-current';
  button.type = 'button';
  button.title = t('language');
  button.setAttribute('aria-haspopup', 'listbox');
  button.setAttribute('aria-expanded', 'false');
  button.innerHTML = `${flagSvg(current.flag)}<span>${current.short}</span><span class="caret">▾</span>`;
  const list = document.createElement('ul');
  list.className = 'lang-list';
  list.setAttribute('role', 'listbox');
  list.hidden = true;
  for (const l of LANGS) {
    const item = document.createElement('li');
    item.setAttribute('role', 'option');
    item.setAttribute('aria-selected', String(l.id === current.id));
    item.tabIndex = 0;
    item.innerHTML = `${flagSvg(l.flag)}<b>${l.short}</b><span>${l.label}</span>`;
    const choose = () => {
      setLang(l.id);
      track(`language/${l.id}`);
      // The picker was rendered anew: focus back on its button.
      document.querySelector<HTMLElement>('.lang-current')?.focus();
    };
    item.onclick = choose;
    list.append(item);
  }
  const items = [...list.children] as HTMLElement[];
  const open = (on: boolean) => {
    list.hidden = !on;
    button.setAttribute('aria-expanded', String(on));
    if (on) items[LANGS.indexOf(current)].focus();
  };
  button.onclick = (e) => {
    e.stopPropagation();
    open(list.hidden);
  };
  button.onkeydown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') (e.preventDefault(), open(true));
  };
  // Arrows / Home / End move through the list, Enter or Space picks, Escape closes it.
  list.onkeydown = (e) => {
    const i = items.indexOf(e.target as HTMLElement);
    const next = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: items.length - 1 }[e.key];
    if (next !== undefined) items[Math.max(0, Math.min(items.length - 1, next))].focus();
    else if (e.key === 'Enter' || e.key === ' ') items[i]?.click();
    else if (e.key === 'Escape') (open(false), button.focus());
    else return;
    e.preventDefault();
  };
  // Tabbing out of the list closes it.
  list.addEventListener('focusout', (e) => {
    if (!list.contains(e.relatedTarget as Node | null)) open(false);
  });
  box.append(button, list);
}
document.addEventListener('click', () => {
  const list = document.querySelector<HTMLElement>('.lang-list');
  if (list) list.hidden = true;
  document.querySelector('.lang-current')?.setAttribute('aria-expanded', 'false');
});
onLangChange(translateStatic);

// ---------- Controls ----------

$('btn-start').onclick = start;
$<HTMLSelectElement>('region').onchange = (e) => {
  const def = MAPS.find((m) => m.id === (e.target as HTMLSelectElement).value);
  if (def) void selectMap(def);
};
const setMode = (mode: 'free' | 'list' | 'discover') => {
  if (practiceOn === (mode === 'list') && discoverOn === (mode === 'discover')) return;
  practiceOn = mode === 'list';
  discoverOn = mode === 'discover';
  saveOption(practiceOn, PRACTICE_KEY);
  saveOption(discoverOn, DISCOVER_KEY);
  void optionChanged();
};
ui.modeFree.onclick = () => setMode('free');
ui.modeList.onclick = () => setMode('list');
ui.modeDiscover.onclick = () => setMode('discover');
ui.physicalOption.onchange = () => {
  physicalOn = ui.physicalOption.checked;
  saveOption(physicalOn);
  void optionChanged();
};
async function optionChanged() {
  renderMapSelect();
  if (wantsPhysical() && mapData && !mapData.physical) {
    const def = mapDef;
    const physical = await def.loadPhysical?.();
    // Ignore if the player switched maps while it loaded.
    if (def !== mapDef || !mapData) return;
    mapData = { ...mapData, physical };
    renderMapSelect(); // the Basislijst count includes the waters and areas
  }
  // Not while a game started during the load is running: the new data is for the next game.
  if (state === 'menu') newGame(false); // redraw the menu background with/without the detailed water
}
$('btn-again').onclick = start;
$('btn-menu').onclick = () => {
  newGame(false);
  renderMapSelect();
  show('menu');
};
$('btn-quit').onclick = $('btn-menu').onclick;
$('btn-resume').onclick = togglePause;
$('btn-pause').onclick = togglePause;
$('btn-skip').onclick = () => state === 'playing' && game?.skip();
ui.mute.onclick = toggleMute;
/** Feedback form, told which map and mode the player was on. */
const feedback = (type: 'feedback' | 'map-request' = 'feedback') => {
  track(type);
  const mode = discoverOn ? 'ontdekken' : practiceOn ? 'basislijst' : !physicalOn ? 'vrij' : physicalKind().feedback;
  void openFeedback({ type, map: mapDef.id, mode, lang: getLang() });
};
$('btn-feedback').onclick = () => feedback();
$('btn-feedback-over').onclick = $('btn-feedback').onclick;

/** Share the game: the share sheet on phones, otherwise the text and link go to the clipboard. */
async function share(button: HTMLElement) {
  track('share');
  const text = state !== 'over' || !game
    ? t('shareText')
    : game.practice
      ? t('shareTime', { map: mapName(mapDef), t: clock(Math.round(game.elapsed)) })
      : t('shareScore', { map: mapName(mapDef), n: game.found.length });
  const url = new URL('./', location.href).href;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    await navigator.share({ title: 'Topo Heli', text, url }).catch(() => {}); // cancelled
    return;
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
  } catch {
    // No clipboard (http, permission denied): show the text to copy by hand.
    prompt(button.textContent ?? '', `${text} ${url}`);
    return;
  }
  button.textContent = t('linkCopied');
  setTimeout(() => (button.innerHTML = t(button.dataset.i18n as StringKey)), 2000);
}
$('btn-share').onclick = (e) => void share(e.currentTarget as HTMLElement);
$('btn-share-over').onclick = $('btn-share').onclick;

window.addEventListener('keydown', (e) => {
  if (e.repeat || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
  else if (e.code === 'KeyN' && state === 'playing') game?.skip();
  else if (e.code === 'KeyM') toggleMute();
  else if (
    (e.code === 'Enter' || e.code === 'Space') &&
    (state === 'menu' || state === 'over') &&
    // On a focused button, list or link the key is that control's own action.
    !(e.target as Element).closest?.('button, select, input, summary, a, [role=option]')
  ) {
    e.preventDefault();
    start();
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'playing') show('paused');
});
window.addEventListener('resize', () => {
  renderer?.resize();
  updateInsets();
});
/** Moving the window to a screen with another pixel ratio does not always fire `resize`. */
function watchPixelRatio() {
  matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener(
    'change',
    () => {
      renderer?.resize();
      watchPixelRatio();
    },
    { once: true },
  );
}
watchPixelRatio();

// ---------- Main loop ----------

function updateHud() {
  if (!game) return;
  if (game.discover) {
    // The card shows the place under the helicopter; hidden (keeping its room) otherwise.
    const also = game.alsoOver.map((x) => x.name).join('|');
    if (game.hovered !== shownHover || also !== shownAlso) {
      shownHover = game.hovered;
      shownAlso = also;
      if (shownHover) showHover();
      ui.targetCard.style.visibility = shownHover ? '' : 'hidden';
    }
    return;
  }
  // Basislijst mode: the clock counts up and the score shows found / total.
  const secs = game.practice ? Math.floor(game.elapsed) : Math.ceil(game.timeLeft);
  ui.timer.textContent = clock(secs);
  ui.timer.classList.toggle('low', !game.practice && secs <= 15 && state === 'playing');
  ui.score.textContent = game.practice ? `${game.found.length}/${game.targets.length}` : String(game.found.length);
  ui.scoreLabel.textContent = plural('found', game.found.length);
  ui.level.textContent = String(game.level);
  ui.level.parentElement!.hidden = game.practice;

  const visible = game.targetVisible;
  const kind = game.target?.kind;
  const progress = game.riverProgress;
  (ui.progress.firstElementChild as HTMLElement).style.width = `${Math.round(progress * 100)}%`;
  const target = game.target;
  const follow: StringKey = target?.sub === 'canal' ? 'followCanal' : target?.sub === 'dike' ? 'followDike' : 'followRiver';
  ui.targetHint.textContent =
    kind === 'river' && progress > 0
      ? t(follow, { p: Math.round(progress * 100) })
      : game.areaTooShallow
        ? t('hintAreaDeeper')
        : visible && target
          ? t(hintKey(target))
          : '';
  if (visible && !wasVisible) sfx.reveal();
  wasVisible = visible;

  if (!game.practice && secs < lastWholeSecond && secs <= 10 && secs > 0) sfx.tick();
  lastWholeSecond = secs;
}

function frame(now: number) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  if (game && renderer) {
    if (state === 'playing') {
      if (input.steering) game.flyTo = null;
      const aim = input.takeAim();
      if (aim) {
        const p = renderer.toWorld(aim.x, aim.y);
        game.setFlyTo(p.x, p.y);
      }
      game.update(dt, input.direction());
      updateHud();
    }
    renderer.render(state === 'paused' ? 0 : dt, state === 'playing' ? input.joystick : null);
  }
  requestAnimationFrame(frame);
}

// "How to play" is open until the player has seen it once, then stays as they leave it.
const HOWTO_KEY = `${STORAGE_PREFIX}howto`;
const howtoBox = $<HTMLDetailsElement>('howto-box');
howtoBox.open = read(HOWTO_KEY) !== 'closed';
if (!read(HOWTO_KEY)) write(HOWTO_KEY, 'closed');
// Setting `open` above also fires a toggle event; only store what the player changed.
let howtoOpen = howtoBox.open;
howtoBox.ontoggle = () => {
  if (howtoBox.open === howtoOpen) return;
  howtoOpen = howtoBox.open;
  write(HOWTO_KEY, howtoBox.open ? 'open' : 'closed');
};

document.documentElement.lang = getLang();
translateStatic();
initStats();
track(`language-on-load/${getLang()}`);
void selectMap(mapDef);
requestAnimationFrame(frame);

// Debug handle for automated tests / tinkering in the dev console.
// `__map()`: the chosen map, and whether its data (with physical data when wanted) has loaded.
if (import.meta.env.DEV) {
  Object.assign(window, {
    __game: () => game,
    __renderer: () => renderer,
    __map: () => ({ id: mapDef.id, ready: !!mapData && (!wantsPhysical() || !!mapData.physical) }),
  });
}
