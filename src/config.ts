/** The game is built for a phone held upright. Desktop shows the same tall screen, centred. */
export const W = 270;
export const H = 480;

/** Small text: HUD, captions, labels. Crisp at 8, 16 and 24 px. */
export const FONT = '"Press Start 2P", monospace';
/** Big chunky titles and banners, in the friendly mobile-game style. Bold, used large. */
export const TITLE_FONT = '"Pixelify Sans", "Press Start 2P", monospace';

export const C = {
  bg: '#8fd3ff',
  ink: '#2e222f',
  text: '#ffffff',
  dim: '#8fd3ff',
  gold: '#f9c22b',
  red: '#e83b3b',
  blue: '#4d9be6',
  green: '#1ebc73',
  pink: '#f04f78',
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
