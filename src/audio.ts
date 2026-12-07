/** Loudness of a recorded clip next to the synthesized sounds. */
const CLIP_GAIN = 0.4;
/** Fade-out at the end of a clip (s): it is cut from a longer recording. */
const CLIP_FADE = 0.15;

/** Tiny synthesized sound effects; the only recording is the Christmas "ho ho ho" (see useFoundClip). */
export class Sfx {
  private ctx: AudioContext | null = null;
  /** Recording played instead of the "found" chime; fetched once the sound is unlocked. */
  private foundClip: { url: string; buffer?: AudioBuffer; loading?: boolean } | null = null;
  muted = false;

  /** Must be called from a user gesture (browser autoplay rules); also after backgrounding ('interrupted' on iOS). */
  unlock() {
    this.ctx ??= new AudioContext();
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    this.loadClip();
  }

  /** Plays the recording at url instead of the "found" chime (until it has loaded, the chime). */
  useFoundClip(url: string) {
    this.foundClip = { url };
    this.loadClip();
  }

  private loadClip() {
    const clip = this.foundClip;
    const ctx = this.ctx;
    if (!clip || !ctx || clip.buffer || clip.loading) return;
    clip.loading = true;
    fetch(clip.url)
      .then((r) => r.arrayBuffer())
      .then((data) => ctx.decodeAudioData(data))
      .then((buffer) => (clip.buffer = buffer))
      .catch(() => (clip.loading = false)); // try again on the next unlock
  }

  private play(buffer: AudioBuffer) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    const g = this.ctx.createGain();
    src.buffer = buffer;
    g.gain.setValueAtTime(CLIP_GAIN, t);
    g.gain.setValueAtTime(CLIP_GAIN, t + buffer.duration - CLIP_FADE);
    g.gain.linearRampToValueAtTime(0, t + buffer.duration);
    src.connect(g).connect(this.ctx.destination);
    src.start(t);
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
    if (this.foundClip?.buffer) return this.play(this.foundClip.buffer);
    this.tone(660, 0, 0.12, 'triangle');
    this.tone(990, 0.09, 0.22, 'triangle');
  }

  levelUp() {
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
