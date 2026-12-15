import Phaser from 'phaser';

import { BAYER4, PAL as P } from './palette';

/**
 * All the art, drawn in code as small pixel sprites and shown at 2x.
 * Bright mobile-game treatment: Resurrect 64 colours (palette.ts), two-to-three-tone
 * shading on every shape (light top-left, dark bottom-right), labels on the products, and a
 * 1-pixel warm plum-black outline round each sprite's opaque pixels when it is baked (so a
 * 14x18 sprite becomes 16x20). Tiles and backdrops listed in NO_OUTLINE stay as drawn.
 */

type Ctx = CanvasRenderingContext2D;

const NO_OUTLINE = new Set(['floor', 'shelf-side', 'shelf-side-r', 'tv', 'store', 'px', 'flake', 'bigflake', 'sky', 'sky-tall', 'cloud']);

function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d', { willReadFrequently: true })!;
  c.imageSmoothingEnabled = false;
  return [cv, c];
}

/** A 1-pixel outline round every opaque pixel, on a canvas 2 pixels bigger each way. */
function outlined(src: HTMLCanvasElement): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const [cv, c] = canvas(w + 2, h + 2);
  const a = src.getContext('2d')!.getImageData(0, 0, w, h).data;
  const on = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 110;
  c.fillStyle = P.ink;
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

function r(c: Ctx, x: number, y: number, w: number, h: number, col: string): void {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}

/** A shaded block: base colour, a light edge top and left, a dark edge bottom and right. */
function box(c: Ctx, x: number, y: number, w: number, h: number, base: string, light?: string, dark?: string): void {
  r(c, x, y, w, h, base);
  if (light) (r(c, x, y, w, 1, light), r(c, x, y, 1, h, light));
  if (dark) (r(c, x, y + h - 1, w, 1, dark), r(c, x + w - 1, y, 1, h, dark));
}

/** The sunny sky: deep blue at the top fading to ice and nearly white at the horizon, with puffy clouds. */
function daySky(c: Ctx, w: number, h: number): void {
  const ramp = [P.sky, P.sky, P.ice, P.ice, P.white];
  for (let y = 0; y < h; y++) {
    const k = Math.min(0.999, y / h) * (ramp.length - 1);
    const i = Math.floor(k);
    for (let x = 0; x < w; x++) {
      const t = BAYER4[((y & 3) << 2) | (x & 3)];
      c.fillStyle = k - i > t ? ramp[i + 1] : ramp[i];
      c.fillRect(x, y, 1, 1);
    }
  }
  for (const [cx, cy, s] of [[18, 20, 1], [96, 12, 0.8], [70, 46, 1.2], [120, 70, 0.9], [10, 84, 0.8]] as const) {
    if (cy > h - 10) continue;
    cloud(c, cx, cy, s);
  }
}

function cloud(c: Ctx, x: number, y: number, s = 1): void {
  const puffs: [number, number, number][] = [[0, 4, 5], [6, 1, 7], [14, 3, 6], [20, 5, 4]];
  for (const [px, py, rad] of puffs) {
    const R = rad * s;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (i * i + j * j <= R * R) r(c, Math.round(x + px * s + i), Math.round(y + py * s + j), 1, 1, j > R * 0.35 ? P.mist : P.white);
  }
}

/** A 3x5 pixel font (N is 4x5) for labels on the art itself (MILK on the carton, BREAD on the bag). */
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
  // 18 x 22 gallon jug, as in the concept art: milky white plastic, a blue cap, a carry
  // handle with a hole through it, and a blue MILK label round its middle.
  box(c, 6, 0, 5, 3, P.blue, P.sky, P.deep); // cap
  r(c, 6, 3, 5, 1, P.mist); // neck
  r(c, 4, 4, 11, 1, P.white); // shoulders
  r(c, 3, 5, 13, 1, P.white);
  box(c, 1, 6, 16, 16, P.white, P.white, P.mist); // body
  r(c, 12, 4, 4, 7, P.mist); // the handle
  r(c, 13, 5, 2, 4, P.steel); // and the hole through it
  r(c, 13, 9, 3, 1, P.white);
  r(c, 2, 7, 1, 13, P.white); // a bright edge on the left
  r(c, 15, 7, 1, 14, P.mist); // the shaded right side
  r(c, 1, 11, 16, 6, P.blue); // label
  r(c, 1, 11, 16, 1, P.sky);
  r(c, 1, 16, 16, 1, P.deep);
  // MILK in white, hand-set so the M is a full 5 pixels wide and doesn't read as H.
  const word = ['100010101000101', '110110101000101', '101010101000110', '100010101000101', '100010101110101'];
  word.forEach((row, y) => [...row].forEach((on, x) => on === '1' && r(c, 2 + x, 12 + y, 1, 1, P.white)));
  r(c, 3, 19, 12, 1, P.mist); // the moulded base
  r(c, 4, 8, 2, 1, P.ice); // a glint
}

function bread(c: Ctx): void {
  // 22 x 16 loaf: a golden domed crust with score marks, and a BREAD label round its middle.
  r(c, 5, 0, 12, 1, P.tan);
  r(c, 2, 1, 18, 1, P.tan);
  r(c, 1, 2, 20, 1, P.tan);
  r(c, 0, 3, 22, 11, P.tan);
  r(c, 6, 1, 10, 1, P.butter); // the shine on top
  r(c, 3, 2, 14, 1, P.butter);
  r(c, 21, 3, 1, 11, P.rust);
  for (const s of [4, 10, 16]) (r(c, s, 3, 2, 1, P.peach), r(c, s + 1, 4, 2, 1, P.peach), r(c, s + 2, 5, 1, 1, P.butter));
  r(c, 0, 7, 22, 7, P.white); // label
  r(c, 0, 13, 22, 1, P.mist);
  tiny(c, 2, 8, 'BREAD', P.red);
  r(c, 1, 14, 20, 1, P.rust);
  r(c, 3, 15, 16, 1, P.brown);
}

/* ---------- People, from behind and the side (shelf view) ---------- */

function playerBack(c: Ctx): void {
  // 24 x 30: you, from behind. Red flannel, camo cap on backwards, hair poking out.
  box(c, 6, 0, 12, 5, P.green, P.lime, P.pine);
  r(c, 9, 1, 2, 2, P.pine);
  r(c, 14, 2, 2, 1, P.brown);
  r(c, 10, 4, 4, 1, P.pine); // the strap
  r(c, 5, 5, 14, 8, P.brown); // hair
  r(c, 6, 5, 4, 1, P.rust);
  r(c, 4, 7, 2, 4, P.skin); // ears
  r(c, 18, 7, 2, 4, P.skin);
  r(c, 8, 13, 8, 2, P.tan); // neck
  box(c, 2, 15, 20, 15, P.red, P.rose, P.crimson); // flannel
  for (let x = 5; x < 22; x += 5) r(c, x, 15, 1, 15, P.crimson);
  for (let y = 19; y < 30; y += 5) r(c, 2, y, 20, 1, P.crimson);
  r(c, 11, 15, 2, 15, P.crimson);
  box(c, 0, 16, 3, 10, P.red, P.rose, P.crimson); // arms
  box(c, 21, 16, 3, 10, P.red, P.rose, P.crimson);
  box(c, 0, 26, 3, 3, P.skin, P.peach, P.tan);
  box(c, 21, 26, 3, 3, P.skin, P.peach, P.tan);
}

function churchLady(c: Ctx): void {
  // 28 x 40: enormous hat with flowers, pearls, purple Sunday suit, a look of judgment.
  r(c, 0, 6, 28, 3, P.plum); // brim
  r(c, 0, 6, 28, 1, P.violet);
  box(c, 6, 0, 16, 7, P.violet, P.lilac, P.plum);
  for (const fx of [8, 17]) (r(c, fx, 1, 3, 3, P.pink), r(c, fx + 1, 2, 1, 1, P.lemon), r(c, fx + 2, 4, 2, 1, P.green));
  box(c, 8, 9, 12, 10, P.skin, P.peach, P.tan); // face
  r(c, 6, 9, 3, 8, P.white); // curls
  r(c, 19, 9, 3, 8, P.white);
  r(c, 6, 15, 3, 2, P.mist);
  r(c, 19, 15, 3, 2, P.mist);
  r(c, 9, 11, 3, 1, P.ink); // brows, unimpressed
  r(c, 16, 11, 3, 1, P.ink);
  r(c, 10, 12, 2, 2, P.ink);
  r(c, 16, 12, 2, 2, P.ink);
  r(c, 9, 15, 2, 1, P.rose); // rouge
  r(c, 17, 15, 2, 1, P.rose);
  r(c, 11, 16, 6, 1, P.pink); // pursed lips
  r(c, 9, 19, 10, 2, P.white); // pearls
  for (let x = 9; x < 19; x += 2) r(c, x, 20, 1, 1, P.mist);
  box(c, 4, 21, 20, 19, P.violet, P.lilac, P.plum); // suit
  r(c, 13, 21, 2, 19, P.plum);
  r(c, 9, 24, 3, 2, P.pink); // a brooch
  box(c, 0, 23, 5, 10, P.violet, P.lilac, P.plum);
  box(c, 23, 23, 5, 10, P.violet, P.lilac, P.plum);
  r(c, 0, 33, 5, 3, P.white); // gloves
  r(c, 23, 33, 5, 3, P.white);
}

function cartRammer(c: Ctx): void {
  // 28 x 40: trucker cap, wraparound shades, mustache, sleeveless camo.
  box(c, 5, 0, 18, 6, P.red, P.rose, P.crimson);
  r(c, 8, 1, 12, 3, P.white); // the cap's front panel
  r(c, 11, 2, 6, 1, P.red);
  r(c, 3, 5, 22, 2, P.crimson); // bill
  box(c, 6, 7, 16, 12, P.skin, P.peach, P.tan); // face
  r(c, 6, 9, 16, 3, P.ink); // shades
  r(c, 8, 10, 4, 1, P.ice);
  r(c, 16, 10, 4, 1, P.ice);
  r(c, 8, 14, 12, 3, P.brown); // mustache
  r(c, 9, 14, 3, 1, P.rust);
  r(c, 10, 17, 8, 1, P.crimson);
  box(c, 3, 19, 22, 21, P.pine, P.green, P.shadow); // camo vest
  r(c, 6, 23, 5, 4, P.brown);
  r(c, 15, 28, 6, 5, P.lime);
  r(c, 8, 33, 5, 4, P.shadow);
  r(c, 17, 21, 4, 3, P.lime);
  box(c, 0, 19, 4, 14, P.skin, P.peach, P.tan); // big arms
  box(c, 24, 19, 4, 14, P.skin, P.peach, P.tan);
}

function hand(c: Ctx, sleeve: string, dark: string, cuff: string): void {
  // 40 x 10, reaching right. Sleeve runs off the left edge.
  r(c, 0, 1, 26, 8, sleeve);
  r(c, 0, 7, 26, 2, dark);
  r(c, 24, 0, 3, 10, cuff);
  r(c, 27, 2, 9, 6, P.skin);
  r(c, 27, 6, 9, 2, P.tan);
  r(c, 34, 1, 5, 2, P.skin); // fingers
  r(c, 35, 4, 5, 2, P.skin);
  r(c, 34, 7, 4, 2, P.tan);
  r(c, 29, 0, 3, 2, P.peach); // thumb
}

/* ---------- Shelf view set ---------- */

function cartFront(c: Ctx): void {
  // 34 x 26: the cart, seen from behind, beside you. Chrome wire, orange trim, orange wheels.
  r(c, 0, 2, 34, 3, P.orange);
  r(c, 0, 2, 34, 1, P.amber);
  for (let x = 1; x < 34; x += 4) r(c, x, 5, 1, 13, P.steel);
  for (let y = 7; y < 18; y += 4) r(c, 1, y, 32, 1, P.steel);
  r(c, 0, 5, 2, 13, P.mist);
  r(c, 32, 5, 2, 13, P.steel);
  r(c, 0, 18, 34, 2, P.mist);
  r(c, 0, 19, 34, 1, P.steel);
  r(c, 2, 20, 2, 3, P.steel);
  r(c, 30, 20, 2, 3, P.steel);
  box(c, 1, 22, 5, 4, P.orange, P.amber, P.rust);
  box(c, 28, 22, 5, 4, P.orange, P.amber, P.rust);
}

function warn(c: Ctx): void {
  // 16 x 16 warning sign
  c.fillStyle = P.ink;
  c.beginPath();
  c.moveTo(8, 0);
  c.lineTo(16, 15);
  c.lineTo(0, 15);
  c.closePath();
  c.fill();
  c.fillStyle = P.gold;
  c.beginPath();
  c.moveTo(8, 2);
  c.lineTo(14, 14);
  c.lineTo(2, 14);
  c.closePath();
  c.fill();
  r(c, 3, 13, 11, 1, P.amber);
  r(c, 7, 5, 2, 5, P.ink);
  r(c, 7, 11, 2, 2, P.ink);
}

/* ---------- Top-down aisle ---------- */

/** A shopping cart from above, piled with groceries. 18 x 15 at (x, y). */
function basket(c: Ctx, x: number, y: number): void {
  box(c, x, y, 18, 15, P.steel, P.white, P.slate);
  r(c, x + 1, y + 1, 16, 13, P.mist);
  for (let k = 5; k < 17; k += 4) r(c, x + k, y + 1, 1, 13, P.steel); // wires
  r(c, x + 1, y + 7, 16, 1, P.steel);
  box(c, x + 2, y + 2, 5, 6, P.blue, P.sky, P.deep); // a carton of milk
  r(c, x + 2, y + 2, 5, 2, P.white);
  box(c, x + 8, y + 2, 7, 5, P.tan, P.butter, P.rust); // a loaf
  box(c, x + 9, y + 8, 6, 5, P.red, P.rose, P.crimson); // a box of something
  box(c, x + 2, y + 9, 5, 4, P.lime, P.lemon, P.green); // a lettuce
}

function cartMe(c: Ctx): void {
  // 20 x 34: you, from behind and above, pushing your cart up the aisle.
  basket(c, 1, 0);
  r(c, 0, 15, 20, 2, P.orange); // handle
  r(c, 0, 15, 20, 1, P.amber);
  r(c, 2, 15, 3, 2, P.skin); // hands
  r(c, 15, 15, 3, 2, P.skin);
  box(c, 2, 17, 3, 5, P.red, P.rose, P.crimson); // arms
  box(c, 15, 17, 3, 5, P.red, P.rose, P.crimson);
  box(c, 2, 21, 16, 7, P.red, P.rose, P.crimson); // flannel shoulders
  r(c, 6, 21, 1, 7, P.crimson);
  r(c, 13, 21, 1, 7, P.crimson);
  box(c, 6, 18, 8, 8, P.green, P.lime, P.pine); // camo cap, on backwards
  r(c, 7, 20, 2, 2, P.pine);
  r(c, 11, 22, 2, 2, P.brown);
  r(c, 7, 26, 6, 2, P.pine); // the bill, pointing at you
  box(c, 5, 28, 4, 5, P.blue, P.sky, P.deep); // jeans
  box(c, 11, 28, 4, 5, P.blue, P.sky, P.deep);
  r(c, 5, 33, 4, 1, P.shadow);
  r(c, 11, 33, 4, 1, P.shadow);
}

function cartThem(c: Ctx, shirt: string, light: string, dark: string, hair: string): void {
  // 20 x 34: a shopper charging at you, face first, their cart out in front.
  r(c, 5, 0, 10, 3, hair);
  box(c, 5, 2, 10, 7, P.skin, P.peach, P.tan); // face
  r(c, 4, 2, 1, 4, hair);
  r(c, 15, 2, 1, 4, hair);
  r(c, 6, 3, 3, 1, P.ink); // furious brows
  r(c, 11, 3, 3, 1, P.ink);
  r(c, 7, 4, 2, 2, P.ink);
  r(c, 11, 4, 2, 2, P.ink);
  r(c, 8, 6, 4, 3, P.ink); // yelling
  r(c, 9, 8, 2, 1, P.red);
  box(c, 2, 9, 16, 7, shirt, light, dark);
  box(c, 2, 15, 3, 3, shirt, light, dark);
  box(c, 15, 15, 3, 3, shirt, light, dark);
  r(c, 2, 17, 3, 1, P.skin);
  r(c, 15, 17, 3, 1, P.skin);
  r(c, 0, 18, 20, 2, P.orange); // their handle
  r(c, 0, 18, 20, 1, P.amber);
  basket(c, 1, 19);
}

function grandma(c: Ctx): void {
  // 26 x 36: Grandma on her mobility scooter, from behind. She is going your way. Slowly.
  r(c, 2, 1, 2, 5, P.ink); // front wheels
  r(c, 20, 1, 2, 5, P.ink);
  box(c, 4, 0, 16, 6, P.steel, P.white, P.slate); // front basket, full of coupons
  r(c, 5, 1, 14, 4, P.mist);
  box(c, 6, 1, 5, 3, P.lime, P.lemon, P.green);
  box(c, 12, 2, 6, 2, P.gold, P.lemon, P.amber);
  r(c, 11, 5, 2, 3, P.steel); // tiller
  r(c, 3, 7, 18, 2, P.slate); // handlebar
  r(c, 3, 7, 3, 2, P.skin); // hands
  r(c, 18, 7, 3, 2, P.skin);
  box(c, 3, 9, 3, 7, P.violet, P.lilac, P.plum); // cardigan arms
  box(c, 18, 9, 3, 7, P.violet, P.lilac, P.plum);
  box(c, 4, 11, 16, 9, P.violet, P.lilac, P.plum); // cardigan
  r(c, 7, 8, 10, 9, P.white); // a magnificent head of white hair
  r(c, 6, 9, 1, 6, P.white);
  r(c, 17, 9, 1, 6, P.white);
  r(c, 7, 15, 10, 2, P.mist);
  r(c, 10, 6, 4, 3, P.white); // the bun
  r(c, 13, 6, 1, 1, P.pink); // hairpin
  box(c, 9, 11, 6, 5, P.skin, P.peach, P.tan); // she has turned round to look at you
  r(c, 9, 12, 2, 2, P.ice); // big glasses
  r(c, 13, 12, 2, 2, P.ice);
  r(c, 11, 12, 2, 1, P.ink);
  r(c, 11, 15, 3, 1, P.crimson); // a smirk
  box(c, 2, 19, 20, 13, P.red, P.rose, P.crimson); // scooter body
  box(c, 5, 18, 14, 3, P.navy, P.deep, P.ink); // seat back
  // Slow-moving-vehicle triangle on the back.
  for (let k = 0; k < 6; k++) r(c, 12 - k, 22 + k, 2 * k + 1, 1, k === 5 ? P.amber : P.orange);
  r(c, 12, 24, 1, 2, P.lemon);
  r(c, 1, 31, 22, 2, P.mist); // bumper
  r(c, 1, 32, 22, 1, P.steel);
  r(c, 0, 25, 3, 8, P.ink); // rear wheels
  r(c, 21, 25, 3, 8, P.ink);
  r(c, 23, 6, 1, 20, P.steel); // flag pole
  r(c, 24, 6, 2, 4, P.orange);
}

/** An orange traffic cone, w (odd) wide at the base, with a white stripe. */
function cone(c: Ctx, x: number, y: number, w: number): void {
  const h = w + 4;
  const mid = x + (w - 1) / 2;
  for (let k = 0; k < h - 2; k++) {
    const half = Math.min((w - 1) / 2, Math.floor(k / 2));
    const stripe = k === Math.floor((h - 2) / 2) || k === Math.floor((h - 2) / 2) + 1;
    r(c, mid - half, y + k, half * 2 + 1, 1, stripe ? P.white : P.orange);
    r(c, mid + half, y + k, 1, 1, stripe ? P.mist : P.rust);
  }
  r(c, x - 1, y + h - 2, w + 2, 2, P.orange); // the base
  r(c, x - 1, y + h - 1, w + 2, 1, P.rust);
}

function puddle(c: Ctx): void {
  // 28 x 20 spilled milk, the carton that did it, and a wet floor sign nobody reads.
  const rows: [number, number][] = [[7, 10], [4, 16], [2, 20], [1, 22], [1, 22], [1, 22], [2, 20], [3, 18], [5, 14], [8, 8]];
  rows.forEach(([x, w], y) => r(c, x, y + 8, w, 1, P.white));
  r(c, 3, 15, 18, 1, P.mist);
  r(c, 6, 16, 12, 1, P.mist);
  r(c, 4, 11, 5, 1, P.ice); // gloss
  r(c, 5, 12, 2, 1, P.ice);
  box(c, 12, 9, 8, 5, P.blue, P.sky, P.deep); // the carton, on its side
  r(c, 12, 10, 8, 2, P.white);
  r(c, 20, 10, 2, 3, P.white);
  cone(c, 21, 0, 7); // traffic cones round it, as in the concept art. Nobody reads them.
  cone(c, 0, 4, 5);
}

function coupon(c: Ctx): void {
  // 18 x 11, 50% OFF, cut out along the dotted line.
  box(c, 0, 0, 18, 11, P.lemon, P.white, P.gold);
  for (let x = 1; x < 18; x += 2) {
    r(c, x, 0, 1, 1, P.ink);
    r(c, x, 10, 1, 1, P.ink);
  }
  tiny(c, 3, 3, '50%', P.red);
}

function snackCakes(c: Ctx): void {
  // 18 x 13 box of SNAX. Not anyone's brand in particular.
  box(c, 0, 0, 18, 13, P.pink, P.rose, P.crimson);
  r(c, 0, 0, 18, 3, P.lemon);
  tiny(c, 2, 5, 'SNAX', P.white);
  r(c, 0, 11, 18, 2, P.gold);
}

function floorTile(c: Ctx): void {
  // Supermarket floor, shown at 2x: big salmon tiles with pale grout, as in the concept art.
  // Every other tile is a shade lighter, with a few scuffs from carts that came before.
  r(c, 0, 0, 32, 32, P.skin);
  for (const [x, y] of [[16, 0], [0, 16]] as const) {
    for (let j = 0; j < 15; j++) for (let i = 0; i < 15; i++) if (BAYER4[((j & 3) << 2) | (i & 3)] < 0.3) r(c, x + i, y + j, 1, 1, P.peach);
  }
  for (const [x, y] of [[0, 0], [16, 16]] as const) {
    r(c, x + 2, y + 2, 3, 1, P.peach); // a shine on the darker tiles
    r(c, x + 2, y + 3, 1, 1, P.peach);
  }
  r(c, 21, 6, 3, 1, P.tan); // scuffs
  r(c, 6, 23, 2, 1, P.tan);
  r(c, 9, 10, 1, 1, P.tan);
  r(c, 15, 0, 1, 32, P.peach); // grout
  r(c, 31, 0, 1, 32, P.peach);
  r(c, 0, 15, 32, 1, P.peach);
  r(c, 0, 31, 32, 1, P.peach);
}

function shelfSide(c: Ctx, flip: boolean): void {
  // 22 x 64 shelving unit seen from above, the aisle on its right (or left, flipped): light grey
  // shelves stocked with bright labelled goods, a white shelf edge with red price tags.
  const R = (x: number, y: number, w: number, h: number, col: string): void => r(c, flip ? 22 - x - w : x, y, w, h, col);
  R(0, 0, 22, 64, P.steel);
  // Milk cartons: blue with white tops.
  for (let y = 1; y < 15; y += 5) for (let x = 2; x < 17; x += 5) (R(x, y, 4, 4, P.blue), R(x, y, 4, 1, P.white), R(x + 3, y + 1, 1, 3, P.deep));
  // Cans: red, gold and green lids with a shine.
  const lids = [P.red, P.gold, P.green, P.orange];
  for (let y = 17; y < 31; y += 4) for (let x = 2; x < 17; x += 4) (R(x, y, 3, 3, lids[((x + y) >> 2) % 4]), R(x, y, 1, 1, P.white));
  // Cereal boxes, edge on.
  const boxes = [P.orange, P.pink, P.sky, P.lime];
  for (let y = 33; y < 47; y += 3) (R(2, y, 15, 2, boxes[(y / 3) % 4]), R(2, y, 2, 2, P.white));
  // Juice bottles: amber with green caps.
  for (let y = 49; y < 63; y += 5) for (let x = 2; x < 17; x += 5) (R(x, y, 4, 4, P.amber), R(x + 1, y + 1, 2, 2, P.green), R(x, y, 1, 1, P.lemon));
  for (const y of [15, 31, 47, 63]) R(0, y, 18, 1, P.heather); // uprights
  R(17, 0, 1, 64, P.heather);
  R(18, 0, 3, 64, P.white); // shelf edge
  R(21, 0, 1, 64, P.steel);
  for (const y of [6, 22, 38, 54]) R(18, y, 3, 3, P.red); // price tags
}

/* ---------- HUD icons ---------- */

function iconMilk(c: Ctx): void {
  // 10 x 12: a tiny gallon jug for the HUD count.
  r(c, 3, 0, 4, 2, P.blue);
  r(c, 4, 0, 2, 1, P.sky);
  box(c, 0, 2, 10, 10, P.white, P.white, P.mist);
  r(c, 0, 5, 10, 3, P.sky);
}

function iconBread(c: Ctx): void {
  // 12 x 9: a tiny loaf for the HUD count.
  r(c, 1, 0, 10, 1, P.butter);
  r(c, 0, 1, 12, 8, P.butter);
  r(c, 0, 6, 12, 3, P.tan);
  r(c, 2, 1, 4, 1, P.peach);
}

/* ---------- Intro set ---------- */

function weatherman(c: Ctx): void {
  // 40 x 44 bust: blow-dried hair, sweat, loosened tie, haunted eyes.
  r(c, 8, 0, 24, 6, P.brown);
  r(c, 6, 3, 28, 6, P.brown);
  r(c, 10, 1, 12, 2, P.rust); // the hair spray shine
  box(c, 9, 6, 22, 18, P.skin, P.peach, P.tan);
  r(c, 7, 11, 3, 6, P.skin);
  r(c, 30, 11, 3, 6, P.tan);
  r(c, 12, 11, 5, 4, P.white);
  r(c, 23, 11, 5, 4, P.white);
  r(c, 14, 12, 2, 2, P.ink);
  r(c, 25, 12, 2, 2, P.ink);
  r(c, 11, 9, 7, 1, P.brown); // worried brows
  r(c, 22, 9, 7, 1, P.brown);
  r(c, 11, 17, 3, 1, P.rose); // flushed
  r(c, 26, 17, 3, 1, P.rose);
  r(c, 15, 19, 10, 3, P.ink); // open mouth
  r(c, 16, 21, 8, 1, P.red);
  r(c, 31, 7, 2, 3, P.ice); // sweat
  r(c, 5, 14, 2, 3, P.ice);
  box(c, 0, 26, 40, 18, P.blue, P.sky, P.deep); // suit
  r(c, 14, 24, 12, 8, P.white); // collar
  r(c, 18, 26, 5, 18, P.red); // tie, askew
  r(c, 21, 27, 2, 17, P.crimson);
  r(c, 20, 24, 4, 3, P.crimson);
}

function tvFrame(c: Ctx, w: number, h: number): void {
  // A chunky toy-like TV. Bezel only: the screen area stays clear so the broadcast shows through.
  r(c, 0, 0, w, h, P.ink);
  r(c, 3, 3, w - 6, h - 6, P.violet);
  r(c, 3, 3, w - 6, 3, P.lilac);
  r(c, 3, h - 6, w - 6, 3, P.plum);
  c.clearRect(8, 8, w - 16, h - 24);
  for (const kx of [w - 22, w - 34]) (r(c, kx, h - 13, 6, 6, P.gold), r(c, kx, h - 13, 6, 2, P.lemon));
  for (let x = 12; x < 52; x += 4) r(c, x, h - 12, 2, 4, P.plum); // speaker grille
}

function arMap(c: Ctx): void {
  // 44 x 40, the state, roughly. The river side is jagged; the south-west corner steps in.
  const jag = [0, 1, 2, 1, 0, -1, 0, 2, 3, 2, 1, 0, 1, 2, 1, 0, -1, -2, -1, 0];
  for (let y = 0; y < 40; y++) {
    const left = y > 30 ? 6 : 0;
    const right = 38 + jag[Math.floor(y / 2)];
    r(c, left, y, right - left, 1, P.lime);
    r(c, right - 2, y, 2, 1, P.green);
  }
  // The radar return: a white core with a dithered blue edge, right over everybody.
  for (let y = 4; y < 36; y++) {
    for (let x = 4; x < 38; x++) {
      const d = Math.hypot((x - 20) / 15, (y - 19) / 13);
      const t = BAYER4[((y & 3) << 2) | (x & 3)];
      if (d < 0.55) r(c, x, y, 1, 1, P.white);
      else if (d < 1 && t > (d - 0.55) / 0.45) r(c, x, y, 1, 1, d < 0.75 ? P.ice : P.sky);
    }
  }
  r(c, 13, 18, 2, 2, P.red); // you are here
}

function car(c: Ctx, body: string, light: string, dark: string): void {
  // 24 x 12 side view, facing right, shown at 2x.
  r(c, 7, 0, 10, 5, body);
  r(c, 7, 0, 10, 1, light);
  r(c, 8, 1, 4, 3, P.ice);
  r(c, 13, 1, 3, 3, P.ice);
  r(c, 8, 1, 1, 2, P.white);
  r(c, 1, 4, 22, 5, body);
  r(c, 0, 5, 24, 4, body);
  r(c, 1, 4, 22, 1, light);
  r(c, 0, 8, 24, 1, dark);
  r(c, 12, 5, 1, 3, dark);
  r(c, 22, 5, 2, 2, P.lemon); // headlight
  r(c, 0, 5, 1, 2, P.red);
  r(c, 3, 8, 5, 4, P.ink);
  r(c, 16, 8, 5, 4, P.ink);
  r(c, 5, 9, 1, 2, P.mist);
  r(c, 18, 9, 1, 2, P.mist);
}

function lotCart(c: Ctx): void {
  // 14 x 10 shopping cart, side view, abandoned at a jaunty angle.
  r(c, 3, 0, 11, 6, P.steel);
  r(c, 4, 1, 9, 4, P.mist);
  for (const x of [6, 9, 12]) r(c, x, 1, 1, 4, P.steel);
  r(c, 0, 0, 3, 1, P.orange);
  r(c, 2, 1, 1, 3, P.steel);
  r(c, 4, 6, 9, 1, P.steel);
  r(c, 4, 8, 2, 2, P.orange);
  r(c, 11, 8, 2, 2, P.orange);
}

function runner(c: Ctx, frame: number, shirt: string, dark: string): void {
  // 10 x 16 tiny panicking person, two frames.
  r(c, 3, 0, 4, 4, P.skin);
  r(c, 3, 0, 4, 1, P.brown);
  r(c, 2, 4, 6, 6, shirt);
  r(c, 2, 9, 6, 1, dark);
  r(c, frame ? 0 : 8, 3, 2, 3, P.skin); // flailing arms
  r(c, frame ? 8 : 0, 6, 2, 3, P.skin);
  r(c, 2, 10, 6, 2, P.blue);
  if (frame) {
    r(c, 1, 12, 2, 4, P.blue);
    r(c, 7, 12, 2, 3, P.blue);
  } else {
    r(c, 3, 12, 2, 4, P.blue);
    r(c, 5, 12, 2, 3, P.blue);
  }
}

function store(c: Ctx): void {
  // 66 x 56 cheerful teal supermarket, shown at 2x. The name goes on the sign board in real text.
  box(c, 0, 0, 66, 12, P.navy, P.deep, P.ink); // sign board
  for (const sx of [3, 61]) r(c, sx, 5, 2, 2, P.lemon); // little stars
  // Striped awning with a scalloped edge.
  for (let x = 0; x < 66; x += 6) (r(c, x, 12, 3, 5, P.red), r(c, x + 3, 12, 3, 5, P.white));
  for (let x = 0; x < 66; x += 3) r(c, x + 1, 17, 1, 1, x % 6 ? P.white : P.red);
  r(c, 0, 12, 66, 1, P.crimson);
  // Teal siding.
  r(c, 0, 18, 66, 38, P.aqua);
  for (let y = 21; y < 54; y += 4) r(c, 0, y, 66, 1, P.teal);
  r(c, 0, 18, 66, 1, P.mint);
  for (const wx of [2, 42]) {
    box(c, wx, 26, 22, 22, P.white, P.white, P.mist); // window frame
    r(c, wx + 1, 27, 20, 20, P.ice); // glass, full of panicking silhouettes
    for (const [px, h] of [[3, 9], [8, 11], [13, 8], [17, 10]]) {
      r(c, wx + px, 47 - h, 3, h, P.deep);
      r(c, wx + px, 45 - h, 3, 2, P.deep);
    }
    r(c, wx + 2, 36, 1, 3, P.white); // glints
    r(c, wx + 3, 35, 1, 2, P.white);
  }
  box(c, 3, 27, 20, 7, P.lemon, P.white, P.gold); // PANIC SALE
  tiny(c, 3, 28, 'PANIC', P.red);
  box(c, 43, 27, 20, 12, P.white, P.white, P.mist); // NO MILK
  tiny(c, 49, 28, 'NO', P.red);
  tiny(c, 46, 33, 'MILK', P.blue);
  box(c, 24, 19, 18, 7, P.green, P.lime, P.pine); // OPEN
  tiny(c, 25, 20, 'OPEN', P.white);
  box(c, 24, 28, 18, 28, P.white, P.white, P.mist); // doors, jammed with people
  r(c, 25, 30, 7, 26, P.ice);
  r(c, 34, 30, 7, 26, P.ice);
  for (const px of [26, 29, 35, 38]) (r(c, px, 42, 3, 14, P.deep), r(c, px, 39, 3, 3, P.deep));
  r(c, 0, 54, 66, 2, P.steel);
}

function sun(c: Ctx): void {
  // 24 x 24 a big happy sun in sunglasses. It is 36 degrees and sunny.
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    for (let d = 9; d < 12; d++) r(c, Math.round(12 + Math.cos(a) * d - 0.5), Math.round(12 + Math.sin(a) * d - 0.5), 1, 1, P.amber);
  }
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const d = Math.hypot(x - 11.5, y - 11.5);
    if (d < 7.5) r(c, x, y, 1, 1, d < 5.5 && x + y < 22 ? P.lemon : P.gold);
  }
  r(c, 6, 9, 5, 3, P.ink); // shades
  r(c, 13, 9, 5, 3, P.ink);
  r(c, 11, 9, 2, 1, P.ink);
  r(c, 7, 10, 1, 1, P.white);
  r(c, 14, 10, 1, 1, P.white);
  r(c, 9, 15, 6, 1, P.brown); // grin
  r(c, 8, 14, 1, 1, P.brown);
  r(c, 15, 14, 1, 1, P.brown);
}

function flame(c: Ctx, f: number): void {
  // 8 x 12
  r(c, 1, 6, 6, 6, P.orange);
  r(c, 2, f ? 2 : 3, 4, 6, P.amber);
  r(c, 3, f ? 0 : 1, 2, 4, P.lemon);
  r(c, 0, 11, 8, 1, P.slate);
}

function flake(c: Ctx): void {
  r(c, 1, 0, 1, 3, P.white);
  r(c, 0, 1, 3, 1, P.white);
}

function bigFlake(c: Ctx): void {
  // 15 x 15 for the forecast map
  const col = P.white;
  r(c, 7, 0, 1, 15, col);
  r(c, 0, 7, 15, 1, col);
  for (let i = 0; i < 15; i++) r(c, i, i, 1, 1, col);
  for (let i = 0; i < 15; i++) r(c, 14 - i, i, 1, 1, col);
  r(c, 6, 6, 3, 3, P.ice);
}

export function bakeAll(scene: Phaser.Scene): void {
  bake(scene, 'milk', 18, 22, milk);
  bake(scene, 'bread', 22, 16, bread);
  bake(scene, 'player-back', 24, 30, playerBack);
  bake(scene, 'church-lady', 28, 40, churchLady);
  bake(scene, 'cart-rammer', 28, 40, cartRammer);
  bake(scene, 'hand-lady', 40, 10, (c) => hand(c, P.violet, P.plum, P.white));
  bake(scene, 'hand-rammer', 40, 10, (c) => hand(c, P.pine, P.shadow, P.green));
  bake(scene, 'cart-front', 34, 26, cartFront);
  bake(scene, 'warn', 16, 16, warn);
  bake(scene, 'cart-me', 20, 34, cartMe);
  bake(scene, 'cart-them', 20, 34, (c) => cartThem(c, P.sky, P.ice, P.blue, P.ink));
  bake(scene, 'cart-them2', 20, 34, (c) => cartThem(c, P.pink, P.rose, P.crimson, P.gold));
  bake(scene, 'grandma', 26, 36, grandma);
  bake(scene, 'puddle', 28, 20, puddle);
  bake(scene, 'coupon', 18, 11, coupon);
  bake(scene, 'icon-milk', 10, 12, iconMilk);
  bake(scene, 'icon-bread', 12, 9, iconBread);
  bake(scene, 'snack', 18, 13, snackCakes);
  bake(scene, 'floor', 32, 32, floorTile);
  bake(scene, 'shelf-side', 22, 64, (c) => shelfSide(c, false));
  bake(scene, 'shelf-side-r', 22, 64, (c) => shelfSide(c, true));
  bake(scene, 'armap', 44, 40, arMap);
  bake(scene, 'lot-cart', 14, 10, lotCart);
  bake(scene, 'weatherman', 40, 44, weatherman);
  bake(scene, 'tv', 240, 200, (c) => tvFrame(c, 240, 200));
  bake(scene, 'car-me', 24, 12, (c) => car(c, P.red, P.rose, P.crimson));
  bake(scene, 'car-a', 24, 12, (c) => car(c, P.orange, P.amber, P.rust));
  bake(scene, 'car-b', 24, 12, (c) => car(c, P.green, P.lime, P.pine));
  bake(scene, 'car-c', 24, 12, (c) => car(c, P.gold, P.lemon, P.amber));
  bake(scene, 'car-d', 24, 12, (c) => car(c, P.violet, P.lilac, P.plum));
  bake(scene, 'car-e', 24, 12, (c) => car(c, P.white, P.white, P.mist));
  bake(scene, 'run0', 10, 16, (c) => runner(c, 0, P.orange, P.rust));
  bake(scene, 'run1', 10, 16, (c) => runner(c, 1, P.orange, P.rust));
  bake(scene, 'runB0', 10, 16, (c) => runner(c, 0, P.pink, P.crimson));
  bake(scene, 'runB1', 10, 16, (c) => runner(c, 1, P.pink, P.crimson));
  bake(scene, 'me0', 10, 16, (c) => runner(c, 0, P.red, P.crimson));
  bake(scene, 'me1', 10, 16, (c) => runner(c, 1, P.red, P.crimson));
  bake(scene, 'store', 66, 56, store);
  bake(scene, 'sun', 24, 24, sun);
  bake(scene, 'flame0', 8, 12, (c) => flame(c, 0));
  bake(scene, 'flame1', 8, 12, (c) => flame(c, 1));
  bake(scene, 'flake', 3, 3, flake);
  bake(scene, 'bigflake', 15, 15, bigFlake);
  bake(scene, 'sky', 135, 150, (c) => daySky(c, 135, 150));
  bake(scene, 'sky-tall', 135, 240, (c) => daySky(c, 135, 240));
  bake(scene, 'px', 1, 1, (c) => r(c, 0, 0, 1, 1, P.white));

  const a = scene.anims;
  const two = (key: string, k0: string, k1: string, fps: number): void => {
    if (!a.exists(key)) a.create({ key, frames: [{ key: k0 }, { key: k1 }], frameRate: fps, repeat: -1 });
  };
  two('run-a', 'run0', 'run1', 10);
  two('run-b', 'runB0', 'runB1', 12);
  two('run-me', 'me0', 'me1', 12);
  two('burn', 'flame0', 'flame1', 6);
}
