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

const MAX_CAPTION_WORDS = 24; // captions must be under 25 words

const problems = [];
const seenIds = new Set();
const seenPanelIds = new Set();
const missingImages = new Set();

// Records a problem if `value` isn't one of the allowed words.
function checkWord(value, allowed, field, where) {
  if (!allowed.includes(value)) problems.push(`${where}: unknown ${field} "${value}"`);
}

for (const step of data.steps) {
  if (seenIds.has(step.id)) problems.push(`duplicate step id "${step.id}"`);
  seenIds.add(step.id);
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
const order = data.steps.map((s) => (s.type === "scene" ? `${s.id}(${s.panels.length})` : s.id.toUpperCase()));
console.log(order.join(" -> "));
console.log(`Panel images still to add: ${missingImages.size}`);

if (problems.length > 0) {
  console.error(`\n${problems.length} problem(s):\n` + problems.join("\n"));
  process.exitCode = 1; // makes `npm run check:episode` report failure
} else {
  console.log("All rule checks passed.");
}
