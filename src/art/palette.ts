/**
 * The bright mobile-game palette: a subset of Resurrect 64 by Kerrie Lake
 * (https://lospec.com/palette-list/resurrect-64). Every colour in the game is one of these.
 * Outlines are a warm plum-black, not pure black, so the art reads soft and toy-like.
 * Most colours come in a light / base / dark trio for two-to-three-tone shading.
 */
export const PAL = {
  ink: '#2e222f', // outlines and the darkest text
  shadow: '#3e3546',
  slate: '#625565',
  plum: '#6b3e75',
  violet: '#905ea9',
  lilac: '#a884f3',
  steel: '#9babb2',
  mist: '#c7dcd0',
  white: '#ffffff',
  navy: '#323353',
  deep: '#484a77',
  blue: '#4d65b4',
  sky: '#4d9be6',
  ice: '#8fd3ff',
  teal: '#0b8a8f',
  aqua: '#0eaf9b',
  mint: '#30e1b9',
  foam: '#8ff8e2',
  pine: '#239063',
  green: '#1ebc73',
  lime: '#91db69',
  lemon: '#fbff86',
  gold: '#f9c22b',
  butter: '#fbb954',
  amber: '#f79617',
  orange: '#fb6b1d',
  rust: '#cd683d',
  brown: '#9e4539',
  red: '#e83b3b',
  crimson: '#ae2334',
  pink: '#f04f78',
  rose: '#ed8099',
  skin: '#fca790',
  tan: '#e6904e',
  peach: '#fdcbb0',
  // Four warm greys, also from Resurrect 64, so the painted concept art (asphalt, store
  // walls, shadows) keeps its colour when it is snapped to this palette.
  mauve: '#694f62',
  heather: '#7f708a',
  dusk: '#966c6c',
  taupe: '#ab947a',
} as const;

/** Phaser wants numbers for shapes. */
export const hex = (col: string): number => parseInt(col.slice(1), 16);

/** 4x4 Bayer thresholds, 0..1, for ordered dither. */
export const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
