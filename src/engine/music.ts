// src/engine/music.ts
// The game's music: four original synth tracks, played live by a small step
// sequencer (no audio files). The sound is the 1980s analog-synth kind: wide
// detuned pads, filtered arpeggios, pulsing bass, drum-machine drums.
//
//   shop       dark ambient (the title, the repair shop)
//   loop       a tense pulse (the time loop, the challenges)
//   boss       driving (the boss fight)
//   midnight   warm and resolving (midnight, the recap)
//
// How it works: music is counted in "steps", each a sixteenth of a bar. A
// track is a speed (beats per minute) and a few "parts" (pad, bass, arpeggio,
// drums). Every part says how often it plays and which note to play at each
// step. The sequencer asks every part what to play, a little ahead of time.
import type { MusicTrack } from "./audio";
import { noise, swell, tone, wobble } from "./synth";

// ---------- Notes ----------

// Notes are numbered like a piano keyboard (MIDI numbers): middle C is 60,
// and each step up is the next key, black keys included. m("A2") gives 45.
const LETTERS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function m(name: string): number {
  const match = /^([A-G])(#?)(\d)$/.exec(name);
  if (!match) throw new Error(`Not a note: ${name}`);
  const [, letter, sharp, octave] = match;
  return 12 * (Number(octave) + 1) + LETTERS[letter] + (sharp ? 1 : 0);
}

// A chord: several notes at once.
function chord(...names: string[]): number[] {
  return names.map(m);
}

// A note number's pitch in Hz. A4 (number 69) is 440 Hz, and every 12 notes
// up (one octave) doubles it.
function hz(note: number): number {
  return 440 * 2 ** ((note - 69) / 12);
}

// ---------- Instruments ----------

// Plays one note of `seconds` length at time `at`.
type Instrument = (ctx: AudioContext, out: AudioNode, at: number, freq: number, seconds: number) => void;

// Pad: two sawtooth waves slightly out of tune with each other (the wide,
// warm analog-synth sound), with a filter taking off the harsh top, swelling
// in slowly and lingering into the next chord. Higher `cutoff` = brighter.
function pad(cutoff: number, level: number): Instrument {
  return (ctx, out, at, freq, seconds) => {
    const attack = Math.min(1, seconds * 0.4);
    const release = 1.5;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    filter.connect(swell(ctx, at, level, attack, seconds - attack, release)).connect(out);
    for (const detune of [-8, 8]) {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = freq;
      osc.detune.value = detune; // in cents (hundredths of a note)
      osc.connect(filter);
      osc.start(at);
      osc.stop(at + seconds + release + 0.05);
    }
  };
}

// Pluck: a short note whose filter snaps from bright to dull (the "pew" of an
// analog synth). Used for bass lines and arpeggios.
function pluck(type: OscillatorType, cutoff: number, level: number, decay: number): Instrument {
  return (ctx, out, at, freq) => {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 6; // a little resonance: the squelch
    filter.frequency.setValueAtTime(cutoff * 4, at);
    filter.frequency.exponentialRampToValueAtTime(cutoff, at + 0.15);
    const volume = ctx.createGain();
    volume.gain.setValueAtTime(0.0001, at);
    volume.gain.exponentialRampToValueAtTime(level, at + 0.005);
    volume.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    osc.connect(filter).connect(volume).connect(out);
    osc.start(at);
    osc.stop(at + decay + 0.05);
  };
}

// Lead: a soft singing tone (triangle plus a quiet sine an octave up) with a
// gentle vibrato, for a melody.
function lead(level: number): Instrument {
  return (ctx, out, at, freq, seconds) => {
    const release = 0.6;
    const hold = Math.max(0, seconds - 0.08 - 0.2);
    const shape = swell(ctx, at, level, 0.08, hold, release);
    shape.connect(out);
    const end = at + 0.08 + hold + release + 0.05;
    for (const [ratio, type, loudness] of [[1, "triangle", 1], [2, "sine", 0.3]] as const) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq * ratio;
      const gain = ctx.createGain();
      gain.gain.value = loudness;
      osc.connect(gain).connect(shape);
      wobble(ctx, osc.frequency, 5, freq * ratio * 0.004, at, end); // vibrato
      osc.start(at);
      osc.stop(end);
    }
  };
}

// Drums. They ignore the note: a part plays them by returning any number (HIT).
const HIT = 0;
const kick: Instrument = (ctx, out, at) => {
  tone(ctx, out, at, { freq: 120, to: 45, glide: 0.12, peak: 0.6, attack: 0.002, release: 0.25 });
};
const snare: Instrument = (ctx, out, at) => {
  noise(ctx, out, at, { freq: 1800, q: 0.8, peak: 0.25, release: 0.15 });
  tone(ctx, out, at, { type: "triangle", freq: 200, to: 160, peak: 0.1, release: 0.08 });
};
const hat: Instrument = (ctx, out, at) => {
  noise(ctx, out, at, { filter: "highpass", freq: 7000, peak: 0.08, attack: 0.001, release: 0.04 });
};

// ---------- The sequencer ----------

type Part = {
  play: Instrument;
  every: number; // plays on every Nth step: 1 = sixteenths, 4 = beats, 16 = bars
  length?: number; // how many steps each note lasts (`every` if left out)
  // The note(s) to play at this step (counted from the start of the track),
  // or null for silence.
  notes: (step: number) => number | number[] | null;
};

type Song = { id: string; bpm: number; parts: Part[] };

const LOOK_AHEAD = 0.25; // seconds of music scheduled ahead of time
const WAKE_EVERY = 50; // milliseconds between scheduling rounds

// Turns a song into a track the engine can play. A timer wakes every 50ms and
// schedules every note due in the next quarter second, on the audio clock
// (which keeps perfect time, unlike timers, which can be late).
function sequence(song: Song): MusicTrack {
  return {
    id: song.id,
    start(ctx, out) {
      const stepTime = 60 / song.bpm / 4; // seconds per sixteenth
      let step = 0;
      let next = ctx.currentTime + 0.1; // when the next step is due

      const timer = window.setInterval(() => {
        // A background tab only wakes timers about once a second. Skip the
        // steps that were missed, so they don't all play at once on return.
        if (next < ctx.currentTime) {
          const missed = Math.ceil((ctx.currentTime - next) / stepTime);
          step += missed;
          next += missed * stepTime;
        }
        while (next < ctx.currentTime + LOOK_AHEAD) {
          for (const part of song.parts) {
            if (step % part.every !== 0) continue;
            const notes = part.notes(step);
            if (notes === null) continue;
            const seconds = (part.length ?? part.every) * stepTime;
            for (const note of [notes].flat()) part.play(ctx, out, next, hz(note), seconds);
          }
          next += stepTime;
          step += 1;
        }
      }, WAKE_EVERY);

      return () => clearInterval(timer);
    },
  };
}

// Picks from a list in turn, e.g. the chord for this step when each chord
// lasts `stepsEach` steps. Starts over at the end of the list.
function inTurn<T>(list: T[], stepsEach: number, step: number): T {
  return list[Math.floor(step / stepsEach) % list.length];
}

// ---------- The songs ----------

// SHOP: dark ambient, A minor, 84 BPM. Am(add9), Fmaj7, Dm7, E7 (the E chord's
// G# is borrowed from A harmonic minor, which gives the darker pull back to A).
// Two bars per chord. A slow pad, low bass on beats 1 and 3, and a quiet
// arpeggio wandering through the chord.
const SHOP_CHORDS = [
  chord("A3", "C4", "E4", "B4"),
  chord("F3", "A3", "C4", "E4"),
  chord("D3", "F3", "A3", "C4"),
  chord("E3", "G#3", "B3", "D4"),
];
const SHOP_ARP = [0, 2, 1, 3, 2, 1, 3, 0]; // which chord note each eighth plays
const shopChord = (step: number) => inTurn(SHOP_CHORDS, 32, step);
const shop: Song = {
  id: "shop",
  bpm: 84,
  parts: [
    { play: pad(900, 0.05), every: 32, notes: shopChord },
    { play: pluck("sawtooth", 250, 0.22, 0.9), every: 8, notes: (s) => shopChord(s)[0] - 12 },
    { play: pluck("square", 900, 0.05, 0.35), every: 2, notes: (s) => shopChord(s)[inTurn(SHOP_ARP, 2, s)] + 12 },
  ],
};

// LOOP: a tense pulse, E minor, 100 BPM. Em, Em, C, B (two bars each). A
// bass pulsing on every eighth, a heartbeat kick ("da-dum"), a clock tick on
// every beat, and two notes rocking back and forth forever, like Noor's loop.
const LOOP_CHORDS = [
  chord("E3", "G3", "B3"),
  chord("E3", "G3", "B3"),
  chord("C3", "E3", "G3"),
  chord("B2", "D#3", "F#3"),
];
const loopChord = (step: number) => inTurn(LOOP_CHORDS, 32, step);
const loop: Song = {
  id: "loop",
  bpm: 100,
  parts: [
    { play: pad(700, 0.045), every: 32, notes: loopChord },
    { play: pluck("sawtooth", 300, 0.2, 0.25), every: 2, notes: (s) => loopChord(s)[0] - 12 },
    { play: kick, every: 1, notes: (s) => (s % 16 === 0 || s % 16 === 3 ? HIT : null) },
    { play: hat, every: 4, notes: () => HIT },
    {
      play: pluck("square", 1400, 0.045, 0.3),
      every: 4,
      // B and C, a half step apart (the most uneasy distance), except over
      // the B chord, where C would clash too hard: there it's B and A#.
      notes: (s) => {
        const pair = loopChord(s) === LOOP_CHORDS[3] ? ["B4", "A#4"] : ["B4", "C5"];
        return m(inTurn(pair, 4, s));
      },
    },
  ],
};

// BOSS: driving, D minor, 132 BPM. Dm, Bb, C, A (one bar each). Kick on every
// beat, snare on 2 and 4, offbeat hi-hats, a galloping octave bass, and a fast
// arpeggio that joins in on every other four bars, so the track builds.
const BOSS_CHORDS = [
  chord("D3", "F3", "A3"),
  chord("A#2", "D3", "F3"),
  chord("C3", "E3", "G3"),
  chord("A2", "C#3", "E3"),
];
const BOSS_BASS = [0, 0, 12, 0, 0, 12, 0, 12]; // octave jumps, one per eighth
const bossChord = (step: number) => inTurn(BOSS_CHORDS, 16, step);
const boss: Song = {
  id: "boss",
  bpm: 132,
  parts: [
    { play: pad(1200, 0.035), every: 16, notes: bossChord },
    { play: kick, every: 4, notes: () => HIT },
    { play: snare, every: 4, notes: (s) => (s % 16 === 4 || s % 16 === 12 ? HIT : null) },
    { play: hat, every: 2, notes: (s) => (s % 4 === 2 ? HIT : null) },
    {
      play: pluck("sawtooth", 400, 0.22, 0.18),
      every: 2,
      notes: (s) => bossChord(s)[0] - 12 + inTurn(BOSS_BASS, 2, s),
    },
    {
      play: pluck("square", 1800, 0.035, 0.12),
      every: 1,
      notes: (s) => {
        if (Math.floor(s / 64) % 2 === 0) return null; // bars 1-4 of every 8: no arpeggio yet
        const [root, third, fifth] = bossChord(s);
        return inTurn([root, third, fifth, root + 12], 1, s) + 12;
      },
    },
  ],
};

// MIDNIGHT: warm and resolving, F major, 72 BPM. F, Am, Bb, C (two bars
// each); the C chord leads straight back home to F when it starts over. A
// bright pad, soft bass, a slow bell-like arpeggio, and a simple melody.
const MIDNIGHT_CHORDS = [
  chord("F3", "A3", "C4"),
  chord("A3", "C4", "E4"),
  chord("A#3", "D4", "F4"),
  chord("C4", "E4", "G4"),
];
// One note per half bar (null = a rest), 16 halves = the 8 bars.
const MELODY = [
  "A4", "C5", "A4", null,
  "E4", "A4", "C5", null,
  "D5", "C5", "A#4", "A4",
  "G4", null, "E4", null,
];
const midnightChord = (step: number) => inTurn(MIDNIGHT_CHORDS, 32, step);
const midnight: Song = {
  id: "midnight",
  bpm: 72,
  parts: [
    { play: pad(1400, 0.045), every: 32, notes: midnightChord },
    { play: pluck("triangle", 600, 0.25, 1.6), every: 16, notes: (s) => midnightChord(s)[0] - 12 },
    { play: pluck("triangle", 2500, 0.05, 0.6), every: 2, notes: (s) => midnightChord(s)[inTurn([0, 1, 2, 1], 2, s)] + 12 },
    {
      play: lead(0.08),
      every: 8,
      notes: (s) => {
        const note = inTurn(MELODY, 8, s);
        return note === null ? null : m(note);
      },
    },
  ],
};

// ---------- Names ----------

export const MUSIC = {
  shop: sequence(shop),
  loop: sequence(loop),
  boss: sequence(boss),
  midnight: sequence(midnight),
};
export type MusicName = keyof typeof MUSIC;
