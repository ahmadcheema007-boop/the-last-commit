// src/engine/panelImage.ts
// Turns a panel's `image` field into the address the browser loads.
//   "P05.jpg"                    -> "/assets/panels/P05.jpg"
//   "/assets/heroes/bolt.jpg"    -> used exactly as written
export function panelImagePath(image: string): string {
  return image.startsWith("/") ? image : `/assets/panels/${image}`;
}
