// scripts/check-episode.cjs
// Checks an episode JSON file against the story-writing rules.
// Run it with:   npm run check:episode
// Or on another file:   node scripts/check-episode.cjs src/content/episode2.json
//
// This complements App.tsx: App checks the JSON's *shape* at build time and the
// exact words at load time. This script checks the *writing rules* (caption
// length, which expressions each character has) without opening a browser.
//
// The file ends in .cjs because package.json says "type": "module"; .cjs tells
// Node this file uses the older require() style.
const fs = require("fs");

const file = process.argv[2] ?? "src/content/episode1.json";
const data = JSON.parse(fs.readFileSync(file, "utf8"));

// The expressions each drawn character has. ECHO, ZERO and the Warden have no
// portraits, so they aren't listed and any expression is ignored for them.
const EXPRESSIONS = {
  jules: ["neutral", "scared", "determined", "emotional"],
  noor: ["happy", "looped", "waking", "grinning"],
  mara: ["guarded", "urgent", "stern", "impressed", "shocked"],
};

// The same allowed words as the types in src/types.ts.
const ALLOWED = {
  speaker: ["jules", "noor", "mara", "echo", "zero", "warden"],
  shot: ["medium", "close", "extreme"],
  side: ["left", "right"],
  effect: ["glitch", "shake", "flash"],
};

const MAX_CAPTION_WORDS = 24; // captions must be under 25 words

const problems = [];
const seenIds = new Set();

for (const step of data.steps) {
  if (seenIds.has(step.id)) problems.push(`duplicate step id "${step.id}"`);
  seenIds.add(step.id);
  if (step.type !== "scene") continue; // challenges have no panels

  step.panels.forEach((panel, i) => {
    const where = `${step.id} panel ${i + 1}`;

    for (const field of Object.keys(ALLOWED)) {
      if (panel[field] !== undefined && !ALLOWED[field].includes(panel[field])) {
        problems.push(`${where}: unknown ${field} "${panel[field]}"`);
      }
    }

    if (panel.caption) {
      const words = panel.caption.trim().split(/\s+/).length;
      if (words > MAX_CAPTION_WORDS) problems.push(`${where}: caption has ${words} words`);
    }

    const allowedExpressions = EXPRESSIONS[panel.speaker];
    if (allowedExpressions && !allowedExpressions.includes(panel.expression)) {
      problems.push(`${where}: ${panel.speaker} has no expression "${panel.expression}"`);
    }

    if (panel.text && !panel.speaker) problems.push(`${where}: text with no speaker`);
    if (Object.keys(panel).length === 0) problems.push(`${where}: empty panel`);
  });
}

// Print the episode order, e.g. "cold-open(8) -> scene-1(12) -> E1-C1 -> ..."
// (the number is how many panels a scene has; challenges are in capitals).
const order = data.steps.map((s) => (s.type === "scene" ? `${s.id}(${s.panels.length})` : s.id.toUpperCase()));
console.log(order.join(" -> "));

if (problems.length > 0) {
  console.error(`\n${problems.length} problem(s):\n` + problems.join("\n"));
  process.exitCode = 1; // makes `npm run check:episode` report failure
} else {
  console.log("All rule checks passed.");
}
