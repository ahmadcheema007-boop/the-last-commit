// src/engine/synth.ts
// The raw ingredients every sound and every piece of music is built from:
//   - oscillators: pure tones (sine = soft, triangle = mellow, square = buzzy,
//     sawtooth = harsh), whose pitch can slide
//   - noise: random hiss, shaped by filters into thuds, cracks, wind and static
// plus the volume shapes and wobbles that make them sound alive.
// Used by sounds.ts (the effects) and music.ts (the songs).

// Two seconds of white noise (random values between -1 and 1), made once and
// shared by every noisy sound. Sources play it on a loop from a random point,
// so it never sounds like the same two seconds repeating.
export const NOISE_SECONDS = 2;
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
export function noiseSource(ctx: AudioContext): AudioBufferSourceNode {
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx);
  source.loop = true;
  return source;
}

// A percussive volume shape: silent, up to `peak` in `attack` seconds, then
// dying away over `release` seconds. Exponential ramps sound natural (that's
// how real sounds fade), but they can't reach exactly 0, so 0.0001 stands in
// for silence.
export function envelope(ctx: AudioContext, at: number, peak: number, attack: number, release: number): GainNode {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + release);
  return gain;
}

// A held volume shape: fades up, stays at `peak` for `hold` seconds, fades down.
export function swell(ctx: AudioContext, at: number, peak: number, attack: number, hold: number, release: number): GainNode {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(peak, at + attack);
  gain.gain.setValueAtTime(peak, at + attack + hold);
  gain.gain.linearRampToValueAtTime(0, at + attack + hold + release);
  return gain;
}

// A wobble: an oscillator at `rate` times per second, scaled to ±`depth`,
// pushing a setting (a volume, a pitch, a filter) up and down around its value.
export function wobble(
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

export type ToneOptions = {
  type?: OscillatorType; // "sine" if left out
  freq: number; // starting pitch in Hz
  to?: number; // pitch to slide to
  glide?: number; // seconds the slide takes (the whole sound if left out)
  peak: number; // loudness, 0 to 1
  attack?: number; // seconds to reach the peak
  release: number; // seconds to die away
};

// One tone with a percussive shape.
export function tone(ctx: AudioContext, out: AudioNode, at: number, options: ToneOptions): void {
  const { type = "sine", freq, to, peak, attack = 0.005, release } = options;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (to !== undefined) osc.frequency.exponentialRampToValueAtTime(to, at + (options.glide ?? attack + release));
  osc.connect(envelope(ctx, at, peak, attack, release)).connect(out);
  osc.start(at);
  osc.stop(at + attack + release + 0.05);
}

export type NoiseOptions = {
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
export function noise(ctx: AudioContext, out: AudioNode, at: number, options: NoiseOptions): void {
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

// A random number between `low` and `high`.
export function between(low: number, high: number): number {
  return low + Math.random() * (high - low);
}
