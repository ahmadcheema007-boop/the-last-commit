// src/engine/panelImage.ts
// Turns a panel's `image` field into the address the browser loads.
//   "P05.jpg"                    -> "/assets/panels/P05.jpg"
//   "/assets/heroes/bolt.jpg"    -> used exactly as written
export function panelImagePath(image: string): string {
  return image.startsWith("/") ? image : `/assets/panels/${image}`;
}

// Starts downloading an image before it's needed, so it appears at once when
// its panel slides in. The browser keeps it in its cache. Each address is only
// asked for once, however often this is called.
const requested = new Set<string>();
export function preloadImage(path: string): void {
  if (requested.has(path)) return;
  requested.add(path);
  new Image().src = path;
}
