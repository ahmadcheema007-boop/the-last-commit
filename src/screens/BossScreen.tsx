// src/screens/BossScreen.tsx
// The boss fight. First a dramatic title card, then the battle: the boss and its
// health bar at the top, Jules's Sparks and the phase on the left, the Archive
// terminal on the right, and a wall clock in the corner.
// Session 4 Part 2: the layout and the phases. Hits, damage, Spark loss and
// phase restarts come in Part 3.
import { useEffect, useState } from "react";
import CodeTerminal from "../components/CodeTerminal";
import SpeechBubble from "../components/SpeechBubble";
import type { CheckResult } from "../engine/checker";
import type { Boss, Scene } from "../types";
import StoryScreen from "./StoryScreen";

const MAX_SPARKS = 3;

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

// ---------- The fight ----------

type BossScreenProps = {
  boss: Boss;
  onDone: () => void; // called after the last phase, to go on to the ending
};

function BossScreen({ boss, onDone }: BossScreenProps) {
  const [stage, setStage] = useState<"intro" | "battle">("intro");
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [check, setCheck] = useState<CheckResult | null>(null);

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
        },
      ],
    };
    return <StoryScreen scene={introScene} onDone={() => setStage("battle")} />;
  }

  const phase = boss.phases[phaseIndex];
  const isLastPhase = phaseIndex === boss.phases.length - 1;
  const cleared = check?.passed === true;
  // A cleared phase has lost its segment already.
  const healthLeft = boss.phases.length - phaseIndex - (cleared ? 1 : 0);

  function nextPhase() {
    if (isLastPhase) {
      onDone();
    } else {
      setCheck(null);
      setPhaseIndex(phaseIndex + 1);
    }
  }

  return (
    <div className="boss-screen">
      <WallClock />

      <header className="boss-header">
        <img className="boss-portrait" src={boss.portrait} alt={boss.name} />
        <div className="boss-info">
          <h2 className="boss-name">{boss.name}</h2>
          <HealthBar total={boss.phases.length} left={healthLeft} />
          <p className="boss-attack">{phase.attack}</p>
        </div>
      </header>

      <div className="challenge-grid">
        <section className="panel">
          <Sparks left={MAX_SPARKS} />
          <p className="phase-count">
            Phase {phaseIndex + 1} of {boss.phases.length}
          </p>
          <h2 className="panel-title">{phase.title}</h2>
          <p className="caption">{phase.goal}</p>
          <h3 className="lesson-heading">Lesson recap</h3>
          <p className="lesson">{phase.lesson}</p>
        </section>

        {/* key: a new phase gets a fresh terminal with that phase's starter code. */}
        <CodeTerminal key={phase.id} challenge={phase} onChecked={setCheck} disabled={cleared}>
          {check &&
            (check.passed ? (
              <div className="phase-cleared">
                <div className="verdict-row">
                  <div className="stamp">PHASE CLEARED</div>
                  <button className="run-button next-button" onClick={nextPhase}>
                    {isLastPhase ? "Finish ▶" : "Next phase ▶"}
                  </button>
                </div>
                {phase.afterLine && (
                  <SpeechBubble speaker="mara" text={phase.afterLine} tail="down-left" />
                )}
              </div>
            ) : (
              <div className="fail-caption">{check.reason}</div>
            ))}
        </CodeTerminal>
      </div>
    </div>
  );
}

export default BossScreen;
