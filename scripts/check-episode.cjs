// scripts/check-episode.cjs
// Checks an episode JSON file against the story-writing rules.
// Run it with:   npm run check:episode
// Or on another file:   node scripts/check-episode.cjs src/content/episode2.json
//
// This complements App.tsx: App checks the JSON's *shape* at build time and the
// exact words at load time. This script checks the *writing rules* (caption
// length, unique panel ids, required fields) without opening a browser, and counts
// the panel images still missing (that's a note, not a failure).
//
// The file ends in .cjs because package.json says "type": "module"; .cjs tells
// Node this file uses the older require() style.
const fs = require("fs");
const path = require("path");

const file = process.argv[2] ?? "src/content/episode1.json";
const data = JSON.parse(fs.readFileSync(file, "utf8"));

// The same allowed words as the types in src/types.ts.
const POSITIONS = [
  "top-left", "top-center", "top-right",
  "middle-left", "middle-right",
  "bottom-left", "bottom-center", "bottom-right",
];
const CAPTION_STYLES = ["code"];
const TAILS = ["down-left", "down", "down-right"];
const SPEAKERS = ["jules", "noor", "mara", "echo", "zero", "warden"];
const EFFECTS = ["glitch", "shake", "flash"];
const AMBIENTS = ["snow", "lamp-flicker", "alarm", "blackout", "scanner", "aurora", "dust"];
// The same sound names as src/engine/sounds.ts: one-shots, then loops.
const ONE_SHOT_SOUNDS = [
  "keys", "tick", "chime", "glitch", "krrrang", "skrrzzzt", "compile", "critical",
  "break", "spark-lost", "bolt-beep", "bolt-blink", "scanner", "ice-crack",
  "access-granted", "echo", "blackout", "storm",
];
const LOOP_SOUNDS = ["hum", "wind"];
const SOUND_CUES = [...ONE_SHOT_SOUNDS, ...LOOP_SOUNDS, ...LOOP_SOUNDS.map((loop) => `stop-${loop}`)];
// The same track names as src/engine/music.ts, plus "none" for silence.
const MUSIC = ["shop", "loop", "boss", "midnight", "none"];

const MAX_CAPTION_WORDS = 24; // captions must be under 25 words

const problems = [];
const seenIds = new Set();
const seenPanelIds = new Set();
const missingImages = new Set();
// The loops running at this point of the episode. Loops carry on across scenes,
// so starting one that's already on, or stopping one that's off, is a mistake.
const loopsOn = new Set();
// The music playing at this point ("none" at the start). It also carries on
// across scenes, so switching to the track that's already playing is a mistake.
let musicOn = "none";

// A boss fight: its portrait must exist, and every phase must be a complete
// challenge with a unique id.
function checkBoss(boss) {
  const where = `boss ${boss.id}`;
  if (!boss.name) problems.push(`${where}: no name`);
  if (!boss.introSfx) problems.push(`${where}: no introSfx`);
  if (!boss.portrait || !fs.existsSync(path.join("public", boss.portrait))) {
    problems.push(`${where}: portrait file not found: public${boss.portrait}`);
  }
  if (!Array.isArray(boss.encouragement) || boss.encouragement.length === 0) {
    problems.push(`${where}: needs at least one encouragement line`);
  }
  if (!Array.isArray(boss.phases) || boss.phases.length === 0) {
    problems.push(`${where}: has no phases`);
    return;
  }
  for (const phase of boss.phases) {
    const at = `${where} phase ${phase.id}`;
    if (seenIds.has(phase.id)) problems.push(`${at}: duplicate id "${phase.id}"`);
    seenIds.add(phase.id);
    for (const field of ["title", "attack", "goal", "lesson", "starter"]) {
      if (!phase[field]) problems.push(`${at}: no ${field}`);
    }
    if (!Array.isArray(phase.tests) || phase.tests.length === 0) problems.push(`${at}: no tests`);
    if (!Array.isArray(phase.hints) || phase.hints.length !== 3) problems.push(`${at}: needs 3 hints`);
  }
}

// Records a problem if `value` isn't one of the allowed words.
function checkWord(value, allowed, field, where) {
  if (!allowed.includes(value)) problems.push(`${where}: unknown ${field} "${value}"`);
}

for (const step of data.steps) {
  if (seenIds.has(step.id)) problems.push(`duplicate step id "${step.id}"`);
  seenIds.add(step.id);
  if (step.type === "boss") {
    checkBoss(step);
    continue;
  }
  if (step.type !== "scene") continue; // challenges have no panels

  step.panels.forEach((panel, i) => {
    const where = `${step.id} panel ${panel.id ?? i + 1}`;

    if (!panel.id) problems.push(`${where}: no id`);
    else if (seenPanelIds.has(panel.id)) problems.push(`${where}: duplicate panel id`);
    seenPanelIds.add(panel.id);

    // The background: an image with a description, or a card. Never both.
    if (Boolean(panel.image) === Boolean(panel.card)) {
      problems.push(`${where}: needs either an image or a card (not both)`);
    }
    if (panel.card && !panel.card.title) problems.push(`${where}: card has no title`);
    if (panel.image) {
      if (!panel.description) problems.push(`${where}: image has no description`);
      // Same rule as src/engine/panelImage.ts: a leading "/" means a full path.
      const url = panel.image.startsWith("/") ? panel.image : `/assets/panels/${panel.image}`;
      if (!fs.existsSync(path.join("public", url))) missingImages.add(url);
    }
    if (panel.effect !== undefined) checkWord(panel.effect, EFFECTS, "effect", where);

    // Ambient effects: an optional list of known names, each used once.
    if (panel.ambient !== undefined) {
      if (!Array.isArray(panel.ambient)) {
        problems.push(`${where}: ambient must be a list, e.g. ["snow"]`);
      } else {
        for (const ambient of panel.ambient) checkWord(ambient, AMBIENTS, "ambient effect", where);
        if (new Set(panel.ambient).size !== panel.ambient.length) problems.push(`${where}: an ambient effect is listed twice`);
      }
    }

    // Music: an optional track name that changes what's playing.
    if (panel.music !== undefined) {
      checkWord(panel.music, MUSIC, "music", where);
      if (panel.music === musicOn) problems.push(`${where}: music "${panel.music}" is already playing`);
      musicOn = panel.music;
    }

    // Sounds: an optional list of known names. Loops must be started before
    // they're stopped.
    if (panel.sound !== undefined) {
      if (!Array.isArray(panel.sound)) {
        problems.push(`${where}: sound must be a list, e.g. ["krrrang"]`);
      } else {
        for (const cue of panel.sound) {
          checkWord(cue, SOUND_CUES, "sound", where);
          if (LOOP_SOUNDS.includes(cue)) {
            if (loopsOn.has(cue)) problems.push(`${where}: "${cue}" is already running`);
            loopsOn.add(cue);
          } else if (typeof cue === "string" && cue.startsWith("stop-") && SOUND_CUES.includes(cue)) {
            const loop = cue.slice("stop-".length);
            if (!loopsOn.has(loop)) problems.push(`${where}: "${cue}", but "${loop}" isn't running`);
            loopsOn.delete(loop);
          }
        }
      }
    }

    // The words on top. All three lists must be there, even if empty.
    for (const field of ["captions", "bubbles", "sfx"]) {
      if (!Array.isArray(panel[field])) {
        problems.push(`${where}: ${field} must be a list (use [] for none)`);
        continue;
      }
      for (const item of panel[field]) {
        if (!item.text) problems.push(`${where}: empty text in ${field}`);
        checkWord(item.position, POSITIONS, "position", where);
        if (field === "bubbles") {
          checkWord(item.speaker, SPEAKERS, "speaker", where);
          checkWord(item.tail, TAILS, "tail", where);
          const alt = item.ifEchoAnswers;
          if (alt !== undefined && !(Number.isInteger(alt.atLeast) && alt.atLeast > 0 && alt.text)) {
            problems.push(`${where}: ifEchoAnswers needs a whole number atLeast (1 or more) and a text`);
          }
        }
        if (field === "captions") {
          if (item.style !== undefined) checkWord(item.style, CAPTION_STYLES, "caption style", where);
          const words = String(item.text).trim().split(/\s+/).length;
          if (words > MAX_CAPTION_WORDS) problems.push(`${where}: caption has ${words} words`);
        }
      }
    }
  });
}

// Print the episode order, e.g. "cold-open(8) -> scene-1(12) -> E1-C1 -> ..."
// (the number is how many panels a scene has; challenges are in capitals).
// ECHO must wake up in exactly one scene, before the challenges that use it.
const echoScenes = data.steps.filter((s) => s.unlocksEcho);
if (echoScenes.length !== 1) problems.push(`${echoScenes.length} scenes have unlocksEcho (expected 1)`);
for (const step of data.steps) {
  if (step.unlocksEcho !== undefined && step.type !== "scene") problems.push(`${step.id}: only a scene can unlock ECHO`);
  for (const challenge of step.type === "boss" ? step.phases : [step]) {
    if (challenge.hints && challenge.hints.length !== 3) problems.push(`${challenge.id}: needs 3 hints (nudge, concept, answer)`);
  }
}

// The recap screen after the end card: a title, the abilities, the next episode.
const recap = data.recap;
if (!recap) {
  problems.push("no recap (the \"What you learned\" screen)");
} else {
  if (!recap.title) problems.push("recap: no title");
  if (!recap.nextEpisode) problems.push("recap: no nextEpisode");
  if (!Array.isArray(recap.abilities) || recap.abilities.length === 0) problems.push("recap: no abilities");
  const names = new Set();
  for (const ability of recap.abilities ?? []) {
    if (!ability.name || !ability.text) problems.push(`recap ability "${ability.name ?? "?"}": needs a name and a text`);
    if (names.has(ability.name)) problems.push(`recap: duplicate ability "${ability.name}"`);
    names.add(ability.name);
  }
}

const order = data.steps.map((s) => {
  if (s.type === "scene") return `${s.id}(${s.panels.length})`;
  if (s.type === "boss") return `BOSS ${s.id}(${s.phases.length} phases)`;
  return s.id.toUpperCase();
});
console.log(order.join(" -> "));
console.log(`Panel images still to add: ${missingImages.size}`);
if (loopsOn.size > 0) console.log(`Loops still running at the end: ${[...loopsOn].join(", ")}`);

if (problems.length > 0) {
  console.error(`\n${problems.length} problem(s):\n` + problems.join("\n"));
  process.exitCode = 1; // makes `npm run check:episode` report failure
} else {
  console.log("All rule checks passed.");
}
