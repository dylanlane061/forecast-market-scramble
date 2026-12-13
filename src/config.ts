/** The game is built for a phone held upright. Desktop shows the same tall screen, centred. */
export const W = 270;
export const H = 480;

export const FONT = '"Press Start 2P", monospace';

export const C = {
  bg: '#1a1c2c',
  text: '#f4f4f4',
  dim: '#41a6f6',
  gold: '#ffcd75',
  red: '#ef7d57',
  blue: '#41a6f6',
  green: '#38b764',
  pink: '#ffcd75',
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
