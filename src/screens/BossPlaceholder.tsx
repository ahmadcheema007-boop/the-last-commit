// src/screens/BossPlaceholder.tsx
// TEMPORARY stand-in for the boss fight, until Session 4 Part 2 builds the real
// battle screen. It lists the phases so the data can be checked, then continues.
import type { Boss } from "../types";

type BossPlaceholderProps = {
  boss: Boss;
  onDone: () => void;
};

function BossPlaceholder({ boss, onDone }: BossPlaceholderProps) {
  return (
    <div className="panel complete">
      <h2 className="panel-title">BOSS FIGHT: {boss.name}</h2>
      <p className="caption">The battle screen comes in the next part. Phases:</p>
      <ol>
        {boss.phases.map((phase) => (
          <li key={phase.id}>
            <strong>{phase.title}</strong>: {phase.goal}
          </li>
        ))}
      </ol>
      <button className="run-button next-button" onClick={onDone}>
        Skip for now ▶
      </button>
    </div>
  );
}

export default BossPlaceholder;
