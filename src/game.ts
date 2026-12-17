import { CONFIG } from './config';
import type { MapData } from './maps/types';
import { dist, Projection } from './projection';
import { cityTargets, distanceTo, edgeDistance, nearestSample, physicalTargets, type Target } from './targets';

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/** Areas that are administrative units: in Discover mode, after the landscapes in them. */
const ADMIN_AREAS = new Set<Target['sub']>(['province', 'voivodeship', 'state', 'us-state']);

/**
 * 'free': against the clock, levels with more places; 'list' (Basislijst): only the listed
 * targets (physical features included), each once, the clock counts up and the game ends when all
 * are found; 'discover': no targets and no clock, names show up near the helicopter.
 */
export type GameMode = 'free' | 'list' | 'discover';

export interface GameOptions {
  /** Add mountains, rivers and lakes as targets (maps with physical data only). */
  physical?: boolean;
  /** Cities in play per level (see MapDefinition.pool); default CONFIG.poolSize. */
  pool?: { first: number; step: number };
  /** Start time and extra time per level (seconds); default CONFIG.startTime / levelTimeBonus. */
  time?: { start: number; levelBonus: number };
  /** Factor on the reveal radius (see MapDefinition.reveal). */
  reveal?: number;
  /** Factor on the helicopter speed (see MapDefinition.speed). */
  speed?: number;
  /** Default 'free'. */
  mode?: GameMode;
  /** Basislijst mode asks every target, not only the listed ones (maps without a list). */
  listAll?: boolean;
  /** Basislijst mode: ask only this share of the names, the best-known ones (default 1 = all). */
  listShare?: number;
}

/**
 * The best-known `share` of a Basislijst list, places and physical features in the same ratio as
 * in the whole list. Places come best-known first already; physical features go by level, the
 * kinds taking turns (each kind is stored best-known first: Rijn, Waal, Maas; Waddenzee, ...).
 */
export function bestKnown(targets: Target[], share: number): Target[] {
  if (share >= 1) return targets;
  const n = Math.floor(share * targets.length);
  const cities = targets.filter((t) => t.kind === 'city');
  const nCities = Math.round((n * cities.length) / targets.length);
  const turn = new Map<Target, number>();
  const seen = new Map<string, number>();
  for (const t of targets) {
    if (t.kind === 'city') continue;
    const key = `${t.kind}/${t.level ?? 0}`;
    turn.set(t, seen.get(key) ?? 0);
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  // Stable sort: same level and turn keep the stored order of the kinds.
  const physical = targets.filter((t) => t.kind !== 'city').sort((a, b) => (a.level ?? 0) - (b.level ?? 0) || turn.get(a)! - turn.get(b)!);
  return [...cities.slice(0, nCities), ...physical.slice(0, n - nCities)];
}

export interface Found {
  target: Target;
  /** Where it was found (label position; for rivers the spot on the river). */
  x: number;
  y: number;
  /** Seconds it took (since the previous find). */
  secs: number;
}

export type GameEvent =
  | { type: 'found'; found: Found; levelUp: boolean }
  | { type: 'skipped'; target: Target }
  | { type: 'target'; target: Target }
  | { type: 'over' };

export class Game {
  readonly projection: Projection;
  /**
   * All targets: cities from best to least known, listed (basislijst) places first (so they
   * enter the levels first); physical features follow and enter by level.
   */
  readonly targets: Target[];
  /** Basislijst mode: the number of names in the whole list (targets may be the best-known share of it). */
  readonly listTotal: number;
  /** World bounds in km; the helicopter cannot leave these. */
  readonly bounds: Bounds;

  heli = { x: 0, y: 0, vx: 0, vy: 0, heading: -Math.PI / 2 };
  /** Clicked or tapped point (km) the helicopter flies to; null when keys or the joystick steer. */
  flyTo: { x: number; y: number } | null = null;
  timeLeft: number;
  /** Extra seconds per level. */
  readonly levelBonus: number;
  elapsed = 0;
  found: Found[] = [];
  skipped: Target[] = [];
  /** Undefined until start() (the menu shows an idle game). */
  target?: Target;
  over = false;
  readonly mode: GameMode;
  /** Discover mode: places within CONFIG.discover.nameRadius, with their distance (km). */
  nearby: { target: Target; d: number }[] = [];
  /** Discover mode: the place the helicopter is over (shown in the target card). */
  hovered?: Target;
  /** Discover mode: the waters and areas the helicopter is also over (the card's second line). */
  alsoOver: Target[] = [];
  /** Discover mode: bounding boxes of rivers, lakes and areas, to skip far ones quickly. */
  private boxes = new Map<Target, Bounds>();
  /** Discover mode: surface (km²) of lakes and areas; where they overlap the smallest one wins. */
  private sizes = new Map<Target, number>();
  /** Discover mode: narrow lakes (shore to middle within the catch radius), found from near them too. */
  private narrow = new Set<Target>();
  /** Small countries (Malta, Andorra, ...): a few pixels on a continent map, found like a place. */
  private small = new Set<Target>();
  /** Basislijst mode: skipped targets, asked again once the others are done. */
  private later = new Set<Target>();
  private lastFoundAt = 0;
  /** River target: indexes of the course samples covered so far. */
  private covered = new Set<number>();

  private asked = new Set<Target>();
  /** targetDistance of the last position asked: it is read several times per frame. */
  private distCache = { target: undefined as Target | undefined, x: NaN, y: NaN, d: Infinity };
  private listeners: ((e: GameEvent) => void)[] = [];

  /** Scale for the distances in CONFIG (see CONFIG.referenceViewKm). */
  readonly distScale: number;
  private readonly revealFactor: number;
  private readonly speedFactor: number;
  /** Discover mode: the map zoom (set by main from the renderer); the speed scales with 1 / zoom. */
  zoom = 1;
  /** Number of best-known cities in play at a level. */
  private readonly poolSize: (level: number) => number;

  constructor(data: MapData, viewKm: number, options: GameOptions = {}) {
    this.distScale = viewKm / CONFIG.referenceViewKm;
    this.revealFactor = options.reveal ?? 1;
    this.speedFactor = options.speed ?? 1;
    this.mode = options.mode ?? 'free';
    this.timeLeft = options.time?.start ?? CONFIG.startTime;
    this.levelBonus = options.time?.levelBonus ?? CONFIG.levelTimeBonus;
    const pool = options.pool;
    this.poolSize = pool ? (level) => pool.first + pool.step * (level - 1) : CONFIG.poolSize;
    this.projection = new Projection(data.geo);
    const cities = cityTargets(data.cities, this.projection).sort(
      (a, b) => Number(!!b.listed) - Number(!!a.listed) || (a.rank ?? 0) - (b.rank ?? 0) || b.pop - a.pop,
    );
    const physical = (options.physical || this.practice) && data.physical ? physicalTargets(data.physical, this.projection) : [];
    // Discover mode: the best-known places only, in the order "Against the clock" adds them
    // (landsdelen: those best known in their own province).
    const shown = this.discover ? cities.filter((c, i) => (c.rank ?? i) < CONFIG.discover.places) : cities;
    const targets = [...shown, ...physical].filter((t) => !this.practice || options.listAll || t.listed);
    this.targets = this.practice ? bestKnown(targets, options.listShare ?? 1) : targets;
    this.listTotal = targets.length;
    for (const t of this.targets) {
      // The anchor is the deepest point: its depth is half the country's width.
      if (t.sub === 'country' && edgeDistance(t, t) < CONFIG.smallCountryShare * CONFIG.catchRadius * this.distScale) this.small.add(t);
    }
    if (this.discover) {
      for (const t of this.targets) {
        const pts = t.samples ?? t.rings?.flat();
        if (!pts) continue;
        const xs = pts.map((p) => p.x);
        const ys = pts.map((p) => p.y);
        this.boxes.set(t, { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) });
        if (t.rings) this.sizes.set(t, surface(t.rings) - surface(t.holes ?? []));
        // A lake's anchor is its deepest point, so this is half its width.
        if (t.kind === 'lake' && edgeDistance(t, t) < CONFIG.catchRadius * this.distScale) this.narrow.add(t);
      }
    }

    const rect = data.geo.projection?.rect;
    if (rect) {
      const [minX, minY, maxX, maxY] = rect;
      this.bounds = { minX, minY: -maxY, maxX, maxY: -minY };
    } else {
      const [minLon, minLat, maxLon, maxLat] = data.geo.bbox;
      const a = this.projection.project(minLon, maxLat);
      const b = this.projection.project(maxLon, minLat);
      this.bounds = { minX: a.x, minY: a.y, maxX: b.x, maxY: b.y };
    }

    // Start in the middle of the playable country.
    const xs = cities.map((c) => c.x);
    const ys = cities.map((c) => c.y);
    this.heli.x = (Math.min(...xs) + Math.max(...xs)) / 2;
    this.heli.y = (Math.min(...ys) + Math.max(...ys)) / 2;
  }

  /** Basislijst mode. */
  get practice() {
    return this.mode === 'list';
  }
  get discover() {
    return this.mode === 'discover';
  }

  on(fn: (e: GameEvent) => void) {
    this.listeners.push(fn);
  }

  private emit(e: GameEvent) {
    for (const fn of this.listeners) fn(e);
  }

  get level() {
    return Math.floor(this.found.length / CONFIG.citiesPerLevel) + 1;
  }

  get maxSpeed() {
    return (CONFIG.heli.maxSpeed * this.distScale * this.speedFactor) / this.zoom;
  }

  get revealRadius() {
    const level = this.practice ? CONFIG.practiceRevealLevel : this.level;
    return CONFIG.revealRadius(level) * this.distScale * this.revealFactor;
  }

  get targetDistance() {
    const c = this.distCache;
    const { x, y } = this.heli;
    if (c.target !== this.target || c.x !== x || c.y !== y) {
      Object.assign(c, { target: this.target, x, y, d: this.target ? distanceTo(this.target, this.heli) : Infinity });
    }
    return c.d;
  }

  get targetVisible() {
    return this.targetDistance <= this.revealRadius;
  }

  /** River course length (km) that must be covered to find the current river target. */
  private get riverRequired() {
    const t = this.target!;
    const { followKm, maxShare, sampleKm } = CONFIG.river;
    return Math.min(followKm * this.distScale, t.samples!.length * sampleKm * maxShare);
  }

  /** 0..1 progress of following the current river target (0 for other kinds). */
  get riverProgress() {
    if (this.target?.kind !== 'river') return 0;
    return Math.min(1, (this.covered.size * CONFIG.river.sampleKm) / this.riverRequired);
  }

  /** Area target: the helicopter is over it, but not yet deep enough inside. */
  get areaTooShallow() {
    const t = this.target;
    return t?.kind === 'area' && this.targetDistance === 0 && edgeDistance(t, this.heli) < t.depth!;
  }

  /** Course samples of the current river covered so far (for drawing the trail). */
  get coveredSamples() {
    const s = this.target?.samples;
    return s ? [...this.covered].map((i) => s[i]) : [];
  }

  start() {
    if (!this.discover) this.nextTarget();
  }

  /** Basislijst mode: any name not found yet; skipped ones only once the rest is done. */
  private nextPracticeTarget() {
    const found = new Set(this.found.map((f) => f.target));
    const left = this.targets.filter((t) => !found.has(t));
    if (left.length === 0) {
      this.target = undefined;
      this.over = true;
      this.emit({ type: 'over' });
      return;
    }
    let pool = left.filter((t) => t !== this.target && !this.later.has(t));
    if (pool.length === 0) pool = left.filter((t) => t !== this.target);
    if (pool.length === 0) pool = left;
    const target = this.pick(pool);
    this.later.delete(target);
    this.setTarget(target);
  }

  private nextTarget() {
    if (this.practice) return this.nextPracticeTarget();
    const poolFor = (level: number) => {
      const size = this.poolSize(level);
      return this.targets.filter(
        (t, rank) =>
          // Physical features only enter by level; cities also by population rank.
          ((t.kind === 'city' && rank < size && level >= (t.minLevel ?? 1)) || (t.level ?? Infinity) <= level) &&
          !this.asked.has(t),
      );
    };
    // When this level's pool is used up (e.g. by skipping), widen one level at a time.
    let pool = poolFor(this.level);
    for (let l = this.level + 1; pool.length === 0 && l < 100; l++) {
      pool = poolFor(l);
    }
    if (pool.length === 0) {
      // Everything has been asked: start over.
      this.asked.clear();
      pool = this.targets.filter((t) => t !== this.target);
    }
    // Listed (basislijst) items first, as long as the level has some left.
    const listed = pool.filter((t) => t.listed);
    if (listed.length > 0) pool = listed;
    const target = this.pick(pool);
    this.asked.add(target);
    this.setTarget(target);
  }

  /** A random target from the pool, not close to the helicopter when the pool allows. */
  private pick(pool: Target[]): Target {
    const farEnough = pool.filter((t) => distanceTo(t, this.heli) >= CONFIG.minTargetDistance * this.distScale);
    if (farEnough.length > 0) pool = farEnough;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  private setTarget(target: Target) {
    this.target = target;
    this.covered.clear();
    this.emit({ type: 'target', target });
  }

  skip() {
    if (this.over || !this.target) return;
    this.skipped.push(this.target);
    if (this.practice) {
      this.elapsed += CONFIG.practiceSkipPenalty;
      this.later.add(this.target);
    } else {
      this.timeLeft = Math.max(0, this.timeLeft - CONFIG.skipPenalty);
    }
    // The time spent on a skipped name does not count for the next one found.
    this.lastFoundAt = this.elapsed;
    this.emit({ type: 'skipped', target: this.target });
    this.nextTarget();
  }

  /** Sets the point to fly to (km), kept inside the bounds the helicopter can reach. */
  setFlyTo(x: number, y: number) {
    const b = this.bounds;
    this.flyTo = { x: Math.min(b.maxX, Math.max(b.minX, x)), y: Math.min(b.maxY, Math.max(b.minY, y)) };
  }

  /** Stick direction towards `p`, slowing down near it; ends the flight on arrival. */
  private steerTo(p: { x: number; y: number }): { x: number; y: number } {
    const h = this.heli;
    const maxSpeed = this.maxSpeed;
    if (
      Math.hypot(p.x - h.x, p.y - h.y) < (CONFIG.flyTo.arriveKm * this.distScale) / this.zoom &&
      Math.hypot(h.vx, h.vy) < maxSpeed * 0.05
    ) {
      this.flyTo = null;
      return { x: 0, y: 0 };
    }
    // Steer from where the inertia (see update) carries the helicopter, so it brakes in time.
    const lead = 1 / CONFIG.heli.responsiveness;
    const dx = p.x - (h.x + h.vx * lead);
    const dy = p.y - (h.y + h.vy * lead);
    const d = Math.hypot(dx, dy);
    if (d === 0) return { x: 0, y: 0 };
    const power = Math.min(1, (d * CONFIG.flyTo.gain) / maxSpeed);
    return { x: (dx / d) * power, y: (dy / d) * power };
  }

  update(dt: number, input: { x: number; y: number }) {
    if (this.over || (!this.target && !this.discover)) return;
    this.elapsed += dt;
    if (!this.practice && !this.discover) this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.over = true;
      this.emit({ type: 'over' });
      return;
    }

    // Velocity eases towards the stick direction: gives a bit of inertia.
    const h = this.heli;
    const { responsiveness, turnRate } = CONFIG.heli;
    const maxSpeed = this.maxSpeed;
    if (this.flyTo) input = this.steerTo(this.flyTo);
    const k = 1 - Math.exp(-responsiveness * dt);
    h.vx += (input.x * maxSpeed - h.vx) * k;
    h.vy += (input.y * maxSpeed - h.vy) * k;
    h.x += h.vx * dt;
    h.y += h.vy * dt;

    const b = this.bounds;
    if (h.x < b.minX || h.x > b.maxX) h.vx = 0;
    if (h.y < b.minY || h.y > b.maxY) h.vy = 0;
    h.x = Math.min(b.maxX, Math.max(b.minX, h.x));
    h.y = Math.min(b.maxY, Math.max(b.minY, h.y));

    // Nose turns towards the flying direction (or the stick when hovering).
    const speed = Math.hypot(h.vx, h.vy);
    const moving = speed > maxSpeed * 0.05;
    const wantX = moving ? h.vx : input.x;
    const wantY = moving ? h.vy : input.y;
    if (wantX !== 0 || wantY !== 0) {
      const want = Math.atan2(wantY, wantX);
      let diff = want - h.heading;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      h.heading += diff * (1 - Math.exp(-turnRate * dt));
    }

    if (this.discover) return this.look();
    if (this.isFound()) {
      const target = this.target!;
      const at = target.kind === 'river' ? nearestSample(target, h) : target.kind === 'lake' ? { x: h.x, y: h.y } : target;
      this.found.push({ target, x: at.x, y: at.y, secs: this.elapsed - this.lastFoundAt });
      this.lastFoundAt = this.elapsed;
      const levelUp = !this.practice && this.found.length % CONFIG.citiesPerLevel === 0;
      if (levelUp) this.timeLeft += this.levelBonus;
      this.emit({ type: 'found', found: this.found[this.found.length - 1], levelUp });
      this.nextTarget();
    }
  }

  /** Discover mode: which places are near the helicopter, and which one it is over. */
  private look() {
    const h = this.heli;
    const r = CONFIG.discover.nameRadius * this.distScale;
    this.nearby = [];
    for (const t of this.targets) {
      const b = this.boxes.get(t);
      if (b && (h.x < b.minX - r || h.x > b.maxX + r || h.y < b.minY - r || h.y > b.maxY + r)) continue;
      const d = distanceTo(t, h);
      if (d <= r) this.nearby.push({ target: t, d });
    }
    // Same distances as finding a target, but wide waters (seas, IJsselmeer) only when over them:
    // a town on the coast would lose to the sea. Over a lake's water the lake goes first (also
    // when a town on its shore is close); near a narrow lake, the lake and the dots by distance;
    // then rivers and areas, landscapes (ranges, regions, islands) before the provinces and states
    // they lie in (the Rocky Mountains, not Montana). Overlapping lakes or areas of the same rank
    // (an island in its province, a province in a range): the smallest first.
    const catchKm = CONFIG.catchRadius * this.distScale;
    const over = ({ target: t, d }: { target: Target; d: number }) =>
      t.kind === 'river'
        ? d <= CONFIG.river.coverRadius * this.distScale
        : t.kind === 'area' || (t.kind === 'lake' && !this.narrow.has(t))
          ? d === 0
          : d <= catchKm * (t.kind === 'mountain' ? CONFIG.mountainCatchFactor : 1);
    const rank = ({ target: t, d }: { target: Target; d: number }) =>
      t.kind === 'lake' ? (d === 0 ? 0 : 1) : t.kind === 'river' ? 2 : t.kind === 'area' ? (ADMIN_AREAS.has(t.sub!) ? 4 : 3) : 1;
    const size = (t: Target) => this.sizes.get(t) ?? 0;
    const hits = this.nearby.filter(over).sort((a, b) => rank(a) - rank(b) || a.d - b.d || size(a.target) - size(b.target));
    this.hovered = hits[0]?.target;
    // Other dots have their own name on the map; waters and areas are listed under the card.
    this.alsoOver = hits.slice(1).map((h) => h.target).filter((t) => t.kind !== 'city' && t.kind !== 'mountain' && t.kind !== 'landmark');
  }

  private isFound(): boolean {
    const t = this.target!;
    const catchKm = CONFIG.catchRadius * this.distScale;
    switch (t.kind) {
      case 'river': {
        const r = CONFIG.river.coverRadius * this.distScale;
        // Cheap pre-check: only scan samples when near the river.
        if (this.targetDistance > r) return false;
        t.samples!.forEach((s, i) => {
          if (dist(s.x, s.y, this.heli.x, this.heli.y) <= r) this.covered.add(i);
        });
        return this.riverProgress >= 1;
      }
      case 'mountain':
        return this.targetDistance <= catchKm * CONFIG.mountainCatchFactor;
      case 'area':
        if (this.small.has(t)) return this.targetDistance <= catchKm;
        // Touching is not enough: fly in, past the edge.
        return this.targetDistance === 0 && edgeDistance(t, this.heli) >= t.depth!;
      default:
        return this.targetDistance <= catchKm;
    }
  }
}

/** Surface of polygon rings (km², shoelace formula). */
function surface(rings: { x: number; y: number }[][]): number {
  let sum = 0;
  for (const ring of rings) {
    let a = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += (ring[j].x + ring[i].x) * (ring[j].y - ring[i].y);
    sum += Math.abs(a) / 2;
  }
  return sum;
}
