import { STORAGE_PREFIX } from './env';
import type { GameMode } from './game';
import type { MapDefinition } from './maps/types';

/** Stored value, or null when there is none or storage is unavailable (blocked, private mode). */
export function read(key: string): string | null {
  try {
    return localStorage.getItem(STORAGE_PREFIX + key);
  } catch {
    return null;
  }
}

/** Stores a value; without storage it just isn't remembered. */
export function write(key: string, value: string) {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, value);
  } catch {
    /* not remembered */
  }
}

const readNumber = (key: string) => Number(read(key)) || 0;
const readOption = (key: string) => read(key) === '1';
const writeOption = (key: string, on: boolean) => write(key, on ? '1' : '0');

// ---------- Choices (one for all maps) ----------

/** The physical-features option. */
export const loadPhysical = () => readOption('physical');
export const savePhysical = (on: boolean) => writeOption('physical', on);

/** The stored game mode, as far as the map offers it. Two switches, as before the modes were one choice. */
export const loadMode = (def: MapDefinition): GameMode =>
  readOption('discover') ? 'discover' : def.practice && readOption('practice') ? 'list' : 'free';
export function saveMode(mode: GameMode) {
  writeOption('practice', mode === 'list');
  writeOption('discover', mode === 'discover');
}

/** Basislijst mode: the share of the names asked (MapDefinition.practiceSizes); 1 = all, the default. */
export const loadPracticeShare = () => {
  const pct = Number(read('practiceSize'));
  return pct > 0 && pct < 100 ? pct / 100 : 1;
};
export const savePracticeShare = (share: number) => write('practiceSize', String(Math.round(share * 100)));

// ---------- Best scores ----------

/**
 * Score key of a map + mode, e.g. `nl-utrecht+list`, `germany+physical`; a Basislijst game with
 * fewer names gets its percentage: `germany+list25`.
 */
export const scoreId = (map: MapDefinition, mode: GameMode, physical: boolean, share = 1) =>
  mode === 'list' && share < 1 ? `${map.id}+list${Math.round(share * 100)}` : mode !== 'free' ? `${map.id}+${mode}` : physical ? `${map.id}+physical` : map.id;

/** Best score (places found) per score id; 0 = none yet. */
export const bestScore = (id: string) => readNumber(`best:${id}`);
export const saveBestScore = (id: string, n: number) => write(`best:${id}`, String(n));
/** Basislijst mode: fastest time in seconds per score id (0 = none yet). */
export const bestTime = (id: string) => readNumber(`besttime:${id}`);
export const saveBestTime = (id: string, secs: number) => write(`besttime:${id}`, String(secs));
