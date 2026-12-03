const BPM = 84;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;
const LOOKAHEAD = 0.35;
const VOLUME = 0.22;

const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);
const CHORDS = [
  { root: 41, notes: [57, 60, 64, 67] },
  { root: 40, notes: [55, 59, 62, 67] },
  { root: 38, notes: [53, 57, 60, 64] },
  { root: 36, notes: [55, 59, 64, 67] },
];
const MELODY = [72, 0, 76, 74, 0, 72, 69, 0, 71, 0, 74, 72, 0, 67, 69, 0];

export interface Music {
  start(): void;
  stop(): void;
  readonly playing: boolean;
}

function impulse(ctx: AudioContext, seconds: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  }
  return buf;
}

export function createMusic(): Music {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let bus: GainNode | null = null;
  let noise: AudioBuffer | null = null;
  let timer = 0;
  let next = 0;
  let step = 0;
  let playing = false;

  const setup = () => {
    const Ctor = globalThis.AudioContext ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return false;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    const verb = ctx.createConvolver();
    verb.buffer = impulse(ctx, 2.8);
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    bus = ctx.createGain();
    bus.connect(master);
    bus.connect(verb).connect(wet).connect(master);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  };

  const pad = (t: number, notes: number[]) => {
    const c = ctx!;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.8);
    g.gain.setValueAtTime(0.05, t + BAR - 0.4);
    g.gain.linearRampToValueAtTime(0, t + BAR + 0.6);
    filter.connect(g).connect(bus!);
    for (const n of notes) {
      for (const detune of [-7, 7]) {
        const o = c.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = midi(n);
        o.detune.value = detune;
        o.connect(filter);
        o.start(t);
        o.stop(t + BAR + 0.7);
      }
    }
  };

  const bass = (t: number, root: number) => {
    const c = ctx!;
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.value = midi(root);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t + BEAT * 1.8);
    o.connect(g).connect(master!);
    o.start(t);
    o.stop(t + BEAT * 2);
  };

  const kick = (t: number) => {
    const c = ctx!;
    const o = c.createOscillator();
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
    const g = c.createGain();
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g).connect(master!);
    o.start(t);
    o.stop(t + 0.32);
  };

  const hat = (t: number, level: number) => {
    const c = ctx!;
    const s = c.createBufferSource();
    s.buffer = noise;
    const f = c.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 7000;
    const g = c.createGain();
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.06);
    s.connect(f).connect(g).connect(master!);
    s.start(t);
    s.stop(t + 0.08);
  };

  const pluck = (t: number, n: number) => {
    const c = ctx!;
    const o = c.createOscillator();
    o.type = 'triangle';
    o.frequency.value = midi(n);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.045, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.9);
    o.connect(g).connect(bus!);
    o.start(t);
    o.stop(t + 1);
  };

  const schedule = () => {
    const c = ctx!;
    while (next < c.currentTime + LOOKAHEAD) {
      const sixteenth = step % 16;
      const bar = Math.floor(step / 16);
      const chord = CHORDS[bar % CHORDS.length]!;
      if (sixteenth === 0) {
        pad(next, chord.notes);
        bass(next, chord.root);
      }
      if (sixteenth === 8) bass(next, chord.root + 7);
      if (sixteenth === 0 || sixteenth === 10) kick(next);
      if (sixteenth % 4 === 2) hat(next, 0.035);
      if (sixteenth % 4 === 0 && sixteenth) hat(next, 0.015);
      if (bar % 8 >= 4 && sixteenth % 2 === 0) {
        const n = MELODY[(sixteenth / 2 + (bar % 2) * 8) % MELODY.length]!;
        if (n) pluck(next, n);
      }
      next += BEAT / 4;
      step++;
    }
  };

  return {
    get playing() {
      return playing;
    },
    start() {
      if (playing) return;
      if (!ctx && !setup()) return;
      const c = ctx!;
      void c.resume();
      playing = true;
      next = c.currentTime + 0.1;
      master!.gain.cancelScheduledValues(c.currentTime);
      master!.gain.setValueAtTime(master!.gain.value, c.currentTime);
      master!.gain.linearRampToValueAtTime(VOLUME, c.currentTime + 2.5);
      timer = window.setInterval(schedule, 100);
      schedule();
    },
    stop() {
      if (!playing || !ctx) return;
      playing = false;
      window.clearInterval(timer);
      const c = ctx;
      master!.gain.cancelScheduledValues(c.currentTime);
      master!.gain.setValueAtTime(master!.gain.value, c.currentTime);
      master!.gain.linearRampToValueAtTime(0, c.currentTime + 0.6);
    },
  };
}
