// src/types.ts
// Shared shapes for challenge data and engine results.

// A variable the checker expects to find after the player's code runs.
// `type` is the Python type name, e.g. "str", "int", "bool".
export type ExpectedVar = {
  value: string | number | boolean;
  type: string;
};

// One test case. `values` fills the {placeholders} in the challenge's setup code.
export type ChallengeTest = {
  values?: Record<string, string | number>;
  expectOutput?: string;
  expectVars?: Record<string, ExpectedVar>;
};

// Everything the game needs to show and check one coding challenge.
export type Challenge = {
  id: string;
  title: string;
  goal: string;
  lesson: string;
  starter: string;
  setup?: string;
  setupPreview?: string; // read-only lines shown above the editor, e.g. "time = 2359"
  tests: ChallengeTest[];
  hints: string[];
  mustContain?: string;
  mustContainMessage?: string;
  timeoutMessage?: string;
};

// What the engine reports about one variable after a run.
// Plain values (str, int, float, bool, None) come back as themselves;
// anything else (a list, say) comes back as its Python repr() text.
export type VarInfo =
  | { found: false }
  | { found: true; type: string; value: string | number | boolean | null };

  // --------- Story Scenes ---------

  // Every character who can appear in the panel.
  export type CharacterId = "jules" | "noor" | "mara" | "echo" | "zero" | "warden";

  // How close the "camera" is to the character.
  export type Shot = "medium" | "close" | "extreme";

  // Special effects a panel can play.
  export type PanelEffect = "glitch" | "shake" | "flash";

  // One comic panel. Every field is optional, so a panel can be just a caption,
  // just dialogue, or a mix of things. 
  export type StoryPanel = {
    caption?: string; // yellow narration box, e.g. "Now 11:52 PM."
    speaker?: CharacterId; // who is talking (show their potrait)
    expression?: string; // which potrait to use, e.g. "scared"
    text?: string; // what they say, shown in a speech bubble
    shot?: Shot; // camera framing (defaults to "medium")
    side?: "left" | "right"; // which side the potrait sits on
    image?: string; // a full hero image instead of a potrait
    code?: string; // code or a message shown on a screen 
    sfx?: string; // a cound-effect work, e.g. "KRRRANG"
    effect?: PanelEffect; // a special effect to play
  };

  // One scene: a heading and a list of panels played in order. 
  export type Scene = {
    id: string;
    heading?: string; // e.g. "INT. ARCAND REPAIR SHOP. NIGHT. 2089."
    panels: StoryPanel[];

  };


  // The episode is one list of steps. Each step is either a scene or a challenge. 
  // The "type" field tells them apart. 
  export type EpisodeStep = 
    | ({ type: "scene" } & Scene)
    | ({ type: "challenge" } & Challenge);
