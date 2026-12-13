/** The game is built for a phone held upright. Desktop shows the same tall screen, centred. */
export const W = 270;
export const H = 480;

export const FONT = '"Press Start 2P", monospace';

export const C = {
  bg: '#0b0d1a',
  text: '#fff8e8',
  dim: '#a9a6c2',
  gold: '#ffd35a',
  red: '#ff5a4a',
  blue: '#8fd3ff',
  green: '#8ff0a0',
  pink: '#ff9bd2',
} as const;

/** True when the main pointer is a finger, so hints say "tap" and "swipe" instead of keys. */
export const TOUCH = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;

/** The quarter-inch level. Every number that tunes the demo lives here. */
export const LEVEL1 = {
  name: 'QUARTER INCH',
  /** Seconds until the snow arrives. */
  snowSeconds: 170,
  tempStart: 36,
  tempEnd: 32,
  milkQuota: 10,
  breadQuota: 10,
  /** Mid-shelf forecast update on the bread aisle adds this many loaves. */
  breadBump: 2,
};
