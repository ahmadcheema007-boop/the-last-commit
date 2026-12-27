// src/types.ts
// Shared shapes for challenge data and engine results.
import type { MusicName } from "./engine/music";
import type { SoundCue } from "./engine/sounds";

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
  echoGlance?: string; // shown whenever the player opens ECHO, e.g. "Mara glances at the tablet."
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

  // Special effects a panel can play.
  export type PanelEffect = "glitch" | "shake" | "flash";

  // Moving light and weather drawn softly over the art, for as long as the
  // panel is on screen (see "Ambient effects" in comic.css).
  export type PanelAmbient =
    | "snow" // snow blowing past, strongest on the right (the shop's window and door)
    | "lamp-flicker" // the shop's warm desk lamps, flickering
    | "alarm" // a red emergency beacon sweeping round
    | "blackout" // the lights failing, then darkness
    | "scanner" // Mara's amber scanner glow sweeping across
    | "aurora" // northern lights shimmering across the sky
    | "dust"; // dust drifting in a beam of light

  // Where words sit on the art. There is no "middle-center" on purpose:
  // that would cover the most important part of the picture.
  export type Position =
    | "top-left" | "top-center" | "top-right"
    | "middle-left" | "middle-right"
    | "bottom-left" | "bottom-center" | "bottom-right";

  // Which way a bubble's tail points (towards the speaker in the art).
  export type Tail = "down-left" | "down" | "down-right";

  // "code" = green text on black, for code or a message on a screen.
  export type CaptionStyle = "code";

  // The words that can be placed on a panel.
  export type PanelCaption = {
    text: string;
    position: Position;
    style?: CaptionStyle; // leave out for a normal yellow caption
  };
  export type PanelBubble = {
    speaker: CharacterId;
    text: string;
    position: Position;
    tail: Tail;
    // Different words if the player opened ECHO's Answer at least `atLeast` times.
    ifEchoAnswers?: { atLeast: number; text: string };
  };
  export type PanelSfx = { text: string; position: Position };

  // A text card: big words instead of an illustration.
  export type PanelCard = { title: string; subtitle?: string };

  // One comic panel: a 16:9 illustration (or a text card) with words on top.
  // Every panel has either `image` or `card`, never both.
  export type StoryPanel = {
    id: string; // shot number, e.g. "P05"
    image?: string; // "P05.jpg" (in public/assets/panels) or a path like "/assets/heroes/bolt.jpg"
    description?: string; // one line about the shot, needed with `image`: it's the
                          // image's alt text, and shown while the image is missing
    card?: PanelCard; // a title card instead of an image
    captions: PanelCaption[]; // use [] for none
    bubbles: PanelBubble[];
    sfx: PanelSfx[];
    effect?: PanelEffect; // a special effect to play
    // Sounds, when the panel appears: one-shots (e.g. "krrrang") play in list
    // order, 0.4s apart; "hum" or "wind" starts that loop and "stop-hum" or
    // "stop-wind" stops it. Loops keep going, across scenes too, until stopped.
    sound?: SoundCue[];
    // Switch the music when the panel appears ("none" = silence). It keeps
    // playing, across scenes and challenges, until another panel changes it.
    music?: MusicName | "none";
    ambient?: PanelAmbient[]; // moving effects over the art, e.g. ["snow", "lamp-flicker"]
  };

  // One scene: a heading and a list of panels played in order. 
  export type Scene = {
    id: string;
    heading?: string; // e.g. "INT. ARCAND REPAIR SHOP. NIGHT. 2089."
    unlocksEcho?: boolean; // true: ECHO helps in every challenge after this scene
    panels: StoryPanel[];

  };


  // --------- Boss fight ---------

  // One phase of a boss fight. It's a normal challenge (checked by the same
  // checker), plus two story lines.
  export type BossPhase = Challenge & {
    attack: string; // what the boss does at the start, e.g. "The Warden raises an arm..."
    afterLine?: string; // what Mara says once this phase is beaten
  };

  // A boss fight: one health segment per phase.
  export type Boss = {
    id: string;
    name: string; // shown above the health bar, e.g. "THE LOOP WARDEN"
    introSfx: string; // the sound effect on the title card before the fight, e.g. "SKRRZZZT"
    portrait: string; // e.g. "/assets/characters/warden-neutral.jpg"
    phases: BossPhase[];
    encouragement: string[]; // Mara's lines when all Sparks are lost (used in turn)
  };

  // One ability on the recap screen at the end of the episode.
  export type RecapAbility = {
    name: string; // e.g. "while loops"
    text: string; // one or two short sentences
  };

  // The "What you learned" screen after the episode's end card.
  export type Recap = {
    title: string; // e.g. "Abilities unlocked"
    abilities: RecapAbility[];
    nextEpisode: string; // shown as "coming soon", e.g. "Episode 2: The Memory Vault"
  };

  // The episode is one list of steps. Each step is a scene, a challenge or a boss fight. 
  // The "type" field tells them apart. 
  export type EpisodeStep = 
    | ({ type: "scene" } & Scene)
    | ({ type: "challenge" } & Challenge)
    | ({ type: "boss" } & Boss);
