import './style.css';
import { Sfx } from './audio';
import hoHoHoUrl from './assets/ho-ho-ho.mp3';
import sleighBellsUrl from './assets/sleigh-bells.mp3';
import { isSleighTime } from './sleigh';
import { CONFIG } from './config';
import { $, clock } from './dom';
import { Game, type GameMode } from './game';
import { Input } from './input';
import { mapName, MAPS } from './maps';
import type { MapData, MapDefinition } from './maps/types';
import { openFeedback } from './feedback';
import { initMenu, physicalKind, practiceShare, renderLangPicker, renderMenu, wantsPhysical as menuWantsPhysical } from './menu';
import { fillOver, translateOver } from './over';
import { Renderer } from './renderer';
import { initStats, track } from './stats';
import { loadMode, loadPhysical, loadPracticeShare, saveMode, savePhysical, savePracticeShare, scoreId as storedScoreId } from './storage';
import { getLang, htmlLang, onLangChange, placeName, plural, setPlaceNames, t, type StringKey } from './i18n';
import type { Target } from './targets';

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
  mute: $('btn-mute'),
  zoomIn: $('btn-zoom-in'),
  zoomOut: $('btn-zoom-out'),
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
/** "Mountains, rivers & lakes" option: one choice for all maps (off on maps without them). */
let physicalOn = false;
/** Game mode: one choice for all maps ('list' falls back to 'free' on maps without a list). */
let mode: GameMode = 'free';
/** Find them all: the chosen share of the names (one choice for all maps; only where the map offers sizes). */
let listSize = loadPracticeShare();
/** Discover mode: the place shown in the target card. */
let shownHover: Target | undefined;
/** Discover mode: the names under the card, to redraw only when they change. */
let shownAlso = '';

/** Score key for the current map + mode. */
const scoreId = () => storedScoreId(mapDef, mode, physicalOn, listShare());
/** The share of the names this map's Find them all asks (1 = all). */
const listShare = () => practiceShare({ map: mapDef, mode, share: listSize });
/** Physical data is needed for the physical option and for the Basislijst mode. */
const wantsPhysical = () => menuWantsPhysical({ map: mapDef, mode, physical: physicalOn });
const renderMapSelect = () => renderMenu({ map: mapDef, data: mapData, mode, physical: physicalOn, share: listSize });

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

async function selectMap(def: MapDefinition) {
  mapDef = def;
  mapData = null;
  physicalOn = !!def.loadPhysical && !def.physicalAlways && loadPhysical();
  mode = loadMode(def);
  renderMapSelect();
  const withPhysical = wantsPhysical();
  const [data, physical, names] = await Promise.all([def.load(), withPhysical ? def.loadPhysical?.() : undefined, def.loadNames?.()]);
  // Ignore if the player picked another map while this one loaded.
  if (def !== mapDef) return;
  setPlaceNames(def.placeNames, names);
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
    mode,
    listAll: mapDef.practiceList === 'all',
    listShare: listShare(),
  });
  renderer = new Renderer(canvas, minimap, game, mapData.geo, mapDef.viewKm, physical);
  wasVisible = false;
  lastWholeSecond = Math.ceil(game.timeLeft);
  ui.toast.hidden = true;
  // Discover mode: only the card (when over a place); no clock, score or skipping.
  const discover = mode === 'discover';
  ui.timer.hidden = ui.stats.hidden = ui.skip.hidden = discover;
  ui.zoomIn.hidden = ui.zoomOut.hidden = !discover;
  input.zoomable = discover;
  ui.targetLabel.hidden = discover;
  document.querySelector('.hud-top')!.classList.toggle('discover', discover);
  ui.targetHint.textContent = '';
  ui.targetCard.style.visibility = discover ? 'hidden' : '';
  ui.targetHint.classList.toggle('also', discover);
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
const SUB = { canal: 'Canal', dike: 'Dike', water: 'Water', province: 'Province', voivodeship: 'Voivodeship', state: 'State', 'us-state': 'UsState', region: 'Region', island: 'Island', country: 'Country', range: 'Range', airport: 'Airport', historic: 'Historic' } as const;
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
  ui.progress.hidden = target.kind !== 'river' || mode === 'discover';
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

function endGame() {
  if (!game) return;
  if (game.practice) sfx.levelUp();
  else sfx.over();
  fillOver(game, scoreId(), listShare());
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
  // Buttons with only a symbol: the translated text as tooltip and for screen readers.
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n-title]')) {
    const text = t(el.dataset.i18nTitle as StringKey);
    el.title = el.dataset.key ? `${text} (${el.dataset.key})` : text;
    el.setAttribute('aria-label', text);
  }
  updateMuteLabel();
  if (game?.target) setTargetLabel(game.target);
  else if (shownHover) showHover();
  translateOver();
  renderLangPicker();
  renderMapSelect();
  updateInsets();
}

onLangChange(translateStatic);

// ---------- Controls ----------

$('btn-start').onclick = start;
$<HTMLSelectElement>('region').onchange = (e) => {
  const def = MAPS.find((m) => m.id === (e.target as HTMLSelectElement).value);
  if (def) void selectMap(def);
};
const setMode = (next: GameMode) => {
  if (next === mode) return;
  mode = next;
  saveMode(mode);
  void optionChanged();
};
ui.modeFree.onclick = () => setMode('free');
ui.modeList.onclick = () => setMode('list');
ui.modeDiscover.onclick = () => setMode('discover');
ui.physicalOption.onchange = () => {
  physicalOn = ui.physicalOption.checked;
  savePhysical(physicalOn);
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
/** Discover mode: zoom the map in (factor > 1) or out. */
const zoomBy = (factor: number) => {
  if (state === 'playing' && game?.discover) renderer?.zoomBy(factor);
};
ui.zoomIn.onclick = () => zoomBy(CONFIG.discover.zoomStep);
ui.zoomOut.onclick = () => zoomBy(1 / CONFIG.discover.zoomStep);
ui.mute.onclick = toggleMute;
/** Feedback form, told which map and mode the player was on. */
const feedback = (type: 'feedback' | 'map-request' = 'feedback') => {
  track(type);
  const formMode = mode === 'discover' ? 'ontdekken' : mode === 'list' ? 'basislijst' : physicalOn ? physicalKind(mapDef).feedback : 'vrij';
  void openFeedback({ type, map: mapDef.id, mode: formMode, lang: getLang() });
};
$('btn-feedback').onclick = () => feedback();
$('btn-feedback-over').onclick = $('btn-feedback').onclick;

/** Share the game: the share sheet on phones, otherwise the text and link go to the clipboard. */
async function share(button: HTMLElement) {
  track('share');
  const text = state !== 'over' || !game
    ? t('shareText')
    : game.practice
      ? t(listShare() < 1 ? 'shareTimeSize' : 'shareTime', { map: mapName(mapDef), n: game.targets.length, t: clock(Math.round(game.elapsed)) })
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
  else if (e.key === '+' || e.key === '=') zoomBy(CONFIG.discover.zoomStep);
  else if (e.key === '-') zoomBy(1 / CONFIG.discover.zoomStep);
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
      const zoom = input.takeZoom();
      if (game.discover) {
        if (zoom !== 1) renderer.zoomBy(zoom);
        game.zoom = renderer.currentZoom;
      }
      game.update(dt, input.direction());
      updateHud();
    }
    renderer.render(state === 'paused' ? 0 : dt, state === 'playing' ? input.joystick : null);
  }
  requestAnimationFrame(frame);
}

/** Find them all: how many names (a share of the list), one choice for all maps. */
function setShare(next: number) {
  if (next === listSize) return;
  listSize = next;
  savePracticeShare(listSize);
  void optionChanged();
}
// End screen: straight on to the next size.
$('btn-next-size').onclick = (e) => {
  setShare(Number((e.currentTarget as HTMLElement).dataset.share));
  start();
};

initMenu({ selectMap: (m) => void selectMap(m), requestMap: () => feedback('map-request'), setShare });
document.documentElement.lang = htmlLang();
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
