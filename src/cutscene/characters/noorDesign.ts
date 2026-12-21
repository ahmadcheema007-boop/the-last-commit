// src/cutscene/characters/noorDesign.ts
// Noor's measurements and colours.
import { makeSkeleton } from "../rig/skeleton";

export const SIZE = {
  hipHeight: 360, waist: 20, belly: 56, ribs: 122, neck: 29,
  shoulderHalf: 78, hipHalf: 38, upperArm: 130, forearm: 118, thigh: 164, shin: 159,
};
export const NOOR_SKELETON = makeSkeleton(SIZE);

// Each material has a lit colour and a cooler shadow colour.
export const SKIN = "#c98556";
export const SKIN_SHADE = "#83504f";
export const SKIN_LIGHT = "#e6a870";
export const SWEATER = "#f6b92c";
export const SWEATER_SHADE = "#a26a48";
export const CUFF = "#d8921d";
export const TROUSERS = "#40508c";
export const TROUSERS_SHADE = "#252a55";
export const SOCKS = "#d9603b";
export const SOCKS_SHADE = "#7d3345";
export const STAR = "#ffd65c";
