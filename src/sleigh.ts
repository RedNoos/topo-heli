/**
 * Christmas easter egg: from 20 to 26 December the helicopter is Santa's sleigh, pulled by
 * Rudolph (glowing nose), leaving gold sparkles behind. Drawn top-down in its own px with the
 * nose along +x, like the helicopter; the origin is the middle of the whole team.
 */

/** Sleigh time? `?sleigh` in the URL forces it on, `?sleigh=0` off (for testing). */
export function isSleighTime(now = new Date()): boolean {
  const force = new URLSearchParams(location.search).get('sleigh');
  if (force !== null) return force !== '0';
  return now.getMonth() === 11 && now.getDate() >= 20 && now.getDate() <= 26;
}

/** Sleigh size compared to the helicopter (it has no rotor disc, so it looks smaller). */
const SCALE = 1.15;
/** The drawings below are made with the sleigh at the origin; this shifts the team to the middle. */
const SHIFT = -11;
/** Rudolph's body centre (x), in sleigh px. */
const RUDOLPH = 36;
const SPARKLE_LIFE = 0.9;
const SPARKLE_EVERY = 0.02;

const SHADOW = '#000';
type Fill = string | CanvasGradient;

interface Sparkle {
  /** km */
  x: number;
  y: number;
  age: number;
  r: number;
  white: boolean;
  spin: number;
}

function ell(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: Fill, rot = 0) {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  c.fill();
}

/** The sleigh body outline: front at x = 14, back at x = −24. */
const BODY = (() => {
  const p = new Path2D();
  p.moveTo(-20, -10);
  p.lineTo(3, -10);
  p.quadraticCurveTo(14, -10, 14, 0);
  p.quadraticCurveTo(14, 10, 3, 10);
  p.lineTo(-20, 10);
  p.quadraticCurveTo(-24, 10, -24, 6);
  p.lineTo(-24, -6);
  p.quadraticCurveTo(-24, -10, -20, -10);
  return p;
})();

/** Draws the sleigh in place of the helicopter; one per renderer. */
export class Sleigh {
  private sparkles: Sparkle[] = [];
  private sinceSparkle = 0;
  private shadowCanvas: HTMLCanvasElement | null = null;
  private shadowCtx: CanvasRenderingContext2D | null = null;
  /** Gradients in sleigh px, made once for the main canvas. */
  private fills: { body: CanvasGradient; deer: CanvasGradient; glow: CanvasGradient } | null = null;

  /**
   * Adds sparkles at the runner ends while moving and ages them. x, y in km; pxPerKm = map
   * scale; size = the helicopter size factor.
   */
  update(dt: number, x: number, y: number, heading: number, moving: boolean, pxPerKm: number, size: number) {
    for (const s of this.sparkles) s.age += dt;
    this.sparkles = this.sparkles.filter((s) => s.age < SPARKLE_LIFE);
    if (!moving) return;
    this.sinceSparkle += dt;
    while (this.sinceSparkle >= SPARKLE_EVERY) {
      this.sinceSparkle -= SPARKLE_EVERY;
      // Back end of a runner (sleigh px), turned and scaled to km.
      const side = Math.random() < 0.5 ? -1 : 1;
      const lx = (-28 + SHIFT) * SCALE * size;
      const ly = (side * 12 + (Math.random() - 0.5) * 4) * SCALE * size;
      const cos = Math.cos(heading), sin = Math.sin(heading);
      this.sparkles.push({
        x: x + (lx * cos - ly * sin) / pxPerKm,
        y: y + (lx * sin + ly * cos) / pxPerKm,
        age: 0,
        r: (2.4 + Math.random() * 1.4) * size,
        white: Math.random() < 0.3,
        spin: Math.random() * Math.PI,
      });
    }
  }

  /** Sparkles behind the sleigh; toScreen maps km to screen px. */
  drawSparkles(ctx: CanvasRenderingContext2D, toScreen: (x: number, y: number) => { x: number; y: number }) {
    for (const s of this.sparkles) {
      const k = s.age / SPARKLE_LIFE;
      const p = toScreen(s.x, s.y);
      ctx.save();
      ctx.globalAlpha = 1 - k;
      ctx.translate(p.x, p.y);
      ctx.rotate(s.spin + s.age * 3);
      ctx.fillStyle = s.white ? '#ffe680' : '#f2b705';
      const r = s.r * (1 - k * 0.6);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rr = i % 2 ? r * 0.35 : r;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  /** Shadow on the ground, put down with one alpha like the helicopter's (see drawHeliShadow). */
  drawShadow(ctx: CanvasRenderingContext2D, dpr: number, x: number, y: number, heading: number, size: number, time: number) {
    const R = 50 * SCALE * size;
    const side = Math.ceil(2 * R * dpr);
    if (!this.shadowCanvas || this.shadowCanvas.width !== side) {
      this.shadowCanvas = document.createElement('canvas');
      this.shadowCanvas.width = this.shadowCanvas.height = side;
      this.shadowCtx = this.shadowCanvas.getContext('2d', { willReadFrequently: true })!;
    }
    const s = this.shadowCtx!;
    s.setTransform(1, 0, 0, 1, 0, 0);
    s.clearRect(0, 0, side, side);
    s.setTransform(dpr * size * SCALE, 0, 0, dpr * size * SCALE, side / 2, side / 2);
    s.rotate(heading);
    s.translate(SHIFT, 0);
    this.team(s, time, true);
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.drawImage(this.shadowCanvas, x - R, y - R, 2 * R, 2 * R);
    ctx.restore();
  }

  /** The sleigh itself, centred on (x, y) in screen px. */
  draw(ctx: CanvasRenderingContext2D, x: number, y: number, heading: number, size: number, pitch: number, time: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(heading);
    ctx.scale(size * SCALE * pitch, size * SCALE);
    ctx.translate(SHIFT, 0);
    this.team(ctx, time, false);
    ctx.restore();
  }

  private makeFills(c: CanvasRenderingContext2D) {
    const body = c.createLinearGradient(0, -10, 0, 10);
    body.addColorStop(0, '#f0544a');
    body.addColorStop(0.5, '#cf2a2a');
    body.addColorStop(1, '#8c1720');
    const deer = c.createLinearGradient(0, -4, 0, 4);
    deer.addColorStop(0, '#b07a42');
    deer.addColorStop(1, '#6b4220');
    // Unit radius; scaled when drawn, so the pulse needs no new gradient.
    const glow = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    glow.addColorStop(0, 'rgba(255,70,50,0.75)');
    glow.addColorStop(0.35, 'rgba(255,60,40,0.3)');
    glow.addColorStop(1, 'rgba(255,60,40,0)');
    return { body, deer, glow };
  }

  /** Harness, Rudolph, sleigh with Santa and the nose glow; shadow = all black, no details. */
  private team(c: CanvasRenderingContext2D, t: number, shadow: boolean) {
    if (!shadow) this.fills ??= this.makeFills(c);
    this.harness(c, shadow);
    this.reindeer(c, t, shadow);
    this.sleigh(c, t, shadow);
    if (!shadow) {
      const r = 11 + Math.sin(t * 5) * 1.8;
      c.save();
      c.translate(RUDOLPH + 16, 0);
      c.scale(r, r);
      c.fillStyle = this.fills!.glow;
      c.beginPath();
      c.arc(0, 0, 1, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  }

  private harness(c: CanvasRenderingContext2D, shadow: boolean) {
    c.lineCap = 'round';
    c.strokeStyle = shadow ? SHADOW : '#6b4423';
    c.lineWidth = 1.1;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(14, s * 5);
      c.lineTo(RUDOLPH - 6, s * 3.6);
      c.stroke();
    }
    if (shadow) return;
    // Reins from Santa's hands to Rudolph's head.
    c.strokeStyle = '#3d2a14';
    c.lineWidth = 0.6;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(5.5, s * 4);
      c.quadraticCurveTo((5.5 + RUDOLPH) / 2, s * 2.5, RUDOLPH + 11, s * 1.6);
      c.stroke();
    }
    // Gold collar.
    c.strokeStyle = '#e0b12a';
    c.lineWidth = 1.4;
    c.beginPath();
    c.ellipse(RUDOLPH + 6.4, 0, 0.8, 3.4, 0, 0, Math.PI * 2);
    c.stroke();
  }

  private reindeer(c: CanvasRenderingContext2D, t: number, shadow: boolean) {
    const f = (color: string) => (shadow ? SHADOW : color);
    c.save();
    c.translate(RUDOLPH, 0);
    // Legs: front and back pairs swing in opposite directions (gallop).
    const gait = Math.sin(t * 13);
    c.strokeStyle = f('#3e2610');
    c.lineWidth = 1.7;
    c.lineCap = 'round';
    for (const [lx, side, k] of [[5, -1, 1], [5, 1, 0.7], [-5, -1, -1], [-5, 1, -0.7]]) {
      c.beginPath();
      c.moveTo(lx, side * 2.5);
      c.lineTo(lx + gait * k * 3.2, side * 5.8);
      c.stroke();
    }
    ell(c, -9.3, 0, 2.2, 1.6, f('#f1e6cf')); // tail
    const body = shadow ? SHADOW : this.fills!.deer;
    ell(c, 0, 0, 9, 4.2, body);
    ell(c, 8, 0, 3.6, 2.7, body); // neck
    // Antlers, drawn before the head so they grow out of it.
    c.strokeStyle = f('#d8c296');
    c.lineWidth = 1.25;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(10.5, s * 1.4);
      c.quadraticCurveTo(9, s * 5, 6.5, s * 7.5);
      c.moveTo(9.3, s * 4.2);
      c.lineTo(11.8, s * 6.2);
      c.moveTo(7.8, s * 6.2);
      c.lineTo(8.8, s * 8.6);
      c.moveTo(8, s * 6.1);
      c.lineTo(5, s * 6.8);
      c.stroke();
    }
    ell(c, 9.6, -2.6, 1.5, 0.8, f('#6b4220'), -0.5); // ears
    ell(c, 9.6, 2.6, 1.5, 0.8, f('#6b4220'), 0.5);
    ell(c, 12, 0, 3.8, 2.5, f('#9a6634')); // head
    ell(c, 14.6, 0, 1.9, 1.9, f('#c9a27a')); // muzzle
    if (!shadow) {
      ell(c, 11.6, -1.3, 0.55, 0.55, '#1b1b1b'); // eyes
      ell(c, 11.6, 1.3, 0.55, 0.55, '#1b1b1b');
      ell(c, 15.9, 0, 1.9, 1.9, '#ff2a1f'); // the nose
      ell(c, 15.5, -0.6, 0.6, 0.45, 'rgba(255,255,255,0.85)');
    }
    c.restore();
  }

  private sleigh(c: CanvasRenderingContext2D, t: number, shadow: boolean) {
    // Runners, curled up at the front.
    c.strokeStyle = shadow ? SHADOW : '#c9971a';
    c.lineWidth = 2;
    c.lineCap = 'round';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(-27, s * 12);
      c.lineTo(8, s * 12);
      c.quadraticCurveTo(17, s * 12, 16.5, s * 7.5);
      c.arc(14.8, s * 7.5, 1.7, 0, s * Math.PI, s < 0);
      c.stroke();
    }
    c.fillStyle = shadow ? SHADOW : this.fills!.body;
    c.fill(BODY);
    if (shadow) return;
    c.strokeStyle = '#e8b830';
    c.lineWidth = 1.4;
    c.stroke(BODY);
    // Inside.
    c.fillStyle = '#6d1219';
    c.beginPath();
    c.roundRect(-21.5, -7.5, 28, 15, 3.5);
    c.fill();
    // Sack and presents at the back.
    ell(c, -14.5, 1.2, 5.6, 5.4, '#9b7a4c');
    ell(c, -15.5, -0.3, 2.6, 2.2, '#b5946a');
    ell(c, -9.6, 1.2, 1.1, 1.1, '#5f4527');
    present(c, -20.2, -6.6, 5, '#2e8b57', '#ffd54f', 0.2);
    present(c, -21, 2.6, 4.4, '#2f6fd0', '#fff', -0.15);
    present(c, -12.5, -7, 3.8, '#ffd54f', '#d42d2d', 0.4);
    // Santa: shoulders, arms holding the reins, beard in front, hat flopping back.
    ell(c, -2.5, 0, 5.4, 7.2, '#ff3b30');
    c.strokeStyle = '#ff3b30';
    c.lineWidth = 2.6;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(-1.5, s * 5.6);
      c.lineTo(4, s * 4.3);
      c.stroke();
    }
    c.strokeStyle = '#fbfbf7'; // fur cuffs
    c.lineWidth = 2.8;
    c.lineCap = 'butt';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(3.4, s * 4.45);
      c.lineTo(4.6, s * 4.15);
      c.stroke();
    }
    ell(c, 5.7, -4, 1.4, 1.4, '#222'); // mittens
    ell(c, 5.7, 4, 1.4, 1.4, '#222');
    ell(c, 3.2, 0, 3.4, 3.6, '#fbfbf7'); // beard
    ell(c, -1.5, 0, 3.7, 3.7, '#fbfbf7'); // fur band of the hat
    const wob = Math.sin(t * 6) * 0.8;
    c.fillStyle = '#ff3b30';
    c.beginPath();
    c.moveTo(-0.5, -2.7);
    c.quadraticCurveTo(-6, -2, -8.5, 1.8 + wob);
    c.quadraticCurveTo(-5, 2.6, -0.5, 2.7);
    c.closePath();
    c.fill();
    ell(c, -1.2, 0, 2.6, 2.6, '#ff3b30');
    ell(c, -8.7, 1.9 + wob, 1.8, 1.8, '#fbfbf7'); // bobble
  }
}

function present(c: CanvasRenderingContext2D, x: number, y: number, s: number, box: string, ribbon: string, rot: number) {
  c.save();
  c.translate(x + s / 2, y + s / 2);
  c.rotate(rot);
  c.fillStyle = box;
  c.fillRect(-s / 2, -s / 2, s, s);
  c.fillStyle = ribbon;
  c.fillRect(-0.5, -s / 2, 1, s);
  c.fillRect(-s / 2, -0.5, s, 1);
  c.restore();
}
