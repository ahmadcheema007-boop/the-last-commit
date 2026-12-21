// src/screens/CharactersPage.tsx
// A test page at /characters for checking the character rigs. Not part of the
// game. Pick a pose and a face, turn single bones, or drag a hand or foot.
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Noor } from "../cutscene/characters/Noor";
import { NOOR_SKELETON } from "../cutscene/characters/noorDesign";
import { EXPRESSIONS, EYES, MOUTHS } from "../cutscene/characters/types";
import type { Expression, EyeState, MouthShape } from "../cutscene/characters/types";
import { withIdle } from "../cutscene/rig/idle";
import { POSE_NAMES, POSES, type PoseName, type StagedPose } from "../cutscene/rig/poses";
import { BONES, LIMB_NAMES, LIMBS, solvePose, type BoneName, type LimbName, type Reach, type Rotations } from "../cutscene/rig/skeleton";
import "../styles/comic.css";
import "../cutscene/cutscene.css";

type ChoiceProps<T extends string> = {
  label: string;
  options: readonly T[];
  value: T;
  onPick: (option: T) => void;
};

// One row of buttons. <T> lets the same component work for any list of words.
function Choice<T extends string>({ label, options, value, onPick }: ChoiceProps<T>) {
  return (
    <fieldset className="lab-choice">
      <legend>{label}</legend>
      {options.map((option) => (
        <button key={option} aria-pressed={option === value} onClick={() => onPick(option)}>
          {option}
        </button>
      ))}
    </fieldset>
  );
}

const ON_OFF = ["on", "off"] as const;
type OnOff = (typeof ON_OFF)[number];

// Counts seconds while `on`, 12 times a second ("on twos") for the choppy
// comic feel. Phase B's timeline will replace this.
function useClock(on: boolean): number {
  const [ticks, setTicks] = useState(0);
  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => setTicks((t) => t + 1), 1000 / 12);
    return () => clearInterval(timer);
  }, [on]);
  return ticks / 12;
}

type StageProps = {
  pose: StagedPose;
  manual: Rotations;
  idle: boolean;
  showBones: boolean;
  face: { expression: Expression; mouth: MouthShape; eyes: EyeState; boltLit: boolean };
  onDrag: (limb: LimbName, x: number, y: number) => void;
};

// The picture. The clock lives in here, so each tick redraws only the stage
// and not the whole panel of buttons and sliders.
function Stage({ pose, manual, idle, showBones, face, onDrag }: StageProps) {
  const svg = useRef<SVGSVGElement>(null);
  const clock = useClock(idle);
  const time = idle ? clock : undefined;
  const { joints } = solvePose(NOOR_SKELETON, idle ? withIdle(pose, clock) : pose, manual);

  function drag(limb: LimbName, event: PointerEvent) {
    if (event.buttons !== 1 || !svg.current) return;
    // Convert from screen pixels to the drawing's own units.
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.current.getScreenCTM()!.inverse());
    onDrag(limb, point.x, point.y);
  }

  return (
    <svg className="lab-stage" ref={svg} viewBox="-410 -940 820 990">
      <ellipse cx={20} cy={4} rx={300} ry={34} fill="#0a0f1d" opacity={0.6} />
      <Noor pose={pose} bones={manual} time={time} {...face} />
      {showBones && (
        <g className="lab-bones">
          {BONES.map((bone) => {
            const parent = NOOR_SKELETON[bone].parent;
            return parent && <line key={bone} x1={joints[parent].x} y1={joints[parent].y} x2={joints[bone].x} y2={joints[bone].y} />;
          })}
          {BONES.map((bone) => <circle key={bone} cx={joints[bone].x} cy={joints[bone].y} r={6} />)}
        </g>
      )}
      {LIMB_NAMES.map((limb) => (
        <circle
          key={limb} className="lab-handle" data-limb={limb} cx={joints[limb].x} cy={joints[limb].y} r={15}
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={(e) => drag(limb, e)}
        />
      ))}
    </svg>
  );
}

// The face that suits each pose; you can still change it afterwards.
const POSE_FACES: Record<PoseName, Expression> = {
  standing: "happy", sitting: "happy", pointing: "determined", scared: "scared", hugging: "happy",
};
const prefersLessMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function CharactersPage() {
  const [poseName, setPoseName] = useState<PoseName>("standing");
  const [expression, setExpression] = useState<Expression>("happy");
  const [mouth, setMouth] = useState<MouthShape>("closed");
  const [eyes, setEyes] = useState<EyeState>("open");
  const [light, setLight] = useState<OnOff>("on");
  const [idle, setIdle] = useState<OnOff>(prefersLessMotion ? "off" : "on");
  const [showBones, setShowBones] = useState<OnOff>("off");
  const [manual, setManual] = useState<Rotations>({}); // bones set with sliders
  const [dragged, setDragged] = useState<Partial<Record<LimbName, Reach>>>({}); // hands and feet moved by hand

  const base: StagedPose = POSES[poseName];
  const pose: StagedPose = { ...base, reach: { ...base.reach, ...dragged } };
  const still = solvePose(NOOR_SKELETON, pose, manual); // for the slider values

  function reset() {
    setManual({});
    setDragged({});
  }
  function pickPose(name: PoseName) {
    setPoseName(name);
    setExpression(POSE_FACES[name]);
    reset();
  }

  // Dragging a dot gives that limb a new IK target under the pointer.
  function drag(limb: LimbName, x: number, y: number) {
    const bend = pose.reach?.[limb]?.bend ?? (limb.endsWith("L") ? -1 : 1);
    setDragged((d) => ({ ...d, [limb]: { x, y, bend } }));
    // Sliders would win over IK, so clear them for this limb.
    setManual((m) => Object.fromEntries(Object.entries(m).filter(([bone]) => !LIMBS[limb].some((b) => b === bone))));
  }

  return (
    <main className="lab">
      <Stage
        pose={pose} manual={manual} idle={idle === "on"} showBones={showBones === "on"} onDrag={drag}
        face={{ expression, mouth, eyes, boltLit: light === "on" }}
      />

      <div className="lab-controls">
        <h1>Noor</h1>
        <Choice label="Pose" options={POSE_NAMES} value={poseName} onPick={pickPose} />
        <Choice label="Expression" options={EXPRESSIONS} value={expression} onPick={setExpression} />
        <Choice label="Mouth" options={MOUTHS} value={mouth} onPick={setMouth} />
        <Choice label="Eyes" options={EYES} value={eyes} onPick={setEyes} />
        <div className="lab-toggles">
          <Choice label="Play idle" options={ON_OFF} value={idle} onPick={setIdle} />
          <Choice label="BOLT's light" options={ON_OFF} value={light} onPick={setLight} />
          <Choice label="Show bones" options={ON_OFF} value={showBones} onPick={setShowBones} />
        </div>
        <p className="lab-note">Drag the dots on her wrists and ankles: IK bends the elbow or knee.</p>
        <div className="lab-sliders">
          {BONES.map((bone: BoneName) => {
            const value = Math.round(manual[bone] ?? still.rotations[bone] ?? 0);
            return (
              <label key={bone}>
                {bone} {value}°
                <input type="range" min={-180} max={180} value={value} onChange={(e) => setManual({ ...manual, [bone]: Number(e.target.value) })} />
              </label>
            );
          })}
        </div>
        <button className="run-button" onClick={reset}>Reset bones</button>
      </div>
    </main>
  );
}

export default CharactersPage;
