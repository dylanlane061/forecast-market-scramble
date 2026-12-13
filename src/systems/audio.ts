/** A tiny Web Audio synth: every sound in the game is a beep of some kind. */
let ctx: AudioContext | null = null;

export function unlockAudio(): void {
  if (!ctx) {
    try {
      ctx = new AudioContext();
    } catch {
      ctx = null;
    }
  }
  void ctx?.resume();
}

function tone(freq: number, ms: number, type: OscillatorType = 'square', vol = 0.06, slideTo?: number): void {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + ms / 1000);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + ms / 1000 + 0.02);
}

export const sfx = {
  grab: () => tone(660, 80, 'square', 0.05, 990),
  toss: () => tone(440, 120, 'triangle', 0.07, 220),
  swat: () => tone(180, 90, 'sawtooth', 0.08, 90),
  bounce: () => tone(220, 140, 'square', 0.07, 440),
  tug: () => tone(300 + Math.random() * 200, 40, 'square', 0.04),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 120, 'square', 0.05), i * 90)),
  lose: () => tone(300, 400, 'sawtooth', 0.06, 80),
  crash: () => tone(120, 250, 'sawtooth', 0.09, 40),
  alarm: () => [880, 660, 880].forEach((f, i) => setTimeout(() => tone(f, 120, 'square', 0.04), i * 140)),
  lane: () => tone(520, 40, 'triangle', 0.04),
  pickup: () => tone(880, 60, 'square', 0.05, 1320),
  stamp: () => tone(90, 200, 'square', 0.1, 60),
};
