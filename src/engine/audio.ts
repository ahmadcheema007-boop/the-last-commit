// src/engine/audio.ts
// The sound engine. Every sound in the game is made here, live, with the
// browser's Web Audio API: no audio files.
//
// How the sound flows (each box is an "audio node"; sound goes left to right):
//
//   one-shot effects ──► effects bus ─┐
//                                     ├─► master ─► compressor ─► speakers
//   music track(s) ──► fade ─► music bus ─┘
//
//   - The buses set the music and effects volumes.
//   - Master is the mute switch (volume 0 or 1).
//   - The compressor squashes sudden loud peaks, so many sounds at once don't distort.
//   - Each music track gets its own "fade" volume, so one can fade out while
//     the next fades in (a crossfade).
//
// How to use it:
//   unlockAudio()            call from a click (START / CONTINUE): turns sound on
//   playSfx(recipe)          play a one-shot sound effect
//   playMusic(track)         switch music with a crossfade (null = silence)
//   setMuted / setMusicVolume / setEffectsVolume    change the settings
//   useSoundSettings()       the settings inside a React component
import { useSyncExternalStore } from "react";

// ---------- Types ----------

// A sound effect recipe: builds the sound out of audio nodes, connects them to
// `out`, and schedules it to start at time `at` (in the context's clock, seconds).
export type SoundRecipe = (ctx: AudioContext, out: AudioNode, at: number) => void;

// A music track: `start` begins playing into `out` and returns a function that
// stops it. `id` tells tracks apart, so asking for the track that's already
// playing does nothing.
export type MusicTrack = {
  id: string;
  start: (ctx: AudioContext, out: AudioNode) => () => void;
};

// The player's sound settings. Volumes go from 0 (silent) to 1 (full).
export type SoundSettings = {
  muted: boolean;
  music: number;
  effects: number;
};

// ---------- Settings (saved in localStorage) ----------

// Separate from the game-state store on purpose: NEW GAME wipes the save, but
// it shouldn't reset the player's volume.
const SETTINGS_KEY = "the-last-commit:sound";
// Music quieter than effects by default, so it sits under the action.
const DEFAULT_SETTINGS: SoundSettings = { muted: false, music: 0.45, effects: 0.8 };

// Keeps a number between 0 and 1. Anything that isn't a number gets `fallback`.
function volume(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback;
}

// Reads the saved settings. Missing or broken values fall back to the defaults.
function loadSettings(): SoundSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "null");
    if (typeof saved === "object" && saved !== null) {
      return {
        muted: saved.muted === true,
        music: volume(saved.music, DEFAULT_SETTINGS.music),
        effects: volume(saved.effects, DEFAULT_SETTINGS.effects),
      };
    }
  } catch {
    // Not valid JSON, or localStorage is blocked: use the defaults.
  }
  return DEFAULT_SETTINGS;
}

let settings: SoundSettings = loadSettings();
const listeners = new Set<() => void>();

// Saves new settings, sends them to the speakers, and tells every listener.
function changeSettings(change: Partial<SoundSettings>): void {
  settings = { ...settings, ...change };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage blocked: the setting works until the page is closed.
  }
  applySettings();
  listeners.forEach((listener) => listener());
}

export function setMuted(muted: boolean): void {
  changeSettings({ muted });
}
export function setMusicVolume(music: number): void {
  changeSettings({ music: volume(music, settings.music) });
}
export function setEffectsVolume(effects: number): void {
  changeSettings({ effects: volume(effects, settings.effects) });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// React hook: the current settings, redrawing the component when they change.
export function useSoundSettings(): SoundSettings {
  return useSyncExternalStore(subscribe, () => settings);
}

// ---------- The audio graph ----------

// Everything below is null until unlockAudio() runs: browsers refuse to play
// sound before the player has clicked or pressed a key on the page.
type Graph = {
  ctx: AudioContext;
  master: GainNode;
  musicBus: GainNode;
  effectsBus: GainNode;
};
let graph: Graph | null = null;

// The music that's playing now, and the last track asked for (kept even before
// unlock, so the title music can start the moment sound is allowed).
type PlayingTrack = { id: string; fade: GainNode; stop: () => void };
let playing: PlayingTrack | null = null;
let wantedTrack: MusicTrack | null = null;

// Our ears hear loudness on a curve, not a straight line: half the slider
// should sound half as loud, which takes much less than half the signal.
// Squaring the slider value is a simple, good-enough version of that curve.
function loudness(slider: number): number {
  return slider * slider;
}

// Glides a volume to `value` over about a tenth of a second. Jumping straight
// to a new volume makes an audible click.
function glide(param: AudioParam, value: number, ctx: AudioContext): void {
  param.setTargetAtTime(value, ctx.currentTime, 0.03);
}

// Sends the current settings to the buses (does nothing before unlock).
function applySettings(): void {
  if (!graph) return;
  const { ctx, master, musicBus, effectsBus } = graph;
  glide(master.gain, settings.muted ? 0 : 1, ctx);
  glide(musicBus.gain, loudness(settings.music), ctx);
  glide(effectsBus.gain, loudness(settings.effects), ctx);
}

// Turns sound on. Call it from a click or key handler (START, CONTINUE...).
// Safe to call again: later calls only wake the sound up if the browser paused it.
export function unlockAudio(): void {
  if (graph) {
    if (graph.ctx.state !== "running") void graph.ctx.resume();
    return;
  }
  // Very old browsers have no Web Audio at all: the game still works, silently.
  if (typeof AudioContext === "undefined") return;

  const ctx = new AudioContext();
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -14; // start squashing peaks above this level (dB)
  compressor.ratio.value = 4; // above it, 4 dB in becomes 1 dB out
  compressor.connect(ctx.destination);

  const master = ctx.createGain();
  master.gain.value = 0; // start silent; applySettings() glides it up
  master.connect(compressor);

  const musicBus = ctx.createGain();
  const effectsBus = ctx.createGain();
  musicBus.connect(master);
  effectsBus.connect(master);

  graph = { ctx, master, musicBus, effectsBus };
  applySettings();
  // Some browsers create the context paused even inside a click.
  if (ctx.state !== "running") void ctx.resume();

  // Music asked for before the click starts now.
  if (wantedTrack) {
    const track = wantedTrack;
    wantedTrack = null;
    playMusic(track);
  }
}

// ---------- Sound effects ----------

// Plays a one-shot sound effect now. Before unlock, or while muted, it's skipped
// (a muted sound would be silent anyway, so there's no point building it).
export function playSfx(recipe: SoundRecipe): void {
  if (!graph || settings.muted) return;
  recipe(graph.ctx, graph.effectsBus, graph.ctx.currentTime);
}

// ---------- Music ----------

// Switches to `track`, fading the old music out and the new one in over
// `fadeSeconds`. playMusic(null) fades to silence. Asking for the track that's
// already playing does nothing, so screens can call this freely.
export function playMusic(track: MusicTrack | null, fadeSeconds = 2): void {
  if (!graph) {
    wantedTrack = track; // remember it until unlockAudio()
    return;
  }
  if ((playing?.id ?? null) === (track?.id ?? null)) return;
  const { ctx, musicBus } = graph;
  const now = ctx.currentTime;

  // Fade the old track out, then stop it and unplug its nodes.
  if (playing) {
    const old = playing;
    old.fade.gain.cancelScheduledValues(now);
    old.fade.gain.setValueAtTime(old.fade.gain.value, now);
    old.fade.gain.linearRampToValueAtTime(0, now + fadeSeconds);
    setTimeout(() => {
      old.stop();
      old.fade.disconnect();
    }, fadeSeconds * 1000 + 100);
    playing = null;
  }

  // Start the new track silent and fade it in.
  if (track) {
    const fade = ctx.createGain();
    fade.gain.setValueAtTime(0, now);
    fade.gain.linearRampToValueAtTime(1, now + fadeSeconds);
    fade.connect(musicBus);
    playing = { id: track.id, fade, stop: track.start(ctx, fade) };
  }
}
