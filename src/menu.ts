import { CONFIG } from './config';
import { $, clock } from './dom';
import type { GameMode } from './game';
import { flagSvg } from './flags';
import { getLang, LANGS, plural, setLang, t, tAll, type StringKey } from './i18n';
import { mapName, MAPS, topMap } from './maps';
import type { MapData, MapDefinition } from './maps/types';
import { track } from './stats';
import { bestScore, bestTime, read, scoreId, write } from './storage';

/** What the menu shows: the chosen map, its data once loaded, and the player's choices. */
export interface MenuState {
  map: MapDefinition;
  data: MapData | null;
  mode: GameMode;
  physical: boolean;
  /** Basislijst mode: the share of the names asked (1 = all; maps with practiceSizes only). */
  share: number;
}

/** The share of the list a Basislijst game asks on this map: the chosen one where the map offers sizes. */
export const practiceShare = (s: Pick<MenuState, 'map' | 'mode' | 'share'>) => (s.mode === 'list' && s.map.practiceSizes ? s.share : 1);

/** Number of names asked out of n for a share (rounded down, as Game's randomPart). */
const sizeOf = (share: number, n: number) => Math.floor(share * n);

/**
 * Physical data is needed for the physical option, for the Basislijst mode (waters, areas) and on
 * maps where it is part of every game (the US states).
 */
export const wantsPhysical = (s: Pick<MenuState, 'map' | 'mode' | 'physical'>) => s.physical || s.mode === 'list' || !!s.map.physicalAlways;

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
export const physicalKind = (m: MapDefinition) => PHYSICAL_KINDS[m.physicalKind ?? 'default'];

/** Number of names in the Basislijst mode for the loaded map. */
function practiceCount({ map, data }: MenuState) {
  if (!data) return 0;
  const p = data.physical;
  const all = map.practiceList === 'all';
  const physical = p ? [...p.rivers, ...p.lakes, ...p.mountains, ...(p.areas ?? []), ...(p.landmarks ?? [])].filter((x) => all || x.core).length : 0;
  return data.cities.filter((c) => all || c.listed).length + physical;
}

/** Basislijst mode texts with the number of names, per kind of list (MapDefinition.practiceList). */
function practiceText(map: MapDefinition, key: 'modeListDesc' | 'howtoPractice', extra: StringKey, n: number) {
  if (!n) return '';
  if (map.practiceList === 'all') return t(`${key}All`, { n });
  if (map.practiceList === 'selection') return t(`${key}Selection`, { n });
  if (map.practiceList === 'states') return t(`${key}States`, { n });
  const list = '<i>basislijst topografie</i>';
  return t(key, { n, names: plural('names', n), list, extra: map.parent ? t(extra) : '' });
}

// ---------- Map buttons ----------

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

/** Handlers the menu calls; set once by initMenu. */
let handlers: { selectMap: (m: MapDefinition) => void; requestMap: () => void; setShare: (share: number) => void };

/**
 * Sets up the menu: the map buttons' handlers, the font fitting, the language list's closing and
 * the "How to play" box.
 */
export function initMenu(h: typeof handlers) {
  handlers = h;
  // Fit the map names also when the menu first gets its size (it may be hidden while rendering)
  // and when its width changes. Only the width: fitMapNames changes the height itself. Deferred
  // to the next frame, as resizing the observed element inside its own callback is a
  // ResizeObserver loop error.
  let mapSelectWidth = 0;
  new ResizeObserver(([entry]) => {
    if (entry.contentRect.width === mapSelectWidth) return;
    mapSelectWidth = entry.contentRect.width;
    requestAnimationFrame(fitMapNames);
  }).observe($('map-select'));

  document.addEventListener('click', () => {
    const list = document.querySelector<HTMLElement>('.lang-list');
    if (list) list.hidden = true;
    document.querySelector('.lang-current')?.setAttribute('aria-expanded', 'false');
  });

  // "How to play" is open until the player has seen it once, then stays as they leave it.
  const howtoBox = $<HTMLDetailsElement>('howto-box');
  howtoBox.open = read('howto') !== 'closed';
  if (!read('howto')) write('howto', 'closed');
  // Setting `open` above also fires a toggle event; only store what the player changed.
  let howtoOpen = howtoBox.open;
  howtoBox.ontoggle = () => {
    if (howtoBox.open === howtoOpen) return;
    howtoOpen = howtoBox.open;
    write('howto', howtoBox.open ? 'open' : 'closed');
  };
}

/** The menu for this map, mode and options: map buttons, sub-map list, mode, options, how-to, best score. */
export function renderMenu(s: MenuState) {
  const { map, mode } = s;
  const box = $('map-select');
  box.innerHTML = '';
  for (const m of MAPS.filter((x) => !x.parent)) {
    const b = document.createElement('button');
    b.dataset.map = m.id;
    b.innerHTML = `${m.flag ? flagSvg(m.flag) : ''}<span>${mapName(m)}</span>`;
    b.classList.toggle('active', m === topMap(map));
    b.setAttribute('aria-pressed', String(m === topMap(map)));
    b.onclick = () => handlers.selectMap(m);
    box.append(b);
  }
  // Last in the row: not a map but the feedback form, opened on its "request a map" page.
  const request = document.createElement('button');
  request.className = 'map-request';
  request.innerHTML = `${flagSvg('request')}<span>${t('requestMap')}</span>`;
  request.onclick = () => handlers.requestMap();
  box.append(request);
  fitMapNames();
  renderSubMaps(map);
  // Time bonus per level differs per map (e.g. Flevoland: +0:30).
  $('howto-levels').innerHTML = t('howtoLevels', { bonus: clock(map.time?.levelBonus ?? CONFIG.levelTimeBonus) });
  // Game mode: "Find them all" (Basislijst) always has its waters and areas, so no physical
  // switch then.
  const modeList = $<HTMLButtonElement>('mode-list');
  modeList.disabled = !map.practice;
  modeList.title = map.practice ? '' : t('modeListUnavailable');
  for (const [id, m] of [
    ['mode-free', 'free'],
    ['mode-list', 'list'],
    ['mode-discover', 'discover'],
  ] as const) {
    $(id).classList.toggle('active', m === mode);
    $(id).setAttribute('aria-pressed', String(m === mode));
  }
  const n = practiceCount(s);
  const share = practiceShare(s);
  $('mode-desc').innerHTML =
    mode === 'discover'
      ? t('modeDiscoverDesc')
      : mode !== 'list'
        ? t('modeFreeDesc')
        : share < 1 && n
          ? t('modeListDescPart', { n: sizeOf(share, n), total: n })
          : practiceText(map, 'modeListDesc', 'modeListExtra', n);
  $('howto-levels').hidden = mode !== 'free';
  $('howto-flash').hidden = mode === 'discover';
  $('howto-discover').hidden = mode !== 'discover';
  $('btn-skip').textContent = t(mode === 'list' ? 'skipPractice' : 'skip');
  // Physical features: off for maps without them; always on (fixed) in "Find them all"; off
  // where they are part of every game (the US states, explained in the how-to instead).
  const option = $<HTMLInputElement>('opt-physical');
  option.disabled = !map.loadPhysical || mode === 'list' || !!map.physicalAlways;
  option.checked = !!map.loadPhysical && !map.physicalAlways && wantsPhysical(s);
  // Find them all on a whole country: how many names, in the physical switch's place.
  const sizes = mode === 'list' && !!map.practiceSizes;
  option.closest('label')!.hidden = sizes;
  renderSizes(sizes, s.share, n);
  // The Netherlands: "Waters" or "Waters & areas" instead of mountains, rivers & lakes.
  const kind = physicalKind(map);
  $('physical-label').innerHTML = t(`physicalOption${kind.suffix}`);
  $('howto-physical').innerHTML = map.physicalAlways ? t('howtoStates') : kind.howto.map((k) => t(k)).join(' ');
  $('howto-physical').hidden = !option.checked && !(map.physicalAlways && mode !== 'discover');
  $('howto-practice').hidden = mode !== 'list';
  if (mode === 'list') $('howto-practice').innerHTML = practiceText(map, 'howtoPractice', 'practiceExtra', n) + (sizes && n ? ' ' + t('howtoPracticeSizes') : '');
  const id = scoreId(map, mode, s.physical, share);
  const best = mode === 'list' ? bestTime(id) : mode === 'free' ? bestScore(id) : 0;
  $('best').innerHTML =
    best <= 0 ? '' : mode === 'list'
      ? share < 1
        ? t('bestPracticeSize', { map: mapName(map), n: sizeOf(share, n), t: clock(best) })
        : t('bestPractice', { map: mapName(map), t: clock(best) })
      : t(s.physical ? `bestPhysical${kind.suffix}` : 'best', { map: mapName(map), n: best });
}

/** The "25 · 50 · 75 · all 100" switch (n: the whole list's size; 0 while the map loads). */
function renderSizes(shown: boolean, share: number, n: number) {
  const box = $('list-size');
  box.hidden = !shown;
  box.innerHTML = '';
  if (!shown) return;
  box.setAttribute('aria-label', t('sizeLabel'));
  for (const x of [...CONFIG.practiceShares, 1]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = x === 1 ? t('sizeAll', { n: n || '' }).trim() : String(n ? sizeOf(x, n) : Math.round(x * 100));
    b.classList.toggle('active', x === share);
    b.setAttribute('aria-pressed', String(x === share));
    b.onclick = () => handlers.setShare(x);
    box.append(b);
  }
}

/**
 * Sub-maps (provinces, regions) of the chosen map: a list with the whole map first. Every settings
 * row is always there (what does not apply is disabled), so the menu keeps its layout when
 * switching maps and modes.
 */
function renderSubMaps(map: MapDefinition) {
  const top = topMap(map);
  const subs = MAPS.filter((x) => x.parent === top.id);
  const select = $<HTMLSelectElement>('region');
  select.innerHTML = '';
  select.disabled = subs.length === 0;
  // Maps with a `group` come under its heading (landsdelen, provinces; the whole-US maps).
  const groups = new Map<string, HTMLOptGroupElement>();
  for (const m of [top, ...subs]) {
    const o = document.createElement('option');
    o.value = m.id;
    o.textContent = m !== top ? mapName(m) : subs.length && top.allKey ? t(top.allKey) : mapName(m);
    o.selected = m === map;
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
}

// ---------- Language ----------

/** Flag dropdown: current language as flag + abbreviation; opens a list of all languages. */
export function renderLangPicker() {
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
