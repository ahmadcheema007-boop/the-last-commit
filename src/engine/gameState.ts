// src/engine/gameState.ts
// A small store for things the story needs to remember, saved in the browser's
// localStorage so they survive a page refresh. Session 5 (ECHO hints, saving
// progress, the recap screen) can add more fields here.
//
// How to use it:
//   getGameState()                 read the current state
//   updateGameState(old => new)    change it: saves it and tells every listener
//   useGameState()                 the same state inside a React component,
//                                  which redraws whenever the state changes
import { useSyncExternalStore } from "react";

// The numbers kept for one boss fight.
export type BossStats = {
  sparksLost: number; // failed runs (each one costs a Spark)
  cleanHits: number; // phases passed on their first run (CRITICAL!)
  runsPerPhase: number[]; // how many runs each beaten phase took, restarts included
  maraAnswers: number; // phases where Mara had to give the full answer after restarts
};

export type GameState = {
  version: 2; // bump this if the shape changes, so old saves are ignored
  bosses: Record<string, BossStats>; // by boss id, e.g. "boss-fight"
  echoAnswers: string[]; // ids of challenges/phases where ECHO's Answer was opened
};

export const EMPTY_BOSS_STATS: BossStats = {
  sparksLost: 0,
  cleanHits: 0,
  runsPerPhase: [],
  maraAnswers: 0,
};

const STORAGE_KEY = "the-last-commit:game-state";
const EMPTY_STATE: GameState = { version: 2, bosses: {}, echoAnswers: [] };

// Reads the saved state. Anything missing, broken or from an older version
// starts fresh instead of crashing the game.
function load(): GameState {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (saved?.version === 2 && typeof saved.bosses === "object" && Array.isArray(saved.echoAnswers)) {
      return saved;
    }
  } catch {
    // Not valid JSON, or localStorage is blocked (some private windows): start fresh.
  }
  return EMPTY_STATE;
}

let state: GameState = load();
const listeners = new Set<() => void>();

export function getGameState(): GameState {
  return state;
}

// `change` gets the old state and returns a NEW one (never edit the old one:
// React only notices a change when it gets a different object).
export function updateGameState(change: (old: GameState) => GameState): void {
  state = change(state);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked: the game still works, it just won't remember.
  }
  listeners.forEach((listener) => listener());
}

// Changes one boss's numbers, e.g. updateBossStats("boss-fight", s => ({ ...s, cleanHits: s.cleanHits + 1 })).
export function updateBossStats(bossId: string, change: (old: BossStats) => BossStats): void {
  updateGameState((old) => ({
    ...old,
    bosses: { ...old.bosses, [bossId]: change(old.bosses[bossId] ?? EMPTY_BOSS_STATS) },
  }));
}

// Remembers that the player opened ECHO's Answer for this challenge or phase.
// Each one counts once, however often it's opened again.
export function recordEchoAnswer(challengeId: string): void {
  if (state.echoAnswers.includes(challengeId)) return;
  updateGameState((old) => ({ ...old, echoAnswers: [...old.echoAnswers, challengeId] }));
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// React hook: the current state, redrawing the component when it changes.
export function useGameState(): GameState {
  return useSyncExternalStore(subscribe, getGameState);
}
