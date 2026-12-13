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

const NO_OUTLINE = new Set(['floor', 'shelf', 'shelf-side', 'shelf-side-r', 'tv', 'store', 'px', 'flake', 'bigflake', 'nightsky', 'nightsky-tall']);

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

/** A 3x5 pixel font (N is 4x5) for labels on the art itself (MILK on the jug, BREAD on the bag). */
const GLYPHS: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110',
  E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101',
  I: '111010010010111', K: '101101110101101', L: '100100100100111', M: '101111111101101',
  N: '10011101101110011001', O: '111101101101111', P: '110101110100100', R: '110101110101101',
  S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010',
  W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  '0': '111101101101111', '1': '010110010010111', '4': '101101111001001', '5': '111100110001110',
  '9': '111101111001111', '%': '101001010100101', '!': '010010010000010', '?': '110001010000010',
  '/': '001001010100100', '.': '000000000000010', ' ': '000000000000000',
};

function tiny(c: Ctx, x: number, y: number, s: string, col: string): void {
  c.fillStyle = col;
  for (const ch of s) {
    const g = GLYPHS[ch] ?? GLYPHS[' '];
    const w = g.length / 5; // most glyphs are 3 wide; N needs 4 to read as N
    for (let i = 0; i < g.length; i++) if (g[i] === '1') c.fillRect(x + (i % w), y + Math.floor(i / w), 1, 1);
    x += w + 1;
  }
}

/* ---------- Items ---------- */

function milk(c: Ctx): void {
  // 18 x 22 gallon jug with MILK across the label, so nobody wonders what it is.
  r(c, 7, 0, 4, 2, PAL.blue); // cap
  r(c, 6, 2, 6, 2, PAL.white); // neck
  r(c, 3, 4, 12, 2, PAL.white); // shoulder
  r(c, 1, 6, 16, 15, PAL.white);
  r(c, 12, 6, 3, 3, PAL.steel); // handle hole
  r(c, 2, 7, 1, 3, PAL.sky); // shine
  r(c, 1, 11, 16, 7, PAL.blue); // label
  tiny(c, 2, 12, 'MILK', PAL.white);
  r(c, 1, 20, 16, 1, PAL.steel);
}

function bread(c: Ctx): void {
  // 22 x 16 bagged loaf on its side, BREAD on the bag.
  r(c, 1, 2, 20, 13, PAL.gold);
  r(c, 0, 4, 22, 10, PAL.gold);
  r(c, 2, 1, 18, 3, PAL.orange); // crust on top
  r(c, 4, 0, 4, 1, PAL.orange);
  r(c, 12, 0, 5, 1, PAL.orange);
  r(c, 0, 6, 22, 7, PAL.white); // bag label
  tiny(c, 2, 7, 'BREAD', PAL.crimson);
  r(c, 1, 14, 20, 1, PAL.orange);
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

/** A shopping cart from above, with groceries piled in it. 18 x 15 at (x, y). */
function basket(c: Ctx, x: number, y: number): void {
  r(c, x, y, 18, 15, PAL.steel);
  r(c, x + 1, y + 1, 16, 13, PAL.slate);
  r(c, x + 2, y + 2, 5, 6, PAL.white); // a jug
  r(c, x + 3, y + 2, 3, 1, PAL.blue);
  r(c, x + 8, y + 2, 7, 4, PAL.gold); // a loaf
  r(c, x + 9, y + 2, 5, 1, PAL.orange);
  r(c, x + 9, y + 8, 6, 5, PAL.crimson); // a box of something
  r(c, x + 2, y + 9, 5, 4, PAL.green);
  for (let k = 5; k < 17; k += 4) r(c, x + k, y + 1, 1, 13, PAL.steel); // wires
  r(c, x + 1, y + 7, 16, 1, PAL.steel);
}

function cartMe(c: Ctx): void {
  // 20 x 34: you, from behind and above, pushing your cart up the aisle.
  basket(c, 1, 0);
  r(c, 0, 15, 20, 2, PAL.crimson); // handle
  r(c, 2, 15, 3, 2, PAL.orange); // hands
  r(c, 15, 15, 3, 2, PAL.orange);
  r(c, 2, 17, 3, 5, PAL.crimson); // arms
  r(c, 15, 17, 3, 5, PAL.crimson);
  r(c, 2, 21, 16, 7, PAL.crimson); // flannel shoulders
  r(c, 6, 21, 1, 7, PAL.plum);
  r(c, 13, 21, 1, 7, PAL.plum);
  r(c, 6, 18, 8, 8, PAL.green); // camo cap, on backwards
  r(c, 7, 19, 2, 2, PAL.slate);
  r(c, 11, 22, 2, 2, PAL.slate);
  r(c, 7, 26, 6, 2, PAL.green); // the bill, pointing at you
  r(c, 5, 28, 4, 5, PAL.navy); // jeans
  r(c, 11, 28, 4, 5, PAL.navy);
  r(c, 5, 33, 4, 1, PAL.slate);
  r(c, 11, 33, 4, 1, PAL.slate);
}

function cartThem(c: Ctx, shirt: string, hair: string): void {
  // 20 x 34: a shopper charging at you, face first, their cart out in front.
  r(c, 5, 0, 10, 3, hair);
  r(c, 5, 2, 10, 7, PAL.orange); // face
  r(c, 4, 2, 1, 4, hair);
  r(c, 15, 2, 1, 4, hair);
  r(c, 6, 3, 3, 1, INK); // furious brows
  r(c, 11, 3, 3, 1, INK);
  r(c, 7, 4, 2, 2, INK);
  r(c, 11, 4, 2, 2, INK);
  r(c, 8, 7, 4, 2, INK); // yelling
  r(c, 2, 9, 16, 7, shirt);
  r(c, 2, 15, 3, 3, shirt);
  r(c, 15, 15, 3, 3, shirt);
  r(c, 2, 17, 3, 1, PAL.orange);
  r(c, 15, 17, 3, 1, PAL.orange);
  r(c, 0, 18, 20, 2, PAL.gold); // their handle
  basket(c, 1, 19);
}

function grandma(c: Ctx): void {
  // 26 x 36: Grandma on her mobility scooter, from behind. She is going your way. Slowly.
  r(c, 2, 1, 2, 5, INK); // front wheels
  r(c, 20, 1, 2, 5, INK);
  r(c, 4, 0, 16, 6, PAL.steel); // front basket, full of coupons
  r(c, 5, 1, 14, 4, PAL.slate);
  r(c, 6, 1, 5, 3, PAL.green);
  r(c, 12, 2, 6, 2, PAL.gold);
  r(c, 11, 5, 2, 3, PAL.steel); // tiller
  r(c, 3, 7, 18, 2, PAL.steel); // handlebar
  r(c, 3, 7, 3, 2, PAL.orange); // hands
  r(c, 18, 7, 3, 2, PAL.orange);
  r(c, 3, 9, 3, 7, PAL.plum); // cardigan arms
  r(c, 18, 9, 3, 7, PAL.plum);
  r(c, 4, 11, 16, 9, PAL.plum); // cardigan
  r(c, 7, 8, 10, 9, PAL.white); // a magnificent head of white hair
  r(c, 6, 9, 1, 6, PAL.white);
  r(c, 17, 9, 1, 6, PAL.white);
  r(c, 10, 6, 4, 3, PAL.white); // the bun
  r(c, 13, 6, 1, 1, PAL.gold); // hairpin
  r(c, 9, 11, 6, 5, PAL.orange); // she has turned round to look at you
  r(c, 9, 12, 2, 2, PAL.sky); // big glasses
  r(c, 13, 12, 2, 2, PAL.sky);
  r(c, 11, 12, 2, 1, INK);
  r(c, 11, 15, 3, 1, INK); // a smirk
  r(c, 2, 19, 20, 13, PAL.crimson); // scooter body
  r(c, 5, 18, 14, 3, PAL.navy); // seat back
  // Slow-moving-vehicle triangle on the back.
  for (let k = 0; k < 6; k++) r(c, 12 - k, 22 + k, 2 * k + 1, 1, PAL.orange);
  r(c, 1, 31, 22, 2, PAL.steel); // bumper
  r(c, 0, 25, 3, 8, INK); // rear wheels
  r(c, 21, 25, 3, 8, INK);
  r(c, 23, 6, 1, 20, PAL.steel); // flag pole
  r(c, 24, 6, 2, 4, PAL.orange);
}

function puddle(c: Ctx): void {
  // 28 x 20 spilled milk, the jug that did it, and a wet floor sign nobody reads.
  const rows: [number, number][] = [[7, 10], [4, 16], [2, 20], [1, 22], [1, 22], [1, 22], [2, 20], [3, 18], [5, 14], [8, 8]];
  rows.forEach(([x, w], y) => r(c, x, y + 8, w, 1, PAL.white));
  r(c, 3, 15, 18, 1, PAL.steel);
  r(c, 6, 16, 12, 1, PAL.steel);
  r(c, 5, 11, 5, 1, PAL.sky);
  r(c, 12, 9, 8, 5, PAL.white); // the jug, on its side
  r(c, 12, 10, 8, 2, PAL.blue);
  r(c, 20, 10, 2, 3, PAL.blue);
  r(c, 21, 0, 7, 12, PAL.gold); // WET FLOOR
  r(c, 24, 2, 1, 5, INK);
  r(c, 24, 8, 1, 2, INK);
  r(c, 21, 12, 1, 2, PAL.gold);
  r(c, 27, 12, 1, 2, PAL.gold);
}

function coupon(c: Ctx): void {
  // 18 x 11, 50% OFF, cut out along the dotted line.
  r(c, 0, 0, 18, 11, PAL.gold);
  for (let x = 1; x < 18; x += 2) {
    r(c, x, 0, 1, 1, INK);
    r(c, x, 10, 1, 1, INK);
  }
  tiny(c, 3, 3, '50%', PAL.crimson);
}

function snackCakes(c: Ctx): void {
  // 18 x 13 box of SNAX. Not anyone's brand in particular.
  r(c, 0, 0, 18, 13, PAL.blue);
  r(c, 0, 0, 18, 3, PAL.gold);
  tiny(c, 2, 5, 'SNAX', PAL.white);
  r(c, 0, 11, 18, 2, PAL.gold);
}

function floorTile(c: Ctx): void {
  // Supermarket floor, shown at 2x: big white tiles, grey grout, the odd blue accent tile.
  r(c, 0, 0, 32, 32, PAL.white);
  for (let y = 16; y < 31; y++) for (let x = 16; x < 31; x++) if (BAYER4[((y & 3) << 2) | (x & 3)] < 0.25) r(c, x, y, 1, 1, PAL.sky);
  r(c, 15, 0, 1, 32, PAL.steel);
  r(c, 31, 0, 1, 32, PAL.steel);
  r(c, 0, 15, 32, 1, PAL.steel);
  r(c, 0, 31, 32, 1, PAL.steel);
  r(c, 4, 22, 3, 1, PAL.steel); // scuffs
  r(c, 22, 5, 2, 1, PAL.steel);
}

function shelfSide(c: Ctx, flip: boolean): void {
  // 22 x 64 shelving unit seen from above, the aisle on its right (or left, flipped): four
  // runs of stock, an upright between each, and a white shelf edge with price tags.
  const R = (x: number, y: number, w: number, h: number, col: string): void => r(c, flip ? 22 - x - w : x, y, w, h, col);
  R(0, 0, 22, 64, PAL.slate);
  // Milk jugs: white with blue caps.
  for (let y = 1; y < 15; y += 5) for (let x = 2; x < 17; x += 5) (R(x, y, 4, 4, PAL.white), R(x + 1, y, 2, 1, PAL.blue));
  // Cans: red and gold lids.
  for (let y = 17; y < 31; y += 4) for (let x = 2; x < 17; x += 4) R(x, y, 3, 3, (x + y) % 8 < 4 ? PAL.crimson : PAL.gold);
  // Cereal boxes, edge on.
  for (let y = 33; y < 47; y += 3) (R(2, y, 15, 2, y % 2 ? PAL.blue : PAL.orange), R(2, y, 2, 2, PAL.white));
  // Bottles: green caps.
  for (let y = 49; y < 63; y += 5) for (let x = 2; x < 17; x += 5) (R(x, y, 4, 4, PAL.green), R(x + 1, y + 1, 2, 2, PAL.white));
  for (const y of [15, 31, 47, 63]) R(0, y, 18, 1, PAL.steel); // uprights
  R(18, 0, 3, 64, PAL.white); // shelf edge
  R(21, 0, 1, 64, PAL.steel);
  for (const y of [6, 22, 38, 54]) R(18, y, 3, 3, PAL.gold); // price tags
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
  // Bezel only: the screen area stays clear so the broadcast shows through.
  r(c, 0, 0, w, h, PAL.ink);
  r(c, 4, 4, w - 8, h - 8, PAL.slate);
  c.clearRect(8, 8, w - 16, h - 24);
  r(c, w - 22, h - 13, 6, 6, PAL.steel); // knobs
  r(c, w - 34, h - 13, 6, 6, PAL.steel);
  r(c, 12, h - 12, 40, 4, PAL.steel); // speaker grille
}

function arMap(c: Ctx): void {
  // 44 x 40, the state, roughly. The river side is jagged; the south-west corner steps in.
  const jag = [0, 1, 2, 1, 0, -1, 0, 2, 3, 2, 1, 0, 1, 2, 1, 0, -1, -2, -1, 0];
  for (let y = 0; y < 40; y++) {
    const left = y > 30 ? 6 : 0;
    const right = 38 + jag[Math.floor(y / 2)];
    r(c, left, y, right - left, 1, PAL.green);
  }
  // The radar return: a white core with a dithered blue edge, right over everybody.
  for (let y = 4; y < 36; y++) {
    for (let x = 4; x < 38; x++) {
      const d = Math.hypot((x - 20) / 15, (y - 19) / 13);
      const t = BAYER4[((y & 3) << 2) | (x & 3)];
      if (d < 0.55) r(c, x, y, 1, 1, PAL.white);
      else if (d < 1 && t > (d - 0.55) / 0.45) r(c, x, y, 1, 1, d < 0.75 ? PAL.sky : PAL.blue);
    }
  }
  r(c, 13, 18, 2, 2, PAL.crimson); // you are here
}

function car(c: Ctx, body: string): void {
  // 24 x 12 side view, facing right, shown at 2x.
  r(c, 7, 0, 10, 5, body);
  r(c, 8, 1, 4, 3, PAL.sky);
  r(c, 13, 1, 3, 3, PAL.sky);
  r(c, 1, 4, 22, 5, body);
  r(c, 0, 5, 24, 4, body);
  r(c, 12, 5, 1, 3, PAL.slate);
  r(c, 22, 5, 2, 2, PAL.gold); // headlight
  r(c, 0, 5, 1, 2, PAL.crimson);
  r(c, 3, 8, 5, 4, INK);
  r(c, 16, 8, 5, 4, INK);
  r(c, 5, 9, 1, 2, PAL.steel);
  r(c, 18, 9, 1, 2, PAL.steel);
}

function lotCart(c: Ctx): void {
  // 14 x 10 shopping cart, side view, abandoned at a jaunty angle.
  r(c, 3, 0, 11, 6, PAL.steel);
  r(c, 4, 1, 9, 4, PAL.slate);
  for (const x of [6, 9, 12]) r(c, x, 1, 1, 4, PAL.steel);
  r(c, 0, 0, 3, 1, PAL.crimson);
  r(c, 2, 1, 1, 3, PAL.steel);
  r(c, 4, 6, 9, 1, PAL.steel);
  r(c, 4, 8, 2, 2, INK);
  r(c, 11, 8, 2, 2, INK);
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
  // 66 x 56 brick storefront, shown at 2x. The name goes on the sign board in real text.
  r(c, 0, 0, 66, 12, PAL.navy); // sign board
  r(c, 0, 0, 66, 1, PAL.gold);
  r(c, 0, 11, 66, 1, PAL.gold);
  r(c, 0, 0, 1, 12, PAL.gold);
  r(c, 65, 0, 1, 12, PAL.gold);
  r(c, 0, 12, 66, 2, PAL.steel);
  r(c, 0, 14, 66, 42, PAL.crimson); // brick
  for (let k = 0; k * 3 + 14 < 56; k++) {
    const y = 14 + k * 3;
    r(c, 0, y + 2, 66, 1, PAL.plum);
    for (let x = k % 2 ? 0 : 3; x < 66; x += 6) r(c, x, y, 1, 2, PAL.plum);
  }
  for (const wx of [2, 42]) {
    r(c, wx, 26, 22, 22, INK); // lit windows, full of silhouettes
    r(c, wx + 1, 27, 20, 20, PAL.gold);
    for (const [px, h] of [[3, 9], [8, 11], [13, 8], [17, 10]]) {
      r(c, wx + px, 47 - h, 3, h, INK);
      r(c, wx + px, 45 - h, 3, 2, INK);
    }
  }
  r(c, 3, 27, 20, 7, PAL.white); // PANIC SALE
  tiny(c, 3, 28, 'PANIC', PAL.crimson);
  r(c, 43, 27, 20, 12, PAL.white); // NO MILK
  tiny(c, 49, 28, 'NO', PAL.crimson);
  tiny(c, 46, 33, 'MILK', PAL.crimson);
  r(c, 24, 19, 18, 7, INK); // OPEN
  tiny(c, 25, 20, 'OPEN', PAL.green);
  r(c, 24, 28, 18, 28, INK); // doors, jammed with people
  r(c, 25, 30, 7, 26, PAL.sky);
  r(c, 34, 30, 7, 26, PAL.sky);
  for (const px of [26, 29, 35, 38]) (r(c, px, 42, 3, 14, INK), r(c, px, 39, 3, 3, INK));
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
  bake(scene, 'milk', 18, 22, milk);
  bake(scene, 'bread', 22, 16, bread);
  bake(scene, 'player-back', 24, 30, playerBack);
  bake(scene, 'church-lady', 28, 40, churchLady);
  bake(scene, 'cart-rammer', 28, 40, cartRammer);
  bake(scene, 'hand-lady', 40, 10, (c) => hand(c, '#5d275d', '#f4f4f4', '#b13e53'));
  bake(scene, 'hand-rammer', 40, 10, (c) => hand(c, '#333c57', '#333c57', '#ef7d57'));
  bake(scene, 'shelf', 262, 164, (c) => shelf(c, 262, 164));
  bake(scene, 'cart-front', 34, 26, cartFront);
  bake(scene, 'warn', 16, 16, warn);
  bake(scene, 'cart-me', 20, 34, cartMe);
  bake(scene, 'cart-them', 20, 34, (c) => cartThem(c, PAL.blue, PAL.ink));
  bake(scene, 'cart-them2', 20, 34, (c) => cartThem(c, PAL.green, PAL.gold));
  bake(scene, 'grandma', 26, 36, grandma);
  bake(scene, 'puddle', 28, 20, puddle);
  bake(scene, 'coupon', 18, 11, coupon);
  bake(scene, 'snack', 18, 13, snackCakes);
  bake(scene, 'floor', 32, 32, floorTile);
  bake(scene, 'shelf-side', 22, 64, (c) => shelfSide(c, false));
  bake(scene, 'shelf-side-r', 22, 64, (c) => shelfSide(c, true));
  bake(scene, 'armap', 44, 40, arMap);
  bake(scene, 'lot-cart', 14, 10, lotCart);
  bake(scene, 'weatherman', 40, 44, weatherman);
  bake(scene, 'tv', 240, 200, (c) => tvFrame(c, 240, 200));
  bake(scene, 'car-me', 24, 12, (c) => car(c, PAL.blue));
  bake(scene, 'car-a', 24, 12, (c) => car(c, PAL.orange));
  bake(scene, 'car-b', 24, 12, (c) => car(c, PAL.green));
  bake(scene, 'car-c', 24, 12, (c) => car(c, PAL.gold));
  bake(scene, 'car-d', 24, 12, (c) => car(c, PAL.steel));
  bake(scene, 'car-e', 24, 12, (c) => car(c, PAL.white));
  bake(scene, 'run0', 10, 16, (c) => runner(c, 0, '#ef7d57'));
  bake(scene, 'run1', 10, 16, (c) => runner(c, 1, '#ef7d57'));
  bake(scene, 'runB0', 10, 16, (c) => runner(c, 0, '#ffcd75'));
  bake(scene, 'runB1', 10, 16, (c) => runner(c, 1, '#ffcd75'));
  bake(scene, 'me0', 10, 16, (c) => runner(c, 0, '#b13e53'));
  bake(scene, 'me1', 10, 16, (c) => runner(c, 1, '#b13e53'));
  bake(scene, 'store', 66, 56, store);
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
