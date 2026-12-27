// src/screens/TitleScreen.tsx
// A TV-style opening sequence (about 15 seconds), then a START button, or
// CONTINUE and NEW GAME when there's a save.
//
// Timeline (seconds):
//   0-1        black screen with faint static
//   1-3.6      "AHMAD NADEEM CHEEMA / PRESENTS" fades in, holds, fades out
//   3.7-4.9    the town fades in, then pushes in slowly for 12 seconds
//   4.5-8.5    the title assembles letter by letter while its neon glow builds
//   8.5-9.5    a short glitch on the title, then it settles brighter
//   9.5-11.5   the tagline types out
//   11.5-12.5  "EPISODE 1: THE LOOP" fades in
//   12.5+      the buttons and the Archive status line appear
// Everything after the credit is written as its original time + SHIFT.
//
// A click or keypress before the end skips to the final state. Players who ask
// their system for reduced motion see the credit with a simple fade, then the
// final state.
import { Fragment, useEffect, useState, type MouseEvent } from "react";
import { motion, useReducedMotion } from "motion/react";

const TITLE = "THE LAST COMMIT";
const TAGLINE = "The machines stopped thinking for us. Now we have to.";

const CREDIT_START = 1; // seconds of black and static before the credit
const CREDIT_LENGTH = 2.6; // 0.8s fade in + 1.2s hold + 0.6s fade out
const SHIFT = 2.5; // everything after the credit starts this much later
const SEQUENCE_END = 10 + SHIFT; // seconds until START appears
const REDUCED_CREDIT_START = 0.3; // reduced motion: short pause before the credit

// The title, laid out on two lines on purpose: "THE LAST" / "COMMIT".
// Each word records the index of its first letter, counted across the whole
// title, so every letter gets its own number (used for its direction and delay).
const TITLE_LINE_WORDS = [["THE", "LAST"], ["COMMIT"]];
let letterCount = 0;
const TITLE_LINES = TITLE_LINE_WORDS.map((words) =>
  words.map((word) => {
    const firstIndex = letterCount;
    letterCount += word.length;
    return { word, firstIndex };
  }),
);

// Each letter starts offset in a different direction. Turning by about 137.5°
// (2.4 radians) per letter spreads the directions evenly around a circle.
function letterOffset(i: number) {
  const angle = i * 2.4;
  return { x: Math.cos(angle) * 50, y: Math.sin(angle) * 30 };
}

// Neon glow levels for the title. Each has three shadows in the same order,
// so Motion can blend smoothly from one to the next.
const GLOW_OFF =
  "0 0 0px rgba(232, 32, 42, 0), 0 0 0px rgba(232, 32, 42, 0), 0 0 0px rgba(232, 32, 42, 0)";
const GLOW_ON =
  "0 0 6px rgba(232, 32, 42, 0.9), 0 0 18px rgba(232, 32, 42, 0.6), 0 0 40px rgba(232, 32, 42, 0.35)";
const GLOW_BRIGHT =
  "0 0 8px rgba(255, 60, 70, 1), 0 0 26px rgba(232, 32, 42, 0.8), 0 0 60px rgba(232, 32, 42, 0.5)";

// Red/blue colour fringes for the glitch (also the same shape, so they blend).
const NO_FRINGE = "drop-shadow(0px 0 0 rgba(255, 40, 60, 0)) drop-shadow(0px 0 0 rgba(40, 120, 255, 0))";
const FRINGE_A = "drop-shadow(-5px 0 0 rgba(255, 40, 60, 0.85)) drop-shadow(5px 0 0 rgba(40, 120, 255, 0.85))";
const FRINGE_B = "drop-shadow(4px 0 0 rgba(255, 40, 60, 0.85)) drop-shadow(-4px 0 0 rgba(40, 120, 255, 0.85))";

// The "presents" credit on black. It fades in, holds, and fades out on its own:
// the `times` list says where each opacity value sits in the 2.6 seconds.
// Opacity only, no movement, so it suits reduced motion too.
function Credit({ delay }: { delay: number }) {
  return (
    <motion.div
      className="title-credit"
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 1, 0] }}
      transition={{ delay, duration: CREDIT_LENGTH, times: [0, 0.8 / CREDIT_LENGTH, 2 / CREDIT_LENGTH, 1] }}
    >
      <p>AHMAD NADEEM CHEEMA</p>
      <p>PRESENTS</p>
    </motion.div>
  );
}

type SequenceProps = {
  instant: boolean; // true = show the final state without animating
  done: boolean; // true = show the buttons and the status line
  status: string;
  hasSave: boolean; // true = CONTINUE and NEW GAME instead of START
  confirming: boolean; // true = NEW GAME was pressed: ask "Start over?"
  setConfirming: (confirming: boolean) => void;
  onContinue: () => void;
  onNewGame: () => void;
};

// The buttons at the end of the sequence.
function TitleButtons({ hasSave, confirming, setConfirming, onContinue, onNewGame }: Omit<SequenceProps, "instant" | "done" | "status">) {
  // Every button stops its click here, so it doesn't also count as a "skip" click.
  const press = (action: () => void) => (event: MouseEvent) => {
    event.stopPropagation();
    action();
  };

  if (!hasSave) {
    return (
      <button className="run-button title-start" onClick={press(onNewGame)}>
        START
      </button>
    );
  }

  if (confirming) {
    // "No" gets the focus, so pressing Enter by accident keeps the save.
    return (
      <div className="title-confirm" role="alertdialog" aria-labelledby="confirm-heading" aria-describedby="confirm-text">
        <p id="confirm-heading" className="title-confirm-heading">Start over?</p>
        <p id="confirm-text">
          This erases your saved progress: your place in the story, your code, the boss fight and
          every time you opened ECHO's Answer.
        </p>
        <button className="run-button confirm-yes" onClick={press(onNewGame)}>
          Yes, start over
        </button>
        <button className="run-button" onClick={press(() => setConfirming(false))} autoFocus>
          No, keep my save
        </button>
      </div>
    );
  }

  return (
    <div className="title-buttons">
      <button className="run-button title-start" onClick={press(onContinue)}>
        CONTINUE
      </button>
      <button className="run-button title-new" onClick={press(() => setConfirming(true))}>
        NEW GAME
      </button>
    </div>
  );
}

// Everything on the title screen. It's its own component so TitleScreen can
// restart it in "instant" mode (with a new key) when the player skips.
function Sequence({ instant, done, status, ...buttons }: SequenceProps) {
  // initial={false} tells Motion: start at the `animate` values, don't animate.
  // So in instant mode every element simply appears in its final state.
  function from<T>(values: T): T | false {
    return instant ? false : values;
  }

  return (
    <>
      {/* Background: fades in from black after the credit and slowly pushes in. */}
      <motion.div
        className="title-bg"
        initial={from({ opacity: 0, scale: 1 })}
        animate={{ opacity: 1, scale: 1.15 }}
        transition={{
          opacity: { delay: 1.2 + SHIFT, duration: 1.2 },
          scale: { delay: SHIFT, duration: 12, ease: "linear" },
        }}
      />
      <div className="title-overlay" />
      {/* TV static: strong at first, then almost gone once the town appears. */}
      <motion.div
        className="title-static"
        initial={from({ opacity: 0.14 })}
        animate={{ opacity: 0.04 }}
        transition={{ delay: 1.5 + SHIFT, duration: 1 }}
      />

      {/* The credit only plays in the full sequence, not in the final state. */}
      {!instant && <Credit delay={CREDIT_START} />}

      <div className="title-content">
        {/* The glitch wrapper: jitters with red/blue fringes for half a second. */}
        <motion.div
          initial={from({ x: 0, filter: NO_FRINGE })}
          animate={{
            x: [0, -4, 3, -3, 4, -1, 0],
            filter: [NO_FRINGE, FRINGE_A, FRINGE_B, FRINGE_A, FRINGE_B, FRINGE_A, NO_FRINGE],
          }}
          transition={{ delay: 6 + SHIFT, duration: 0.5, ease: "linear" }}
        >
          {/* The glow (counting from SHIFT): off for 2s, normal by 6s, brighter at 7s.
              `times` says where each value sits in the 7 seconds (0 to 1). */}
          <motion.h1
            className="app-title title-screen-title"
            initial={from({ textShadow: GLOW_OFF })}
            animate={{ textShadow: [GLOW_OFF, GLOW_OFF, GLOW_ON, GLOW_ON, GLOW_BRIGHT] }}
            transition={{ delay: SHIFT, duration: 7, times: [0, 2 / 7, 6 / 7, 6.5 / 7, 1] }}
          >
            <span className="sr-only">{TITLE}</span>
            {/* Each line is its own block; each word is an inline-block with its
                letters animating inside it. The {" "} puts a real space between
                words (React adds no text between elements from a .map()). */}
            {TITLE_LINES.map((line, lineIndex) => (
              <span key={lineIndex} className="title-line" aria-hidden="true">
                {line.map(({ word, firstIndex }, w) => (
                  <Fragment key={word}>
                    {w > 0 && " "}
                    <span className="title-word">
                      {[...word].map((letter, j) => {
                        const i = firstIndex + j;
                        const offset = letterOffset(i);
                        return (
                          // Each letter: faint, blurred and offset, then drifts in and sharpens.
                          <motion.span
                            key={j}
                            className="title-letter"
                            initial={from({ opacity: 0, x: offset.x, y: offset.y, filter: "blur(12px)" })}
                            animate={{ opacity: 1, x: 0, y: 0, filter: "blur(0px)" }}
                            transition={{ delay: 2 + SHIFT + i * 0.08, duration: 2.8, ease: "easeOut" }}
                          >
                            {letter}
                          </motion.span>
                        );
                      })}
                    </span>
                  </Fragment>
                ))}
              </span>
            ))}
          </motion.h1>
        </motion.div>

        {/* Tagline: each character appears in turn, over 2 seconds. */}
        <p className="title-tagline">
          <span className="sr-only">{TAGLINE}</span>
          {[...TAGLINE].map((char, i) => (
            <motion.span
              key={i}
              aria-hidden="true"
              initial={from({ opacity: 0 })}
              animate={{ opacity: 1 }}
              transition={{ delay: 7 + SHIFT + i * (2 / TAGLINE.length), duration: 0.01 }}
            >
              {char}
            </motion.span>
          ))}
        </p>

        <motion.p
          className="title-episode"
          initial={from({ opacity: 0, y: 8 })}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 9 + SHIFT, duration: 1 }}
        >
          EPISODE 1: THE LOOP
        </motion.p>

        {done && (
          <motion.div initial={from({ opacity: 0 })} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
            <TitleButtons {...buttons} />
          </motion.div>
        )}
      </div>

      {done && (
        <motion.p
          className="status title-status"
          initial={from({ opacity: 0 })}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6 }}
        >
          {status}
        </motion.p>
      )}
    </>
  );
}

type TitleScreenProps = {
  status: string; // the Archive status line, e.g. "Archive fragment online"
  hasSave: boolean; // true = show CONTINUE and NEW GAME instead of START
  onContinue: () => void; // pick up at the saved step
  onNewGame: () => void; // wipe the save and start from the beginning
};

function TitleScreen({ status, hasSave, onContinue, onNewGame }: TitleScreenProps) {
  const reduceMotion = useReducedMotion(); // true if the player asked for less motion
  const [skipped, setSkipped] = useState(false);
  const [timeUp, setTimeUp] = useState(false);
  const [reducedCreditOver, setReducedCreditOver] = useState(false);
  const [confirming, setConfirming] = useState(false); // the "Start over?" question is showing

  // Reduced motion: first the credit on its own, then the final state.
  const showReducedCredit = reduceMotion === true && !skipped && !reducedCreditOver;
  const instant = skipped || (reduceMotion === true && reducedCreditOver);
  const done = instant || timeUp;

  // Full sequence: after it has played, mark it done so START appears.
  useEffect(() => {
    if (instant || reduceMotion) return;
    const timer = setTimeout(() => setTimeUp(true), SEQUENCE_END * 1000);
    return () => clearTimeout(timer);
  }, [instant, reduceMotion]);

  // Reduced motion: once the credit has faded out, switch to the final state.
  useEffect(() => {
    if (!showReducedCredit) return;
    const timer = setTimeout(
      () => setReducedCreditOver(true),
      (REDUCED_CREDIT_START + CREDIT_LENGTH) * 1000,
    );
    return () => clearTimeout(timer);
  }, [showReducedCredit]);

  // Keys: before the end, any key skips. At the end, Enter or Space picks the
  // main button (CONTINUE if there's a save, otherwise START), and Escape
  // answers "No" to "Start over?".
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.repeat) return; // ignore a held-down key repeating
      if (!done) {
        event.preventDefault();
        setSkipped(true);
      } else if (event.key === "Escape" && confirming) {
        setConfirming(false);
      } else if (event.key === "Enter" || event.key === " ") {
        // A focused button (the player tabbed to it, or "No" in the question)
        // presses itself, so leave the key to it.
        if (event.target instanceof HTMLButtonElement || confirming) return;
        event.preventDefault(); // stops Space scrolling the page
        if (hasSave) onContinue();
        else onNewGame();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [done, confirming, hasSave, onContinue, onNewGame]);

  return (
    // A click anywhere before the end skips the sequence.
    <div className="title-screen" onClick={() => !done && setSkipped(true)}>
      {showReducedCredit ? (
        <Credit delay={REDUCED_CREDIT_START} />
      ) : (
        // A new key makes React start Sequence fresh, this time in instant mode.
        <Sequence
          key={instant ? "instant" : "animated"}
          instant={instant}
          done={done}
          status={status}
          hasSave={hasSave}
          confirming={confirming}
          setConfirming={setConfirming}
          onContinue={onContinue}
          onNewGame={onNewGame}
        />
      )}
    </div>
  );
}

export default TitleScreen;
