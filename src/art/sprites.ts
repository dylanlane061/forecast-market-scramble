import Phaser from 'phaser';

import { BAYER4, PAL } from './palette';

/**
 * All the art, drawn in code as small pixel sprites and shown at 2x.
 * NES treatment, as in the Sky Sanctuary Guardian nes-variant: every colour comes from the
 * 12-colour palette in palette.ts, and every sprite gets a 1-pixel ink outline round its
 * opaque pixels when it is baked (so a 14x18 sprite becomes 16x20). Tiles and backdrops
 * listed in NO_OUTLINE stay as drawn.
 */

type Ctx = CanvasRenderingContext2D;

const NO_OUTLINE = new Set(['floor', 'shelf', 'shelf-top', 'tv', 'store', 'px', 'flake', 'bigflake', 'nightsky', 'nightsky-tall']);

function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d', { willReadFrequently: true })!;
  c.imageSmoothingEnabled = false;
  return [cv, c];
}

/** A 1-pixel ink outline round every opaque pixel, on a canvas 2 pixels bigger each way. */
function outlined(src: HTMLCanvasElement): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const [cv, c] = canvas(w + 2, h + 2);
  const a = src.getContext('2d')!.getImageData(0, 0, w, h).data;
  const on = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 110;
  c.fillStyle = PAL.ink;
  for (let y = -1; y <= h; y++) {
    for (let x = -1; x <= w; x++) {
      if (!on(x, y) && (on(x + 1, y) || on(x - 1, y) || on(x, y + 1) || on(x, y - 1))) c.fillRect(x + 1, y + 1, 1, 1);
    }
  }
  c.drawImage(src, 1, 1);
  return cv;
}

function bake(scene: Phaser.Scene, key: string, w: number, h: number, draw: (c: Ctx) => void): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const [cv, c] = canvas(w, h);
  draw(c);
  scene.textures.addCanvas(key, NO_OUTLINE.has(key) ? cv : outlined(cv));
}

/** The night sky from the nes-variant: ink at the top, navy, then plum at the horizon, Bayer-dithered between bands. */
function nightSky(c: Ctx, w: number, h: number): void {
  const ramp = [PAL.ink, PAL.ink, PAL.navy, PAL.navy, PAL.plum];
  for (let y = 0; y < h; y++) {
    const k = Math.min(0.999, y / h) * (ramp.length - 1);
    const i = Math.floor(k);
    for (let x = 0; x < w; x++) {
      const t = BAYER4[((y & 3) << 2) | (x & 3)];
      c.fillStyle = k - i > t ? ramp[i + 1] : ramp[i];
      c.fillRect(x, y, 1, 1);
    }
  }
  // A few stars, white and gold, on whole pixels.
  let n = 7;
  const rnd = (): number => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let s = 0; s < 60; s++) {
    const x = Math.floor(rnd() * w);
    const y = Math.floor(rnd() * h * 0.7);
    c.fillStyle = rnd() < 0.2 ? PAL.gold : PAL.white;
    c.fillRect(x, y, 1, 1);
  }
}

function r(c: Ctx, x: number, y: number, w: number, h: number, col: string): void {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}

const INK = PAL.ink;

/* ---------- Items ---------- */

function milk(c: Ctx): void {
  // 14 x 18 gallon jug
  r(c, 4, 0, 6, 3, '#3b5dc9'); // cap
  r(c, 3, 3, 8, 2, INK);
  r(c, 4, 3, 6, 2, '#f4f4f4');
  r(c, 1, 5, 12, 13, INK);
  r(c, 2, 5, 10, 12, '#f4f4f4');
  r(c, 9, 6, 3, 4, INK); // handle hole
  r(c, 10, 7, 1, 2, '#f4f4f4');
  r(c, 2, 9, 10, 5, '#3b5dc9'); // label
  r(c, 3, 10, 3, 1, '#f4f4f4');
  r(c, 3, 12, 6, 1, '#41a6f6');
  r(c, 2, 16, 10, 1, '#566c86');
}

function bread(c: Ctx): void {
  // 18 x 14 bagged loaf
  r(c, 1, 3, 16, 11, INK);
  r(c, 2, 2, 14, 11, INK);
  r(c, 2, 3, 14, 10, '#ffcd75');
  r(c, 3, 2, 12, 2, '#ef7d57');
  r(c, 2, 6, 14, 4, '#f4f4f4'); // bag label
  r(c, 4, 7, 2, 2, '#ef7d57');
  r(c, 7, 7, 2, 2, '#ffcd75');
  r(c, 10, 7, 2, 2, '#3b5dc9');
  r(c, 15, 0, 3, 4, '#ffcd75'); // twist tie
}

/* ---------- People, from behind and the side (shelf view) ---------- */

function playerBack(c: Ctx): void {
  // 24 x 30: you, from behind. Red flannel, camo cap on backwards, hair poking out.
  r(c, 7, 0, 10, 3, '#38b764');
  r(c, 6, 2, 12, 3, '#38b764');
  r(c, 9, 1, 2, 1, '#566c86');
  r(c, 5, 5, 14, 8, '#5d275d'); // hair
  r(c, 4, 7, 2, 4, '#ef7d57'); // ears
  r(c, 18, 7, 2, 4, '#ef7d57');
  r(c, 8, 13, 8, 2, '#ef7d57'); // neck
  r(c, 2, 15, 20, 15, '#b13e53'); // flannel
  for (let x = 2; x < 22; x += 4) r(c, x, 15, 1, 15, '#b13e53');
  for (let y = 18; y < 30; y += 4) r(c, 2, y, 20, 1, '#b13e53');
  r(c, 0, 16, 3, 10, '#b13e53'); // arms
  r(c, 21, 16, 3, 10, '#b13e53');
  r(c, 0, 26, 3, 3, '#ef7d57');
  r(c, 21, 26, 3, 3, '#ef7d57');
}

function churchLady(c: Ctx): void {
  // 28 x 40: enormous hat, pearls, purple suit, pointed finger of judgment.
  r(c, 0, 6, 28, 3, '#5d275d'); // brim
  r(c, 6, 0, 16, 7, '#5d275d');
  r(c, 8, 1, 3, 3, '#ffcd75'); // hat flower
  r(c, 17, 2, 3, 3, '#ffcd75');
  r(c, 8, 9, 12, 10, '#b13e53'); // face
  r(c, 6, 9, 3, 8, '#f4f4f4'); // curls
  r(c, 19, 9, 3, 8, '#f4f4f4');
  r(c, 10, 12, 2, 2, INK);
  r(c, 16, 12, 2, 2, INK);
  r(c, 11, 16, 6, 1, '#b13e53'); // pursed lips
  r(c, 9, 19, 10, 2, '#f4f4f4'); // pearls
  for (let x = 9; x < 19; x += 2) r(c, x, 20, 1, 1, '#566c86');
  r(c, 4, 21, 20, 19, '#5d275d'); // suit
  r(c, 13, 21, 2, 19, '#5d275d');
  r(c, 0, 23, 5, 10, '#5d275d');
  r(c, 23, 23, 5, 10, '#5d275d');
}

function cartRammer(c: Ctx): void {
  // 28 x 40: trucker cap, wraparound shades, mustache, sleeveless camo.
  r(c, 5, 0, 18, 6, '#ef7d57');
  r(c, 5, 0, 18, 2, '#f4f4f4');
  r(c, 3, 5, 22, 2, '#ef7d57'); // bill
  r(c, 6, 7, 16, 12, '#ef7d57'); // face
  r(c, 6, 9, 16, 3, INK); // shades
  r(c, 8, 10, 4, 1, '#41a6f6');
  r(c, 16, 10, 4, 1, '#41a6f6');
  r(c, 8, 14, 12, 3, '#5d275d'); // mustache
  r(c, 10, 17, 8, 1, '#b13e53');
  r(c, 3, 19, 22, 21, '#333c57'); // camo vest
  r(c, 6, 23, 5, 4, '#333c57');
  r(c, 15, 28, 6, 5, '#566c86');
  r(c, 8, 33, 5, 4, '#333c57');
  r(c, 0, 19, 4, 14, '#ef7d57'); // big arms
  r(c, 24, 19, 4, 14, '#ef7d57');
}

function hand(c: Ctx, sleeve: string, cuff: string, skin: string): void {
  // 40 x 10, reaching right. Sleeve runs off the left edge.
  r(c, 0, 1, 26, 8, sleeve);
  r(c, 24, 0, 3, 10, cuff);
  r(c, 27, 2, 9, 6, skin);
  r(c, 34, 1, 5, 2, skin); // fingers
  r(c, 35, 4, 5, 2, skin);
  r(c, 34, 7, 4, 2, skin);
  r(c, 29, 0, 3, 2, skin); // thumb
}

/* ---------- Shelf view set ---------- */

function shelf(c: Ctx, w: number, h: number): void {
  r(c, 0, 0, w, h, '#333c57');
  // back panel pegboard
  r(c, 4, 4, w - 8, h - 8, '#333c57');
  for (let y = 8; y < h - 8; y += 6) for (let x = 8; x < w - 8; x += 6) r(c, x, y, 1, 1, '#333c57');
  // three shelf boards
  for (const y of [56, 92, 128]) {
    r(c, 2, y, w - 4, 4, '#566c86');
    r(c, 2, y + 4, w - 4, 2, '#566c86');
    r(c, 10, y + 6, 18, 4, '#ffcd75'); // price tag
    r(c, w - 30, y + 6, 18, 4, '#ef7d57');
  }
  // sign on top
  r(c, 0, 0, w, 16, '#1a1c2c');
}

function cartFront(c: Ctx): void {
  // 34 x 26: the cart, seen from behind, beside you.
  r(c, 0, 2, 34, 2, '#566c86');
  for (let x = 1; x < 34; x += 4) r(c, x, 4, 1, 14, '#566c86');
  for (let y = 6; y < 18; y += 4) r(c, 1, y, 32, 1, '#566c86');
  r(c, 0, 4, 2, 14, '#566c86');
  r(c, 32, 4, 2, 14, '#566c86');
  r(c, 0, 18, 34, 2, '#566c86');
  r(c, 2, 20, 2, 4, '#566c86');
  r(c, 30, 20, 2, 4, '#566c86');
  r(c, 1, 23, 5, 3, INK);
  r(c, 28, 23, 5, 3, INK);
}

function warn(c: Ctx): void {
  // 16 x 16 warning sign
  c.fillStyle = INK;
  c.beginPath();
  c.moveTo(8, 0);
  c.lineTo(16, 15);
  c.lineTo(0, 15);
  c.closePath();
  c.fill();
  c.fillStyle = '#ffcd75';
  c.beginPath();
  c.moveTo(8, 2);
  c.lineTo(14, 14);
  c.lineTo(2, 14);
  c.closePath();
  c.fill();
  r(c, 7, 5, 2, 5, INK);
  r(c, 7, 11, 2, 2, INK);
}

/* ---------- Top-down aisle ---------- */

function cartTop(c: Ctx, shirt: string, hair: string, faceDown: boolean): void {
  // 16 x 26. faceDown: shopper behind the cart at the top (coming toward you).
  const cy = faceDown ? 10 : 0;
  r(c, 1, cy, 14, 16, '#566c86');
  r(c, 2, cy + 1, 12, 14, '#566c86');
  for (let x = 4; x < 14; x += 3) r(c, x, cy + 1, 1, 14, '#566c86');
  for (let y = cy + 4; y < cy + 15; y += 3) r(c, 2, y, 12, 1, '#566c86');
  const py = faceDown ? 0 : 16;
  r(c, 2, py + 3, 12, 7, shirt); // shoulders
  r(c, 4, py + 1, 8, 7, hair); // head from above
  r(c, 3, faceDown ? py + 8 : py + 1, 10, 2, '#566c86'); // handle
}

function grandma(c: Ctx): void {
  // 18 x 28 mobility scooter, flag on a pole, basket of coupons.
  r(c, 8, 0, 1, 8, '#566c86');
  r(c, 9, 0, 6, 4, '#ef7d57');
  r(c, 2, 6, 14, 6, '#566c86'); // basket
  r(c, 3, 7, 3, 2, '#38b764');
  r(c, 7, 8, 4, 2, '#ffcd75');
  r(c, 1, 12, 16, 16, '#b13e53'); // scooter
  r(c, 0, 14, 2, 5, INK);
  r(c, 16, 14, 2, 5, INK);
  r(c, 0, 22, 2, 5, INK);
  r(c, 16, 22, 2, 5, INK);
  r(c, 4, 15, 10, 8, '#566c86'); // cardigan
  r(c, 5, 17, 8, 6, '#f4f4f4'); // white hair bun from above
  r(c, 7, 18, 4, 4, '#f4f4f4');
}

function puddle(c: Ctx): void {
  // 24 x 14 spilled milk, in whole pixels: a white blob, a shine, a little steel shadow.
  const rows: [number, number][] = [[7, 10], [4, 16], [2, 20], [1, 22], [1, 22], [1, 22], [2, 20], [3, 18], [5, 14], [8, 8]];
  rows.forEach(([x, w], y) => r(c, x, y + 2, w, 1, PAL.white));
  r(c, 3, 9, 18, 1, PAL.steel);
  r(c, 6, 10, 12, 1, PAL.steel);
  r(c, 6, 5, 5, 1, PAL.sky); // shine
  r(c, 15, 2, 7, 4, PAL.blue); // the jug that caused it
  r(c, 17, 1, 3, 1, PAL.blue);
}

function coupon(c: Ctx): void {
  r(c, 0, 0, 16, 10, INK);
  r(c, 1, 1, 14, 8, '#38b764');
  for (let x = 1; x < 15; x += 2) r(c, x, 1, 1, 1, INK);
  r(c, 3, 3, 10, 1, '#38b764');
  r(c, 3, 5, 6, 1, '#38b764');
}

function snackCakes(c: Ctx): void {
  r(c, 0, 0, 16, 12, INK);
  r(c, 1, 1, 14, 10, '#41a6f6');
  r(c, 3, 3, 4, 4, '#f4f4f4'); // the face on the box. Not anyone in particular.
  r(c, 4, 4, 1, 1, INK);
  r(c, 9, 3, 5, 2, '#f4f4f4');
  r(c, 9, 6, 5, 2, '#ffcd75');
}

function floorTile(c: Ctx): void {
  // Store tile, shown at 2x: white squares and steel-dithered squares, NES style.
  r(c, 0, 0, 32, 32, PAL.white);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if ((x < 16) === (y < 16) && (x + y) % 2 === 0) r(c, x, y, 1, 1, PAL.steel);
  r(c, 3, 21, 2, 1, PAL.steel); // scuffs
  r(c, 22, 6, 3, 1, PAL.steel);
}

function shelfTop(c: Ctx): void {
  // 34 x 64 strip of shelving seen from above, packed with stuff.
  r(c, 0, 0, 34, 64, '#333c57');
  r(c, 2, 0, 30, 64, '#566c86');
  const cols = ['#ef7d57', '#ffcd75', '#3b5dc9', '#38b764', '#ffcd75', '#f4f4f4', '#ffcd75'];
  let i = 0;
  for (let y = 2; y < 62; y += 6) {
    for (let x = 4; x < 30; x += 7) {
      r(c, x, y, 5, 4, cols[(i * 5 + y) % cols.length]);
      i++;
    }
  }
}

/* ---------- Intro set ---------- */

function weatherman(c: Ctx): void {
  // 40 x 44 bust: blow-dried hair, sweat, loosened tie, haunted eyes.
  r(c, 8, 0, 24, 6, '#1a1c2c');
  r(c, 6, 3, 28, 6, '#1a1c2c');
  r(c, 9, 6, 22, 18, '#ef7d57');
  r(c, 7, 11, 3, 6, '#ef7d57');
  r(c, 30, 11, 3, 6, '#ef7d57');
  r(c, 12, 11, 5, 4, '#f4f4f4');
  r(c, 23, 11, 5, 4, '#f4f4f4');
  r(c, 14, 12, 2, 2, INK);
  r(c, 25, 12, 2, 2, INK);
  r(c, 11, 9, 7, 1, '#1a1c2c'); // worried brows
  r(c, 22, 9, 7, 1, '#1a1c2c');
  r(c, 15, 19, 10, 3, INK); // open mouth
  r(c, 16, 20, 8, 1, '#ef7d57');
  r(c, 31, 7, 2, 3, '#41a6f6'); // sweat
  r(c, 5, 14, 2, 3, '#41a6f6');
  r(c, 0, 26, 40, 18, '#29366f'); // suit
  r(c, 14, 24, 12, 8, '#f4f4f4'); // collar
  r(c, 18, 26, 5, 18, '#ef7d57'); // tie, askew
  r(c, 20, 24, 4, 3, '#b13e53');
}

function tvFrame(c: Ctx, w: number, h: number): void {
  r(c, 0, 0, w, h, '#1a1c2c');
  r(c, 4, 4, w - 8, h - 8, '#333c57');
  r(c, 8, 8, w - 16, h - 24, INK);
  r(c, w - 22, h - 13, 6, 6, '#566c86');
  r(c, w - 34, h - 13, 6, 6, '#566c86');
}

function car(c: Ctx, body: string): void {
  // 40 x 18, side view, facing right.
  r(c, 10, 0, 18, 7, body);
  r(c, 12, 1, 6, 5, '#41a6f6');
  r(c, 20, 1, 6, 5, '#41a6f6');
  r(c, 0, 6, 40, 7, body);
  r(c, 37, 7, 3, 2, '#ffcd75'); // headlight
  r(c, 0, 7, 2, 2, '#ef7d57');
  r(c, 4, 12, 9, 6, INK);
  r(c, 27, 12, 9, 6, INK);
  r(c, 6, 14, 5, 2, '#566c86');
  r(c, 29, 14, 5, 2, '#566c86');
}

function runner(c: Ctx, frame: number, shirt: string): void {
  // 10 x 16 tiny panicking person, two frames.
  r(c, 3, 0, 4, 4, '#ef7d57');
  r(c, 2, 4, 6, 6, shirt);
  r(c, frame ? 0 : 8, 3, 2, 3, '#ef7d57'); // flailing arms
  r(c, frame ? 8 : 0, 6, 2, 3, '#ef7d57');
  r(c, 2, 10, 6, 2, '#29366f');
  if (frame) {
    r(c, 1, 12, 2, 4, '#29366f');
    r(c, 7, 12, 2, 3, '#29366f');
  } else {
    r(c, 3, 12, 2, 4, '#29366f');
    r(c, 5, 12, 2, 3, '#29366f');
  }
}

function store(c: Ctx): void {
  // 120 x 90 storefront.
  r(c, 0, 10, 120, 80, '#5d275d');
  r(c, 0, 10, 120, 4, '#333c57');
  r(c, 0, 0, 120, 22, '#1a1c2c'); // sign board
  r(c, 4, 64, 34, 26, '#41a6f6'); // windows
  r(c, 82, 64, 34, 26, '#41a6f6');
  r(c, 44, 56, 32, 34, '#1a1c2c'); // door frame
  r(c, 46, 58, 13, 32, '#f4f4f4');
  r(c, 61, 58, 13, 32, '#f4f4f4');
  r(c, 8, 70, 26, 6, '#ffcd75'); // OPEN-ish posters
  r(c, 86, 70, 26, 6, '#ef7d57');
}

function flame(c: Ctx, f: number): void {
  // 8 x 12
  r(c, 1, 6, 6, 6, '#ef7d57');
  r(c, 2, f ? 2 : 3, 4, 6, '#ef7d57');
  r(c, 3, f ? 0 : 1, 2, 4, '#ffcd75');
  r(c, 0, 11, 8, 1, '#333c57');
}

function flake(c: Ctx): void {
  r(c, 1, 0, 1, 3, '#f4f4f4');
  r(c, 0, 1, 3, 1, '#f4f4f4');
}

function bigFlake(c: Ctx): void {
  // 15 x 15 for the forecast map
  const col = '#f4f4f4';
  r(c, 7, 0, 1, 15, col);
  r(c, 0, 7, 15, 1, col);
  for (let i = 0; i < 15; i++) r(c, i, i, 1, 1, col);
  for (let i = 0; i < 15; i++) r(c, 14 - i, i, 1, 1, col);
}

export function bakeAll(scene: Phaser.Scene): void {
  bake(scene, 'milk', 14, 18, milk);
  bake(scene, 'bread', 18, 14, bread);
  bake(scene, 'player-back', 24, 30, playerBack);
  bake(scene, 'church-lady', 28, 40, churchLady);
  bake(scene, 'cart-rammer', 28, 40, cartRammer);
  bake(scene, 'hand-lady', 40, 10, (c) => hand(c, '#5d275d', '#f4f4f4', '#b13e53'));
  bake(scene, 'hand-rammer', 40, 10, (c) => hand(c, '#333c57', '#333c57', '#ef7d57'));
  bake(scene, 'shelf', 262, 164, (c) => shelf(c, 262, 164));
  bake(scene, 'cart-front', 34, 26, cartFront);
  bake(scene, 'warn', 16, 16, warn);
  bake(scene, 'cart-me', 16, 26, (c) => cartTop(c, '#b13e53', '#38b764', false));
  bake(scene, 'cart-them', 16, 26, (c) => cartTop(c, '#3b5dc9', '#1a1c2c', true));
  bake(scene, 'cart-them2', 16, 26, (c) => cartTop(c, '#333c57', '#ef7d57', true));
  bake(scene, 'grandma', 18, 28, grandma);
  bake(scene, 'puddle', 24, 14, puddle);
  bake(scene, 'coupon', 16, 10, coupon);
  bake(scene, 'snack', 16, 12, snackCakes);
  bake(scene, 'floor', 32, 32, floorTile);
  bake(scene, 'shelf-top', 34, 64, shelfTop);
  bake(scene, 'weatherman', 40, 44, weatherman);
  bake(scene, 'tv', 240, 200, (c) => tvFrame(c, 240, 200));
  bake(scene, 'car-me', 40, 18, (c) => car(c, '#3b5dc9'));
  bake(scene, 'car-a', 40, 18, (c) => car(c, '#ef7d57'));
  bake(scene, 'car-b', 40, 18, (c) => car(c, '#38b764'));
  bake(scene, 'car-c', 40, 18, (c) => car(c, '#ffcd75'));
  bake(scene, 'car-d', 40, 18, (c) => car(c, '#566c86'));
  bake(scene, 'run0', 10, 16, (c) => runner(c, 0, '#ef7d57'));
  bake(scene, 'run1', 10, 16, (c) => runner(c, 1, '#ef7d57'));
  bake(scene, 'runB0', 10, 16, (c) => runner(c, 0, '#ffcd75'));
  bake(scene, 'runB1', 10, 16, (c) => runner(c, 1, '#ffcd75'));
  bake(scene, 'me0', 10, 16, (c) => runner(c, 0, '#b13e53'));
  bake(scene, 'me1', 10, 16, (c) => runner(c, 1, '#b13e53'));
  bake(scene, 'store', 120, 90, store);
  bake(scene, 'flame0', 8, 12, (c) => flame(c, 0));
  bake(scene, 'flame1', 8, 12, (c) => flame(c, 1));
  bake(scene, 'flake', 3, 3, flake);
  bake(scene, 'bigflake', 15, 15, bigFlake);
  bake(scene, 'nightsky', 135, 150, (c) => nightSky(c, 135, 150));
  bake(scene, 'nightsky-tall', 135, 240, (c) => nightSky(c, 135, 240));
  bake(scene, 'px', 1, 1, (c) => r(c, 0, 0, 1, 1, '#f4f4f4'));

  const a = scene.anims;
  const two = (key: string, k0: string, k1: string, fps: number): void => {
    if (!a.exists(key)) a.create({ key, frames: [{ key: k0 }, { key: k1 }], frameRate: fps, repeat: -1 });
  };
  two('run-a', 'run0', 'run1', 10);
  two('run-b', 'runB0', 'runB1', 12);
  two('run-me', 'me0', 'me1', 12);
  two('burn', 'flame0', 'flame1', 6);
}
