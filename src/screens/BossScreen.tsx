// src/screens/BossScreen.tsx
// The boss fight. First a dramatic title card, then the battle: the boss and its
// health bar at the top, Jules's Sparks and the phase on the left, the Archive
// terminal on the right, and a wall clock in the corner.
//
// The rules:
// - Correct code is a hit: one health segment breaks, then the next phase starts.
//   Passing on the FIRST run of a phase, without ECHO's Answer, is a clean hit: a bigger CRITICAL! effect
//   (still exactly one segment, so no phase is ever skipped).
// - Wrong code: the boss strikes and Jules loses a Spark.
// - Losing all Sparks restarts only the current phase, with a hint from Mara.
// - The last hit breaks the boss. When that's finished, Continue goes on.
// Every number the story needs later is saved in the game-state store.
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import CodeTerminal from "../components/CodeTerminal";
import HintPanel, { type Helper } from "../components/HintPanel";
import SmallScreenNote from "../components/SmallScreenNote";
import SpeechBubble from "../components/SpeechBubble";
import type { CheckResult } from "../engine/checker";
import { EMPTY_BOSS_STATS, getGameState, updateBossStats } from "../engine/gameState";
import { playSound, type SoundName } from "../engine/sounds";
import type { Boss, Scene } from "../types";
import StoryScreen from "./StoryScreen";

const MAX_SPARKS = 3;

// How long each moment lasts, in milliseconds.
const HIT_PAUSE = 1600; // after a hit, before the next phase starts
const STRIKE_TIME = 900; // the boss's strike effect
const RESTART_PAUSE = 1500; // after the last Spark is lost, before the phase restarts
const DEFEAT_TIME = 3200; // the boss breaking apart, before Continue appears

// ---------- Small parts ----------

// One segment per phase. Segments that are gone look broken.
function HealthBar({ total, left }: { total: number; left: number }) {
  return (
    <div className="health-bar" role="meter" aria-label="Boss health" aria-valuemin={0}
      aria-valuemax={total} aria-valuenow={left}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`health-segment${i < left ? "" : " broken"}`} />
      ))}
    </div>
  );
}

// Jules's Sparks: a filled star for each one left, an empty star for each lost.
function Sparks({ left }: { left: number }) {
  return (
    <div className="sparks" aria-label={`${left} of ${MAX_SPARKS} Sparks left`}>
      <span className="sparks-label">SPARKS</span>
      {Array.from({ length: MAX_SPARKS }, (_, i) => (
        <span key={i} className={`spark${i < left ? "" : " spent"}`} aria-hidden="true">
          {i < left ? "★" : "☆"}
        </span>
      ))}
    </div>
  );
}

// The shop's wall clock, counting up from 11:59:00, one real second at a time.
// It can't reach midnight until the loop is broken, so it sticks at 11:59:59.
function WallClock() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => Math.min(s + 1, 59)), 1000);
    return () => clearInterval(timer); // stop counting when the fight ends
  }, []);

  // A tick for every second that passes. At 11:59:59 the number stops
  // changing, so this stops running and the ticking stops too.
  useEffect(() => {
    if (seconds > 0) playSound("tick");
  }, [seconds]);

  const stuck = seconds === 59;
  return (
    <div className={`wall-clock${stuck ? " stuck" : ""}`} aria-label={`Time: 11:59 and ${seconds} seconds`}>
      <svg viewBox="-50 -50 100 100" aria-hidden="true">
        <circle r="46" className="clock-face" />
        {Array.from({ length: 12 }, (_, i) => (
          <line key={i} y1="-40" y2="-34" transform={`rotate(${i * 30})`} className="clock-tick" />
        ))}
        {/* Hour hand just before 12, minute hand on 59, second hand moving. */}
        <line y2="-22" transform="rotate(-0.5)" className="clock-hour" />
        <line y2="-33" transform="rotate(354)" className="clock-minute" />
        <line y2="-38" transform={`rotate(${seconds * 6})`} className="clock-second" />
        <circle r="3" className="clock-pin" />
      </svg>
      <span className="clock-digits">11:59:{String(seconds).padStart(2, "0")}</span>
    </div>
  );
}

// ---------- Effects ----------

// The moment playing right now. `n` goes up every time, so React treats each
// one as new and replays its animation, even the same kind twice in a row.
type EffectKind = "hit" | "critical" | "strike" | "timeout" | "break";
type Effect = { kind: EffectKind; n: number };

const SFX_WORDS: Partial<Record<EffectKind, string>> = {
  hit: "COMPILE!",
  critical: "CRITICAL!",
  break: "BREAK!",
};

// The sounds each moment plays. A strike (wrong code, or code that never ends)
// is the Warden's glitch plus the Spark being lost.
const EFFECT_SOUNDS: Record<EffectKind, SoundName[]> = {
  hit: ["compile"],
  critical: ["critical"],
  break: ["break"],
  strike: ["glitch", "spark-lost"],
  timeout: ["glitch", "spark-lost"],
};

// Full-screen layer for the big moments: the sound-effect word, the flashes,
// and the Warden's stolen line when the code never ends.
function EffectLayer({ effect }: { effect: Effect }) {
  const word = SFX_WORDS[effect.kind];
  return (
    <div key={effect.n} className={`fx-layer fx-${effect.kind}`} aria-hidden="true">
      {word && (
        <motion.span
          className="fx-word"
          // Pop: start small and twisted, overshoot a little, settle at a tilt.
          initial={{ scale: 0.2, rotate: -25, opacity: 0 }}
          animate={{ scale: 1, rotate: -6, opacity: 1 }}
          transition={{ type: "spring", stiffness: 380, damping: 11 }}
        >
          {word}
        </motion.span>
      )}
      {effect.kind === "timeout" && (
        <div className="fx-echoes">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} style={{ animationDelay: `${i * 0.12}s` }}>Did you hear that?</span>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- The fight ----------

type BossScreenProps = {
  boss: Boss;
  helper: Helper; // who gives hints: ECHO, or Mara before ECHO wakes up
  onDone: () => void; // called when the player continues after the boss breaks
};

// What Mara is saying at the top of the left panel, if anything.
type MaraNote = { text: string; hint?: string };

function BossScreen({ boss, helper, onDone }: BossScreenProps) {
  const [stage, setStage] = useState<"intro" | "battle">("intro");
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [check, setCheck] = useState<CheckResult | null>(null);
  const [sparks, setSparks] = useState(MAX_SPARKS);
  const [restarts, setRestarts] = useState(0); // times THIS phase has restarted
  const [runs, setRuns] = useState(0); // runs in this phase, restarts included
  const [effect, setEffect] = useState<Effect | null>(null);
  const [mara, setMara] = useState<MaraNote | null>(null);
  const [defeated, setDefeated] = useState(false);
  const [canContinue, setCanContinue] = useState(false); // true once the boss has broken apart
  const effectCount = useRef(0);

  // Timers that are still waiting when the screen closes must not fire, so they
  // are all remembered here and cancelled on the way out.
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  function later(ms: number, action: () => void) {
    timers.current.push(window.setTimeout(action, ms));
  }

  // Space or Enter continues too, once the Continue button is showing. Keys typed
  // into the code editor (a textarea) or on a focused button are left alone.
  useEffect(() => {
    if (!canContinue) return;
    function handleKey(event: KeyboardEvent) {
      if (event.repeat || (event.key !== " " && event.key !== "Enter")) return;
      if (event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLButtonElement) return;
      event.preventDefault();
      onDone();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [canContinue, onDone]);

  // Records into this boss's saved numbers.
  function record(change: Parameters<typeof updateBossStats>[1]) {
    updateBossStats(boss.id, change);
  }

  // Leaving the title card starts a new fight, so any old numbers are cleared.
  function startFight() {
    updateBossStats(boss.id, () => EMPTY_BOSS_STATS);
    setStage("battle");
  }

  function play(kind: EffectKind) {
    EFFECT_SOUNDS[kind].forEach((name) => playSound(name));
    effectCount.current += 1;
    setEffect({ kind, n: effectCount.current });
  }

  // The title card is an ordinary comic panel, played by the story screen.
  if (stage === "intro") {
    const introScene: Scene = {
      id: `${boss.id}-intro`,
      panels: [
        {
          id: `${boss.id}-card`,
          card: { title: `BOSS: ${boss.name}` },
          captions: [],
          bubbles: [],
          sfx: [{ text: boss.introSfx, position: "bottom-right" }],
          effect: "glitch",
          sound: ["skrrzzzt"],
        },
      ],
    };
    return <StoryScreen scene={introScene} onDone={startFight} />;
  }

  const phase = boss.phases[phaseIndex];
  const isLastPhase = phaseIndex === boss.phases.length - 1;
  const hitLanded = check?.passed === true; // this phase is beaten, waiting to move on
  const healthLeft = boss.phases.length - phaseIndex - (hitLanded ? 1 : 0);
  const busy = effect !== null || hitLanded; // no runs while a moment is playing

  // Called by the terminal: null when a run starts, then the result.
  function handleChecked(result: CheckResult | null) {
    setCheck(result);
    if (result === null) return;
    const runsNow = runs + 1;
    setRuns(runsNow);

    if (result.passed) {
      // Clean = first run, without opening ECHO's Answer for this phase.
      const usedAnswer = getGameState().echoAnswers.includes(phase.id);
      landHit(runsNow === 1 && !usedAnswer);
    } else {
      takeStrike(result.run?.timedOut === true);
    }
  }

  function landHit(clean: boolean) {
    record((s) => ({
      ...s,
      cleanHits: s.cleanHits + (clean ? 1 : 0),
      runsPerPhase: [...s.runsPerPhase, runs + 1],
    }));

    if (isLastPhase) {
      play("break");
      setDefeated(true);
      later(DEFEAT_TIME, () => {
        setEffect(null);
        setCanContinue(true);
      });
      return;
    }

    play(clean ? "critical" : "hit");
    later(HIT_PAUSE, () => {
      setPhaseIndex(phaseIndex + 1);
      setCheck(null);
      setRuns(0);
      setRestarts(0);
      setEffect(null);
      setMara(phase.afterLine ? { text: phase.afterLine } : null);
    });
  }

  function takeStrike(timedOut: boolean) {
    const sparksLeft = sparks - 1;
    setSparks(sparksLeft);
    record((s) => ({ ...s, sparksLost: s.sparksLost + 1 }));
    play(timedOut ? "timeout" : "strike");

    if (sparksLeft > 0) {
      later(STRIKE_TIME, () => setEffect(null));
      return;
    }
    // No Sparks left: restart this phase only, with an encouraging line and the
    // next hint (the 1st restart gives hint 1, the 2nd gives hint 2, and so on).
    later(RESTART_PAUSE, () => {
      const hintIndex = Math.min(restarts, phase.hints.length - 1);
      const hint = phase.hints[hintIndex];
      // The last hint is the full answer. Count it once per phase, separately
      // from ECHO's answers (it doesn't change ZERO's line at the end).
      if (restarts === phase.hints.length - 1) {
        record((s) => ({ ...s, maraAnswers: s.maraAnswers + 1 }));
      }
      const line = boss.encouragement[restarts % boss.encouragement.length];
      setMara({ text: line, hint });
      setRestarts(restarts + 1);
      setSparks(MAX_SPARKS);
      setCheck(null); // the fresh terminal starts without the old error under it
      setEffect(null);
    });
  }

  const screenClass = ["boss-screen", effect ? `screen-${effect.kind}` : ""].join(" ");

  return (
    <>
      {/* The clock and the effects sit outside the shaking part of the screen:
          anything inside an element that moves would move (and be clipped) too. */}
      <WallClock />
      {effect && <EffectLayer effect={effect} />}

      <div className={screenClass}>
        <header className="boss-header">
          <img
            // A new key restarts the portrait's reaction animation each time. Once
            // the boss is defeated the key stays put, so the break-apart animation
            // plays once and isn't restarted when the effect ends.
            key={defeated ? "defeated" : (effect?.n ?? 0)}
            className={`boss-portrait${effect ? ` portrait-${effect.kind}` : ""}${defeated ? " defeated" : ""}`}
            src={boss.portrait}
            alt={boss.name}
          />
          <div className="boss-info">
            <h2 className="boss-name">{boss.name}</h2>
            <HealthBar total={boss.phases.length} left={healthLeft} />
            <p className="boss-attack">{defeated ? "Its repeated frames collapse into one, then into nothing." : phase.attack}</p>
            {canContinue && (
              <button className="run-button next-button boss-continue" onClick={onDone} autoFocus>
                Continue ▶
              </button>
            )}
          </div>
        </header>

        {/* Phones and small windows only (see comic.css). */}
        <SmallScreenNote />
        <div className="challenge-grid">
          <section className="panel">
            <Sparks left={sparks} />
            {mara && (
              <div className="mara-note">
                <SpeechBubble speaker="mara" text={mara.text} tail="down-left" />
                {mara.hint && (
                  <div className="mara-hint">
                    <span className="mara-hint-label">HINT</span>
                    <pre>{mara.hint}</pre>
                  </div>
                )}
              </div>
            )}
            <p className="phase-count">
              Phase {phaseIndex + 1} of {boss.phases.length}
            </p>
            <h2 className="panel-title">{phase.title}</h2>
            <p className="caption">{phase.goal}</p>
            <h3 className="lesson-heading">Lesson recap</h3>
            <p className="lesson">{phase.lesson}</p>
            {/* key: each phase starts with ECHO closed and no tiers open. */}
            <HintPanel key={phase.id} helper={helper} hints={phase.hints} challengeId={phase.id} />
          </section>

          {/* key: a new phase, or a restart, gets a fresh terminal with the starter code. */}
          <CodeTerminal
            key={`${phase.id}-${restarts}`}
            challenge={phase}
            onChecked={handleChecked}
            disabled={busy}
          >
            {check && !check.passed && <div className="fail-caption">{check.reason}</div>}
            {sparks === 0 && <p className="restart-note">Out of Sparks. The phase restarts...</p>}
          </CodeTerminal>
        </div>
      </div>
    </>
  );
}

export default BossScreen;
