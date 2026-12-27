// src/engine/sounds.ts
// Every sound effect in the game, built in code from two raw ingredients:
//   - oscillators: pure tones (sine = soft, triangle = mellow, square = buzzy,
//     sawtooth = harsh), whose pitch can slide
//   - noise: random hiss, shaped by filters into thuds, cracks, wind and static
// Each sound is a "recipe" (see SoundRecipe in audio.ts) that builds its nodes,
// schedules them, and lets them stop on their own.
//
// How to use it:
//   playSound("krrrang")                play a one-shot effect
//   playPanelSounds(panel.sound)        play a panel's one-shot cues
//   playLoops(["wind"])                 keep exactly these loops running
//   loopsAfter(start, panels)           which loops are on after these panels
import { playSfx, setLoops, type Loop, type SoundRecipe } from "./audio";
import type { StoryPanel } from "../types";

// ---------- Ingredients ----------

// Two seconds of white noise (random values between -1 and 1), made once and
// shared by every noisy sound. Sources play it on a loop from a random point,
// so it never sounds like the same two seconds repeating.
const NOISE_SECONDS = 2;
let noiseCache: AudioBuffer | null = null;
function noiseBuffer(ctx: AudioContext): AudioBuffer {
  if (!noiseCache) {
    noiseCache = ctx.createBuffer(1, ctx.sampleRate * NOISE_SECONDS, ctx.sampleRate);
    const samples = noiseCache.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  return noiseCache;
}

// A noise source that runs until it's stopped.
function noiseSource(ctx: AudioContext): AudioBufferSourceNode {
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx);
  source.loop = true;
  return source;
}

// A percussive volume shape: silent, up to `peak` in `attack` seconds, then
// dying away over `release` seconds. Exponential ramps sound natural (that's
// how real sounds fade), but they can't reach exactly 0, so 0.0001 stands in
// for silence.
function envelope(ctx: AudioContext, at: number, peak: number, attack: number, release: number): GainNode {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + release);
  return gain;
}

// A held volume shape: fades up, stays at `peak` for `hold` seconds, fades down.
function swell(ctx: AudioContext, at: number, peak: number, attack: number, hold: number, release: number): GainNode {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(peak, at + attack);
  gain.gain.setValueAtTime(peak, at + attack + hold);
  gain.gain.linearRampToValueAtTime(0, at + attack + hold + release);
  return gain;
}

// A wobble: an oscillator at `rate` times per second, scaled to ±`depth`,
// pushing a setting (a volume, a pitch, a filter) up and down around its value.
function wobble(
  ctx: AudioContext,
  param: AudioParam,
  rate: number,
  depth: number,
  at: number,
  until?: number,
  type: OscillatorType = "sine",
): OscillatorNode {
  const lfo = ctx.createOscillator(); // LFO = "low-frequency oscillator"
  lfo.type = type;
  lfo.frequency.value = rate;
  const amount = ctx.createGain();
  amount.gain.value = depth;
  lfo.connect(amount).connect(param);
  lfo.start(at);
  if (until !== undefined) lfo.stop(until);
  return lfo;
}

type ToneOptions = {
  type?: OscillatorType; // "sine" if left out
  freq: number; // starting pitch in Hz
  to?: number; // pitch to slide to
  glide?: number; // seconds the slide takes (the whole sound if left out)
  peak: number; // loudness, 0 to 1
  attack?: number; // seconds to reach the peak
  release: number; // seconds to die away
};

// One tone with a percussive shape.
function tone(ctx: AudioContext, out: AudioNode, at: number, options: ToneOptions): void {
  const { type = "sine", freq, to, peak, attack = 0.005, release } = options;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (to !== undefined) osc.frequency.exponentialRampToValueAtTime(to, at + (options.glide ?? attack + release));
  osc.connect(envelope(ctx, at, peak, attack, release)).connect(out);
  osc.start(at);
  osc.stop(at + attack + release + 0.05);
}

type NoiseOptions = {
  filter?: BiquadFilterType; // which frequencies to keep: "bandpass" (a band) if left out,
  // "lowpass" (the lows: thuds, rumbles) or "highpass" (the highs: hiss, cracks)
  freq: number; // the filter's frequency in Hz
  to?: number; // frequency to slide to over the whole sound
  q?: number; // how narrow the band is: higher = more like a whistle
  peak: number;
  attack?: number;
  release: number;
};

// One burst of filtered noise with a percussive shape.
function noise(ctx: AudioContext, out: AudioNode, at: number, options: NoiseOptions): void {
  const { filter = "bandpass", freq, to, q = 1, peak, attack = 0.002, release } = options;
  const source = noiseSource(ctx);
  const band = ctx.createBiquadFilter();
  band.type = filter;
  band.Q.value = q;
  band.frequency.setValueAtTime(freq, at);
  if (to !== undefined) band.frequency.exponentialRampToValueAtTime(to, at + attack + release);
  source.connect(band).connect(envelope(ctx, at, peak, attack, release)).connect(out);
  source.start(at, Math.random() * NOISE_SECONDS);
  source.stop(at + attack + release + 0.05);
}

// Distortion: squashes the wave's tops flat, which adds grit and buzz.
// tanh() is a curve that bends big values towards ±1.
function distortion(ctx: AudioContext, amount: number): WaveShaperNode {
  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1; // -1 to 1
    curve[i] = Math.tanh(amount * x);
  }
  shaper.curve = curve;
  return shaper;
}

// A bell: a few tones at the uneven pitch ratios real bells ring at. The high
// ones fade first, which is what makes it sound like metal.
function bell(ctx: AudioContext, out: AudioNode, at: number, freq: number, peak: number, length: number): void {
  const partials = [[1, 1], [2, 0.5], [2.76, 0.35], [5.4, 0.2], [8.93, 0.1]]; // [pitch ratio, loudness]
  for (const [ratio, loudness] of partials) {
    tone(ctx, out, at, { freq: freq * ratio, peak: peak * loudness, attack: 0.004, release: length / Math.sqrt(ratio) });
  }
}

// A random number between `low` and `high`.
function between(low: number, high: number): number {
  return low + Math.random() * (high - low);
}

// ---------- One-shot sound effects ----------

// Keyboard clicks on Run: six key presses at a typing rhythm. Each is a tiny
// click of high noise plus a soft low knock (the key hitting the bottom).
const keys: SoundRecipe = (ctx, out, at) => {
  let t = at;
  for (let i = 0; i < 6; i++) {
    noise(ctx, out, t, { freq: between(2500, 4000), q: 2, peak: 0.35, attack: 0.001, release: 0.025 });
    tone(ctx, out, t, { freq: between(170, 220), peak: 0.12, attack: 0.001, release: 0.03 });
    t += between(0.05, 0.11);
  }
};

// One clock tick: a short, narrow click. Quiet, because the boss clock ticks every second.
const tick: SoundRecipe = (ctx, out, at) => {
  noise(ctx, out, at, { freq: 3500, q: 6, peak: 0.25, attack: 0.001, release: 0.03 });
  tone(ctx, out, at, { freq: 2200, peak: 0.05, attack: 0.001, release: 0.04 });
};

// The midnight chime: two soft bell notes, high then low (E, then C).
const chime: SoundRecipe = (ctx, out, at) => {
  bell(ctx, out, at, 659.25, 0.22, 3.5);
  bell(ctx, out, at + 0.8, 523.25, 0.22, 4.5);
};

// Glitch noise: seven tiny random scraps of buzz and static, back to back,
// like a broken video signal. Different every time.
const glitch: SoundRecipe = (ctx, out, at) => {
  let t = at;
  for (let i = 0; i < 7; i++) {
    const length = between(0.03, 0.09);
    if (Math.random() < 0.5) {
      tone(ctx, out, t, { type: "square", freq: between(100, 1600), peak: 0.1, attack: 0.001, release: length });
    } else {
      noise(ctx, out, t, { freq: between(500, 4500), q: 4, peak: 0.4, attack: 0.001, release: length });
    }
    t += length * between(0.6, 1.4);
  }
};

// KRRRANG, the blast door: "KRRR" (a grinding rumble as it drops, noise chopped
// 32 times a second) then "ANG" (the slam: a deep thud, a crash, and a long
// metallic ring).
const krrrang: SoundRecipe = (ctx, out, at) => {
  const slam = at + 0.35;

  // KRRR
  const grind = noiseSource(ctx);
  const band = ctx.createBiquadFilter();
  band.frequency.value = 700;
  band.Q.value = 1.5;
  const chop = ctx.createGain();
  chop.gain.value = 0.5;
  wobble(ctx, chop.gain, 32, 0.5, at, slam + 0.05, "square"); // volume flicks 0-1
  const grindLevel = ctx.createGain();
  grindLevel.gain.setValueAtTime(0.0001, at);
  grindLevel.gain.exponentialRampToValueAtTime(0.35, slam - 0.02);
  grindLevel.gain.linearRampToValueAtTime(0, slam + 0.02);
  grind.connect(band).connect(chop).connect(grindLevel).connect(out);
  grind.start(at, Math.random() * NOISE_SECONDS);
  grind.stop(slam + 0.05);

  // ANG
  tone(ctx, out, slam, { freq: 90, to: 30, glide: 0.5, peak: 0.9, attack: 0.003, release: 0.6 });
  noise(ctx, out, slam, { filter: "lowpass", freq: 3000, to: 300, peak: 0.6, release: 0.8 });
  // The ring: uneven pitches that don't form a chord, like a struck steel plate.
  [173, 241, 389, 523, 761, 1033].forEach((freq, i) => {
    tone(ctx, out, slam, { type: "triangle", freq, peak: 0.07, attack: 0.002, release: 2.6 - i * 0.3 });
  });
};

// SKRRZZZT, the Warden: "SKRR" (a scraping hiss that climbs, stuttering 25
// times a second) then "ZZZT" (a heavy distorted electric buzz that cuts off
// with a snap).
const skrrzzzt: SoundRecipe = (ctx, out, at) => {
  // SKRR
  const scrape = noiseSource(ctx);
  const scrapeBand = ctx.createBiquadFilter();
  scrapeBand.Q.value = 3;
  scrapeBand.frequency.setValueAtTime(1500, at);
  scrapeBand.frequency.exponentialRampToValueAtTime(4000, at + 0.35);
  const stutter = ctx.createGain();
  stutter.gain.value = 0.5;
  wobble(ctx, stutter.gain, 25, 0.5, at, at + 0.4, "square");
  scrape.connect(scrapeBand).connect(stutter).connect(swell(ctx, at, 0.4, 0.02, 0.28, 0.08)).connect(out);
  scrape.start(at, Math.random() * NOISE_SECONDS);
  scrape.stop(at + 0.4);

  // ZZZT: two low sawtooth waves slightly out of tune (they "beat" against
  // each other), distorted, trembling 50 times a second.
  const start = at + 0.3;
  const end = at + 1.0;
  const buzz = ctx.createGain();
  buzz.gain.value = 0.6;
  wobble(ctx, buzz.gain, 50, 0.4, start, end);
  const buzzBand = ctx.createBiquadFilter();
  buzzBand.frequency.value = 1200;
  buzzBand.Q.value = 0.7;
  const level = swell(ctx, start, 0.3, 0.03, end - start - 0.05, 0.02); // sharp cut-off: the "T"
  const shaper = distortion(ctx, 8);
  shaper.connect(buzzBand).connect(buzz).connect(level).connect(out);
  for (const freq of [60, 61.5]) {
    const saw = ctx.createOscillator();
    saw.type = "sawtooth";
    saw.frequency.value = freq;
    saw.connect(shaper);
    saw.start(start);
    saw.stop(end + 0.05);
  }
  noise(ctx, out, end - 0.02, { filter: "highpass", freq: 3000, peak: 0.3, attack: 0.001, release: 0.03 });
};

// COMPILE! (a hit): a punch, a snap, and two quick notes going up.
const compile: SoundRecipe = (ctx, out, at) => {
  tone(ctx, out, at, { freq: 160, to: 45, glide: 0.18, peak: 0.8, release: 0.25 });
  noise(ctx, out, at, { filter: "highpass", freq: 2000, peak: 0.35, release: 0.08 });
  tone(ctx, out, at + 0.05, { type: "square", freq: 523.25, peak: 0.1, release: 0.08 });
  tone(ctx, out, at + 0.11, { type: "square", freq: 783.99, peak: 0.1, release: 0.15 });
};

// CRITICAL! (a clean hit): a bigger punch, a crash, a fast rising arpeggio
// (C E G C) and a high shimmer.
const critical: SoundRecipe = (ctx, out, at) => {
  tone(ctx, out, at, { freq: 180, to: 40, glide: 0.3, peak: 1, release: 0.4 });
  noise(ctx, out, at, { filter: "lowpass", freq: 8000, to: 800, peak: 0.5, release: 0.9 });
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    tone(ctx, out, at + 0.06 + i * 0.06, { type: "square", freq, peak: 0.09, attack: 0.003, release: 0.25 });
  });
  tone(ctx, out, at + 0.3, { freq: 2093, peak: 0.06, attack: 0.05, release: 1 });
};

// BREAK! (the boss shatters): a huge falling boom, a long collapse, a shower
// of glass shards, a glitch, and a whine sliding all the way down.
const breakSound: SoundRecipe = (ctx, out, at) => {
  tone(ctx, out, at, { freq: 70, to: 22, glide: 1.4, peak: 1, release: 1.6 });
  noise(ctx, out, at, { filter: "lowpass", freq: 6000, to: 200, peak: 0.7, attack: 0.003, release: 2 });
  for (let i = 0; i < 24; i++) {
    tone(ctx, out, at + between(0.02, 0.7), {
      freq: between(2000, 7000),
      peak: 0.05,
      attack: 0.001,
      release: between(0.05, 0.3),
    });
  }
  glitch(ctx, out, at + 0.1);
  tone(ctx, out, at, { type: "sawtooth", freq: 1200, to: 60, glide: 1.2, peak: 0.1, attack: 0.01, release: 1.2 });
};

// A Spark lost: a sad tone sliding down, with a little zap.
const sparkLost: SoundRecipe = (ctx, out, at) => {
  tone(ctx, out, at, { type: "triangle", freq: 880, to: 196, glide: 0.45, peak: 0.3, release: 0.5 });
  noise(ctx, out, at, { freq: 1200, q: 3, peak: 0.25, release: 0.12 });
};

// BOLT's beep: a small robot "bee-boo", up then down.
const boltBeep: SoundRecipe = (ctx, out, at) => {
  tone(ctx, out, at, { type: "triangle", freq: 1320, peak: 0.2, release: 0.08 });
  tone(ctx, out, at + 0.11, { type: "triangle", freq: 1760, to: 1320, glide: 0.12, peak: 0.2, release: 0.14 });
};

// BOLT's blink: five soft pips, half a second apart. Five blinks means "I'm here".
const boltBlink: SoundRecipe = (ctx, out, at) => {
  for (let i = 0; i < 5; i++) {
    const t = at + i * 0.5;
    tone(ctx, out, t, { freq: 987.77, peak: 0.22, attack: 0.01, release: 0.25 });
    noise(ctx, out, t, { filter: "highpass", freq: 4000, peak: 0.08, attack: 0.001, release: 0.015 }); // the switch
  }
};

// Mara's scanner sweep: a tone and a whistle of noise sliding up and back
// down over 1.4 seconds, with a fast flutter.
const scanner: SoundRecipe = (ctx, out, at) => {
  const end = at + 1.4;
  const osc = ctx.createOscillator();
  osc.frequency.setValueAtTime(300, at);
  osc.frequency.linearRampToValueAtTime(1400, at + 0.7);
  osc.frequency.linearRampToValueAtTime(300, end);
  const flutter = ctx.createGain();
  flutter.gain.value = 0.7;
  wobble(ctx, flutter.gain, 14, 0.3, at, end);
  osc.connect(flutter).connect(swell(ctx, at, 0.12, 0.1, 1.1, 0.2)).connect(out);
  osc.start(at);
  osc.stop(end + 0.05);

  const hiss = noiseSource(ctx);
  const band = ctx.createBiquadFilter();
  band.Q.value = 6;
  band.frequency.setValueAtTime(600, at);
  band.frequency.linearRampToValueAtTime(2800, at + 0.7);
  band.frequency.linearRampToValueAtTime(600, end);
  hiss.connect(band).connect(swell(ctx, at, 0.15, 0.1, 1.1, 0.2)).connect(out);
  hiss.start(at, Math.random() * NOISE_SECONDS);
  hiss.stop(end + 0.05);
};

// Ice cracking (time moves again): a low creak, sharp cracks coming faster and
// faster, one big crack, then the high "zing" sounds frozen ice makes.
const iceCrack: SoundRecipe = (ctx, out, at) => {
  tone(ctx, out, at, { type: "sawtooth", freq: 70, to: 50, glide: 0.3, peak: 0.06, attack: 0.05, release: 0.3 });
  let t = at + 0.15;
  for (let i = 0; i < 10; i++) {
    noise(ctx, out, t, {
      filter: "highpass",
      freq: between(1500, 4500),
      peak: between(0.3, 0.6),
      attack: 0.001,
      release: between(0.01, 0.04),
    });
    t += 0.12 * (1 - i / 12) * between(0.5, 1.5); // the gaps shrink: the crack spreads
  }
  noise(ctx, out, t, { freq: 2500, peak: 0.8, attack: 0.001, release: 0.15 });
  tone(ctx, out, t, { freq: 3200, peak: 0.15, release: 0.3 });
  for (let j = 0; j < 3; j++) {
    tone(ctx, out, t + 0.05 + j * 0.13, { freq: 5000, to: 1200, glide: 0.08, peak: 0.1, attack: 0.002, release: 0.12 });
  }
};

// ACCESS GRANTED: the stamp thumping down, then two rising notes.
const accessGranted: SoundRecipe = (ctx, out, at) => {
  tone(ctx, out, at, { freq: 140, to: 60, glide: 0.1, peak: 0.6, release: 0.15 });
  noise(ctx, out, at, { filter: "lowpass", freq: 1500, peak: 0.3, release: 0.08 });
  tone(ctx, out, at + 0.12, { type: "square", freq: 659.25, peak: 0.08, release: 0.12 });
  tone(ctx, out, at + 0.24, { type: "square", freq: 987.77, peak: 0.08, release: 0.35 });
};

// ECHO opening: two soft tones rising together like a screen powering on, a
// breath of noise, and a bright ping when it's ready.
const echo: SoundRecipe = (ctx, out, at) => {
  tone(ctx, out, at, { freq: 220, to: 440, glide: 0.5, peak: 0.12, attack: 0.25, release: 0.6 });
  tone(ctx, out, at, { freq: 330, to: 660, glide: 0.5, peak: 0.08, attack: 0.25, release: 0.6 });
  noise(ctx, out, at, { freq: 400, to: 3000, q: 2, peak: 0.1, attack: 0.3, release: 0.3 });
  tone(ctx, out, at + 0.5, { freq: 1760, peak: 0.12, attack: 0.003, release: 0.5 });
};

// The blackout: a heavy relay clunk as the power cuts, then every machine in
// the shop winding down, a whine falling away to nothing.
const blackout: SoundRecipe = (ctx, out, at) => {
  tone(ctx, out, at, { freq: 90, to: 40, glide: 0.12, peak: 0.7, release: 0.2 });
  noise(ctx, out, at, { filter: "lowpass", freq: 800, peak: 0.4, release: 0.1 });
  const whine = ctx.createOscillator();
  whine.type = "sawtooth";
  whine.frequency.setValueAtTime(900, at);
  whine.frequency.exponentialRampToValueAtTime(30, at + 1.6);
  const dull = ctx.createBiquadFilter(); // the filter closes as it slows, so it gets duller
  dull.type = "lowpass";
  dull.frequency.setValueAtTime(3000, at);
  dull.frequency.exponentialRampToValueAtTime(100, at + 1.6);
  whine.connect(dull).connect(envelope(ctx, at, 0.12, 0.005, 1.6)).connect(out);
  whine.start(at);
  whine.stop(at + 1.7);
};

// A storm gust: one big rush of wind that swells and dies over 3 seconds, its
// pitch rising and falling, with a low rumble under it.
const storm: SoundRecipe = (ctx, out, at) => {
  const end = at + 3;
  const rush = noiseSource(ctx);
  const band = ctx.createBiquadFilter();
  band.Q.value = 1.2;
  band.frequency.setValueAtTime(250, at);
  band.frequency.linearRampToValueAtTime(900, at + 1.2);
  band.frequency.linearRampToValueAtTime(300, end);
  rush.connect(band).connect(swell(ctx, at, 0.5, 1, 0.3, 1.7)).connect(out);

  const rumble = noiseSource(ctx);
  const low = ctx.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 150;
  rumble.connect(low).connect(swell(ctx, at, 0.4, 0.8, 0.5, 1.7)).connect(out);

  for (const source of [rush, rumble]) {
    source.start(at, Math.random() * NOISE_SECONDS);
    source.stop(end + 0.05);
  }
};

// Every one-shot effect, by the name used in episode1.json and the code.
const SOUNDS = {
  "keys": keys,
  "tick": tick,
  "chime": chime,
  "glitch": glitch,
  "krrrang": krrrang,
  "skrrzzzt": skrrzzzt,
  "compile": compile,
  "critical": critical,
  "break": breakSound,
  "spark-lost": sparkLost,
  "bolt-beep": boltBeep,
  "bolt-blink": boltBlink,
  "scanner": scanner,
  "ice-crack": iceCrack,
  "access-granted": accessGranted,
  "echo": echo,
  "blackout": blackout,
  "storm": storm,
} satisfies Record<string, SoundRecipe>;

// ---------- Looping sound effects ----------

// The Archive hum: the electric hum of the whole town's grid, at 60 Hz (the
// power grid's own frequency in Alberta) plus its overtones. Laptop speakers
// can't play 60 Hz, so the overtones are what most players will hear. It
// breathes slowly, and it stops fast (the blackout covers the cut).
const hum: Omit<Loop, "id"> = {
  fadeIn: 1.5,
  fadeOut: 0.5,
  start(ctx, out) {
    const mix = ctx.createGain();
    mix.connect(out);
    const sources: AudioScheduledSourceNode[] = [];
    for (const [freq, level] of [[60, 0.12], [120, 0.07], [180, 0.035], [240, 0.02]]) {
      const osc = ctx.createOscillator();
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.value = level;
      osc.connect(gain).connect(mix);
      osc.start();
      sources.push(osc);
    }
    sources.push(wobble(ctx, mix.gain, 0.15, 0.25, ctx.currentTime)); // volume 0.75-1.25
    return () => sources.forEach((source) => source.stop());
  },
};

// The chinook wind: noise through a wide low band that drifts slowly up and
// down, plus a thin whistle, with gusts swelling and fading. The three wobbles
// run at unrelated speeds, so the pattern takes a long time to repeat.
const wind: Omit<Loop, "id"> = {
  fadeIn: 3,
  fadeOut: 5, // "Outside, the wind finally drops": slowly
  start(ctx, out) {
    const now = ctx.currentTime;
    const source = noiseSource(ctx);

    const gusts = ctx.createGain();
    gusts.gain.value = 0.55;
    const level = ctx.createGain();
    level.gain.value = 0.6;
    gusts.connect(level).connect(out);

    const low = ctx.createBiquadFilter();
    low.frequency.value = 450;
    low.Q.value = 0.7;
    source.connect(low).connect(gusts);

    const whistle = ctx.createBiquadFilter();
    whistle.frequency.value = 1400;
    whistle.Q.value = 12;
    const whistleLevel = ctx.createGain();
    whistleLevel.gain.value = 0.15;
    source.connect(whistle).connect(whistleLevel).connect(gusts);

    source.start(now, Math.random() * NOISE_SECONDS);
    const sources = [
      source,
      wobble(ctx, low.frequency, 0.07, 200, now), // 250-650 Hz
      wobble(ctx, whistle.frequency, 0.05, 400, now), // 1000-1800 Hz
      wobble(ctx, gusts.gain, 0.11, 0.35, now), // volume 0.2-0.9
    ];
    return () => sources.forEach((s) => s.stop());
  },
};

const LOOPS = { hum, wind };

// ---------- Names ----------

export type SoundName = keyof typeof SOUNDS;
export type LoopName = keyof typeof LOOPS;
// What a panel's "sound" list can hold: a one-shot, a loop to start, or
// "stop-" and a loop to stop (e.g. "stop-hum").
export type SoundCue = SoundName | LoopName | `stop-${LoopName}`;

// ---------- Playing ----------

// When each sound last played (in milliseconds), to skip exact repeats. In
// development React runs a screen's effects twice on purpose (to catch bugs),
// which would play every panel's sounds twice at once.
const lastPlayed = new Map<SoundName, number>();

// Plays a one-shot effect, `delay` seconds from now.
export function playSound(name: SoundName, delay = 0): void {
  const now = performance.now();
  if (now - (lastPlayed.get(name) ?? -Infinity) < 50) return;
  lastPlayed.set(name, now);
  playSfx(SOUNDS[name], delay);
}

// How far apart a panel's one-shots play, in seconds, in list order.
const CUE_SPACING = 0.4;

// Plays a panel's one-shot cues (loop cues are handled by loopsAfter).
export function playPanelSounds(cues: SoundCue[] | undefined): void {
  const oneShots = (cues ?? []).filter((cue): cue is SoundName => Object.hasOwn(SOUNDS, cue));
  oneShots.forEach((name, i) => playSound(name, i * CUE_SPACING));
}

// Keeps exactly these loops running (see setLoops in audio.ts).
export function playLoops(names: LoopName[]): void {
  setLoops(names.map((name) => ({ id: name, ...LOOPS[name] })));
}

// Which loops are on after these panels, starting from `start`: each loop
// name in a panel's "sound" list turns that loop on, each "stop-" turns it off.
export function loopsAfter(start: LoopName[], panels: StoryPanel[]): LoopName[] {
  const on = new Set(start);
  for (const panel of panels) {
    for (const cue of panel.sound ?? []) {
      if (cue.startsWith("stop-")) on.delete(cue.slice("stop-".length) as LoopName);
      else if (Object.hasOwn(LOOPS, cue)) on.add(cue as LoopName);
    }
  }
  return [...on];
}
