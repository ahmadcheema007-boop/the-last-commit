// src/screens/ChallengeScreen.tsx
// One coding challenge: the story and lesson on the left, the editor and output on the right.
import { useState } from "react";
import CodeTerminal from "../components/CodeTerminal";
import HintPanel, { type Helper } from "../components/HintPanel";
import type { CheckResult } from "../engine/checker";
import { playSound } from "../engine/sounds";
import type { Challenge } from "../types";

type ChallengeScreenProps = {
  challenge: Challenge;
  helper: Helper; // who gives hints: ECHO, or Mara before ECHO wakes up
  onNext: () => void; // called when the player clicks Next after passing
};

function ChallengeScreen({ challenge, helper, onNext }: ChallengeScreenProps) {
  // The latest check, for the verdict. The terminal reports it after every run.
  const [check, setCheck] = useState<CheckResult | null>(null);

  // A result came back: the ACCESS GRANTED stamp gets its sound, and code that
  // never ended (stopped by the 2-second timeout) glitches.
  function handleChecked(result: CheckResult | null) {
    setCheck(result);
    if (result?.passed) playSound("access-granted");
    else if (result?.run?.timedOut) playSound("glitch");
  }

  return (
    <div className="challenge-grid">
      {/* Left column: a comic panel with the story and the lesson */}
      <section className="panel">
        <h2 className="panel-title">{challenge.title}</h2>
        <p className="caption">{challenge.goal}</p>
        <h3 className="lesson-heading">Lesson recap</h3>
        <p className="lesson">{challenge.lesson}</p>
        <HintPanel
          helper={helper}
          hints={challenge.hints}
          challengeId={challenge.id}
          glance={challenge.echoGlance}
        />
      </section>

      {/* Right column: the Archive terminal, with the verdict under the Run button */}
      <CodeTerminal challenge={challenge} onChecked={handleChecked} remember>
        {check &&
          (check.passed ? (
            <div className="verdict-row">
              <div className="stamp">ACCESS GRANTED</div>
              <button className="run-button next-button" onClick={onNext}>
                Next
              </button>
            </div>
          ) : (
            <div className="fail-caption">{check.reason}</div>
          ))}
      </CodeTerminal>
    </div>
  );
}

export default ChallengeScreen;
