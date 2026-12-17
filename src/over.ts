import { CONFIG } from './config';
import { $, clock } from './dom';
import type { Game } from './game';
import { placeName, plural, t, type StringKey } from './i18n';
import { scoreBucket, track } from './stats';
import { bestScore, bestTime, saveBestScore, saveBestTime } from './storage';

/** End screen name groups; kept so a language switch can redraw them. */
let groups: { title: StringKey; names: string[]; cls: string; note?: StringKey }[] = [];
/** The game shown on the end screen. */
let shown: Game | undefined;
/** Find them all with fewer names: the next size (share of the list), offered on the end screen. */
let nextShare: number | undefined;

/** The "Next step: try 50" button (its click handler is set by main). */
function renderNext() {
  const button = $('btn-next-size');
  button.hidden = !shown || nextShare === undefined;
  if (button.hidden) return;
  const total = shown!.listTotal;
  const size = nextShare === 1 ? t('sizeAll', { n: total }) : String(Math.floor(nextShare! * total));
  button.textContent = t('nextSize', { size });
  button.dataset.share = String(nextShare);
}

function renderGroups() {
  const box = $('over-groups');
  box.innerHTML = '';
  for (const g of groups) {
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

/** Redraws the end screen's texts that are not [data-i18n] (after a language switch). */
export function translateOver() {
  if (shown) $('final-label').textContent = shown.practice ? t('timeLabel') : plural('placesFound', shown.found.length);
  renderGroups();
  renderNext();
}

/** Basislijst mode: all names found. Shows the time and what is worth practising. */
function showPractice(game: Game, id: string) {
  const secs = Math.round(game.elapsed);
  track(`finish/${id}/${Math.floor(secs / 60)}m`);
  const prevBest = bestTime(id);
  if (!prevBest || secs < prevBest) saveBestTime(id, secs);
  $('over-title').dataset.i18n = 'done';
  $('over-title').textContent = t('done');
  $('final-score').textContent = clock(secs);
  $('final-label').textContent = t('timeLabel');
  $('final-best').textContent = !prevBest || secs < prevBest ? t('newBestTime') : t('bestTime', { t: clock(prevBest) });
  // Worth practising: the skipped names and the three that took longest (if clearly long).
  const avg = game.elapsed / Math.max(1, game.found.length);
  const slow = [...game.found].sort((a, b) => b.secs - a.secs).slice(0, 3).filter((f) => f.secs > avg * 1.5).map((f) => f.target);
  const again = [...new Set([...game.skipped, ...slow])].map((c) => c.name);
  groups = [{ title: 'groupPractise', names: again, cls: 'practise', note: 'perfect' }];
}

/** Against the clock: time is up. Shows the score, what was found and what was missed. */
function showTimeUp(game: Game, id: string) {
  $('over-title').dataset.i18n = 'timeUp';
  $('over-title').textContent = t('timeUp');
  const score = game.found.length;
  track(`finish/${id}/${scoreBucket(score)}`);
  const prevBest = bestScore(id);
  if (score > prevBest) saveBestScore(id, score);
  $('final-score').textContent = String(score);
  $('final-label').textContent = plural('placesFound', score);
  $('final-best').textContent = score > prevBest && score > 0 ? t('newBest') : prevBest > 0 ? t('bestShort', { n: prevBest }) : '';
  // Not found: the skipped names and the one you were looking for when time ran out.
  const missed = [...new Set([...game.skipped, ...(game.target ? [game.target] : [])])].map((c) => c.name);
  groups = [
    { title: 'groupFound', names: game.found.map((f) => f.target.name), cls: 'found' },
    { title: 'groupMissed', names: missed, cls: 'missed' },
  ];
}

/**
 * Fills the end screen for a finished game (score id: see storage.scoreId) and stores a new best.
 * `share`: Find them all's share of the list (1 = all); below 1 the next size is offered.
 */
export function fillOver(game: Game, id: string, share = 1) {
  shown = game;
  const shares = [...CONFIG.practiceShares, 1];
  nextShare = game.practice && share < 1 ? shares[shares.indexOf(share) + 1] : undefined;
  renderNext();
  if (game.practice) showPractice(game, id);
  else showTimeUp(game, id);
  renderGroups();
}
