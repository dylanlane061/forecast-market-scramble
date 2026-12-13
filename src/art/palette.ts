/**
 * The NES palette from Sky Sanctuary Guardian's nes-variant (a 12-colour Sweetie-16 subset).
 * Every colour in the game is one of these. Names match the comments in its pixel_sprites.py.
 */
export const PAL = {
  ink: '#1a1c2c', // outlines, deepest night
  navy: '#29366f',
  plum: '#5d275d',
  slate: '#333c57',
  steel: '#566c86',
  blue: '#3b5dc9',
  sky: '#41a6f6',
  white: '#f4f4f4',
  gold: '#ffcd75',
  orange: '#ef7d57', // skin, warm lights
  crimson: '#b13e53',
  green: '#38b764',
} as const;

/** 4x4 Bayer thresholds, 0..1, for ordered dither. */
export const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
