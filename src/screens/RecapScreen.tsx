// src/screens/RecapScreen.tsx
// "What you learned": shown after the episode's end card. The episode's skills
// appear one by one as unlocked abilities, then the player's numbers, then the
// buttons. The abilities come from the episode JSON, so each episode has its own.
import { motion } from "motion/react";
import { useGameState, type BossStats } from "../engine/gameState";
import type { Recap } from "../types";

type RecapScreenProps = {
  recap: Recap;
  bossPhases: number; // how many boss phases the episode had, for "Clean hits: 2 of 3"
  onPlayAgain: () => void;
};

function RecapScreen({ recap, bossPhases, onPlayAgain }: RecapScreenProps) {
  const game = useGameState();

  // Add a number up over every boss fight (Episode 1 has one).
  const bosses = Object.values(game.bosses);
  const total = (pick: (stats: BossStats) => number) =>
    bosses.reduce((sum, stats) => sum + pick(stats), 0);

  const stats = [
    { label: "Sparks lost", value: total((s) => s.sparksLost) },
    { label: "Clean hits", value: `${total((s) => s.cleanHits)} of ${bossPhases}` },
    { label: "ECHO answers used", value: game.echoAnswers.length },
    { label: "Mara's answers", value: total((s) => s.maraAnswers) },
  ];

  // The cards appear one after another; the stats and buttons follow the last one.
  const cardDelay = (i: number) => 0.5 + i * 0.12;
  const afterCards = cardDelay(recap.abilities.length) + 0.2;

  return (
    <main className="recap-screen">
      <p className="recap-kicker">Episode complete</p>
      {/* The title bursts in like a comic sound effect, then stays a little tilted. */}
      <motion.h1
        className="recap-title"
        initial={{ opacity: 0, scale: 0.5, rotate: -8 }}
        animate={{ opacity: 1, scale: 1, rotate: -2 }}
        transition={{ type: "spring", stiffness: 260, damping: 14 }}
      >
        {recap.title}
      </motion.h1>

      <ul className="recap-abilities">
        {recap.abilities.map((ability, i) => (
          <motion.li
            key={ability.name}
            className="ability-card"
            initial={{ opacity: 0, y: 24, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: cardDelay(i), duration: 0.35, ease: "easeOut" }}
          >
            {/* 01, 02... like issue numbers on a comic cover */}
            <span className="ability-number">{String(i + 1).padStart(2, "0")}</span>
            <h2 className="ability-name">{ability.name}</h2>
            <p className="ability-text">{ability.text}</p>
            <span className="ability-stamp">Unlocked</span>
          </motion.li>
        ))}
      </ul>

      <motion.section
        className="recap-stats"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: afterCards, duration: 0.4 }}
      >
        <h2 className="recap-stats-title">Your run</h2>
        {/* <dl> is a list of label and value pairs: right for stats. */}
        <dl>
          {stats.map((stat) => (
            <div key={stat.label} className="recap-stat">
              <dt>{stat.label}</dt>
              <dd>{stat.value}</dd>
            </div>
          ))}
        </dl>
      </motion.section>

      <motion.div
        className="recap-buttons"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: afterCards + 0.3, duration: 0.4 }}
      >
        <button className="run-button" onClick={onPlayAgain}>
          Play again
        </button>
        {/* A placeholder for now: it can't be pressed yet. */}
        <button className="run-button recap-next" disabled>
          {recap.nextEpisode}
          <span className="recap-soon">Coming soon</span>
        </button>
      </motion.div>
    </main>
  );
}

export default RecapScreen;
