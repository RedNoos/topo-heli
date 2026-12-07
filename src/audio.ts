/** Fade-out at the end of a clip (s): clips are cut from longer recordings. */
const CLIP_FADE = 0.15;

/** A recording played instead of a synthesized sound. */
export interface Clip {
  url: string;
  /** Loudness next to the synthesized sounds. */
  gain: number;
}
type ClipSlot = 'found' | 'levelUp';

/** Tiny synthesized sound effects; recordings only for the Christmas easter egg (see useClips). */
export class Sfx {
  private ctx: AudioContext | null = null;
  /** Recordings replacing sounds; fetched once the sound is unlocked. */
  private clips: Partial<Record<ClipSlot, Clip & { buffer?: AudioBuffer; loading?: boolean }>> = {};
  muted = false;

  /** Must be called from a user gesture (browser autoplay rules); also after backgrounding ('interrupted' on iOS). */
  unlock() {
    this.ctx ??= new AudioContext();
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    this.loadClips();
  }

  /** Plays these recordings instead of the synthesized sounds (until they have loaded, the usual ones). */
  useClips(clips: Partial<Record<ClipSlot, Clip>>) {
    for (const [slot, clip] of Object.entries(clips)) this.clips[slot as ClipSlot] = { ...clip };
    this.loadClips();
  }

  private loadClips() {
    const ctx = this.ctx;
    if (!ctx) return;
    for (const clip of Object.values(this.clips)) {
      if (clip.buffer || clip.loading) continue;
      clip.loading = true;
      fetch(clip.url)
        .then((r) => r.arrayBuffer())
        .then((data) => ctx.decodeAudioData(data))
        .then((buffer) => (clip.buffer = buffer))
        .catch(() => (clip.loading = false)); // try again on the next unlock
    }
  }

  /** Plays the clip in this slot if it has loaded; false if not (play the usual sound then). */
  private playClip(slot: ClipSlot): boolean {
    const clip = this.clips[slot];
    if (!clip?.buffer) return false;
    if (!this.ctx || this.muted) return true;
    const { buffer, gain } = clip;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    const g = this.ctx.createGain();
    src.buffer = buffer;
    g.gain.setValueAtTime(gain, t);
    g.gain.setValueAtTime(gain, t + Math.max(0, buffer.duration - CLIP_FADE));
    g.gain.linearRampToValueAtTime(0, t + buffer.duration);
    src.connect(g).connect(this.ctx.destination);
    src.start(t);
    return true;
  }

  private tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.15) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + start;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  found() {
    if (this.playClip('found')) return;
    this.tone(660, 0, 0.12, 'triangle');
    this.tone(990, 0.09, 0.22, 'triangle');
  }

  levelUp() {
    if (this.playClip('levelUp')) return;
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.09, 0.25, 'triangle'));
  }

  reveal() {
    this.tone(1200, 0, 0.08, 'sine', 0.08);
  }

  skip() {
    this.tone(300, 0, 0.15, 'square', 0.06);
  }

  tick() {
    this.tone(880, 0, 0.05, 'square', 0.04);
  }

  over() {
    [523, 415, 330].forEach((f, i) => this.tone(f, i * 0.18, 0.35, 'triangle'));
  }
}
